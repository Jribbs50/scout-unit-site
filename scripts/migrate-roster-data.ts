/**
 * Data Migration Script: Old User model → New Person/FamilyGroup model
 *
 * This script migrates existing users from the old single-role system
 * to the new multi-role RBAC system with Person and FamilyGroup models.
 *
 * Run with: npx tsx scripts/migrate-roster-data.ts
 */

import { PrismaClient, Role, MembershipType, MembershipStatus } from '@prisma/client'

const prisma = new PrismaClient()

// Helper to extract first name from display name
function extractFirstName(displayName: string): string {
  const parts = displayName.trim().split(' ')
  return parts[0] || displayName
}

// Helper to extract last name from display name
function extractLastName(displayName: string): string {
  const parts = displayName.trim().split(' ')
  return parts.length > 1 ? parts.slice(1).join(' ') : displayName
}

// Map old UserRole enum to new Role enum
function mapOldRoleToNew(oldRole: string): Role {
  switch (oldRole) {
    case 'parent':
      return Role.PARENT
    case 'scout':
      return Role.SCOUT
    case 'leader':
      // Migrate all old 'leader' users to ADMIN_LEADER
      // Can manually adjust specific users later if needed
      return Role.ADMIN_LEADER
    default:
      return Role.PARENT // fallback
  }
}

async function main() {
  console.log('🚀 Starting roster data migration...\n')

  // Step 1: Fetch all existing users
  console.log('📊 Step 1: Fetching existing users...')
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'asc' },
  })
  console.log(`   Found ${users.length} users to migrate\n`)

  const familyGroupMap = new Map<string, string>() // userId -> familyGroupId

  // Step 2: Create Person records and link to Users
  console.log('👤 Step 2: Creating Person records...')
  for (const user of users) {
    // Skip if already has person
    if (user.personId) {
      console.log(`   ⏭️  Skipping ${user.displayName} - already has Person`)
      continue
    }

    const person = await prisma.person.create({
      data: {
        firstName: extractFirstName(user.displayName),
        lastName: extractLastName(user.displayName),
        // Only adults get email in Person record; scouts use User.email for login
        email: user.role === 'scout' ? null : user.email,
        isActive: true,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    })

    await prisma.user.update({
      where: { id: user.id },
      data: { personId: person.id },
    })

    console.log(`   ✅ Created Person for ${user.displayName}`)
  }
  console.log(`   Completed Person creation\n`)

  // Step 3: Create UserRole records
  console.log('🎭 Step 3: Creating UserRole records...')
  for (const user of users) {
    // Check if role already exists
    const existingRole = await prisma.userRole_New.findFirst({
      where: { userId: user.id },
    })

    if (existingRole) {
      console.log(`   ⏭️  Skipping ${user.displayName} - already has roles`)
      continue
    }

    const newRole = mapOldRoleToNew(user.role)

    await prisma.userRole_New.create({
      data: {
        userId: user.id,
        role: newRole,
        grantedAt: user.createdAt,
        grantedBy: null, // System migration
      },
    })

    console.log(`   ✅ Created role ${newRole} for ${user.displayName}`)
  }
  console.log(`   Completed UserRole creation\n`)

  // Step 4: Create FamilyGroups for parents/leaders
  console.log('👨‍👩‍👧‍👦 Step 4: Creating FamilyGroups...')
  const parentsAndLeaders = users.filter((u) => u.role === 'parent' || u.role === 'leader')

  for (const user of parentsAndLeaders) {
    // Check if already has a family
    const existingMembership = await prisma.familyMembership.findFirst({
      where: {
        person: { user: { id: user.id } },
        type: MembershipType.ADULT,
      },
      include: { familyGroup: true },
    })

    if (existingMembership) {
      familyGroupMap.set(user.id, existingMembership.familyGroupId)
      console.log(`   ⏭️  Skipping ${user.displayName} - already in family`)
      continue
    }

    const lastName = extractLastName(user.displayName)
    const familyName = `${lastName} Family`

    const family = await prisma.familyGroup.create({
      data: {
        name: familyName,
        primaryLastName: lastName,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    })

    // Add parent/leader to their family
    const person = await prisma.user.findUnique({
      where: { id: user.id },
      select: { personId: true },
    })

    if (person?.personId) {
      await prisma.familyMembership.create({
        data: {
          familyGroupId: family.id,
          personId: person.personId,
          type: MembershipType.ADULT,
          status: MembershipStatus.ACTIVE,
          activatedAt: user.createdAt,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      })

      familyGroupMap.set(user.id, family.id)
      console.log(`   ✅ Created family "${familyName}" for ${user.displayName}`)
    }
  }
  console.log(`   Completed FamilyGroup creation\n`)

  // Step 5: Add scouts to families
  console.log('🏃 Step 5: Adding scouts to families...')
  const scouts = users.filter((u) => u.role === 'scout')

  for (const scout of scouts) {
    // Check if already in a family
    const existingMembership = await prisma.familyMembership.findFirst({
      where: {
        person: { user: { id: scout.id } },
        type: MembershipType.SCOUT,
      },
    })

    if (existingMembership) {
      console.log(`   ⏭️  Skipping ${scout.displayName} - already in family`)
      continue
    }

    if (!scout.parentId) {
      console.log(`   ⚠️  Warning: Scout ${scout.displayName} has no parent - skipping`)
      continue
    }

    const familyId = familyGroupMap.get(scout.parentId)
    if (!familyId) {
      console.log(`   ⚠️  Warning: Parent family not found for scout ${scout.displayName} - skipping`)
      continue
    }

    const person = await prisma.user.findUnique({
      where: { id: scout.id },
      select: { personId: true },
    })

    if (person?.personId) {
      await prisma.familyMembership.create({
        data: {
          familyGroupId: familyId,
          personId: person.personId,
          type: MembershipType.SCOUT,
          status: MembershipStatus.ACTIVE,
          activatedAt: scout.createdAt,
          createdAt: scout.createdAt,
          updatedAt: scout.updatedAt,
        },
      })

      console.log(`   ✅ Added scout ${scout.displayName} to family`)
    }
  }
  console.log(`   Completed scout family assignments\n`)

  // Step 6: Create audit log entry for migration
  console.log('📝 Step 6: Creating audit log entry...')
  const firstAdmin = users.find((u) => u.role === 'leader')
  if (firstAdmin) {
    await prisma.auditLog.create({
      data: {
        userId: firstAdmin.id,
        action: 'USER_CREATED', // Using generic action for migration
        targetType: 'System',
        targetId: 'migration',
        metadata: {
          type: 'roster_migration',
          usersProcessed: users.length,
          familiesCreated: familyGroupMap.size,
          scoutsProcessed: scouts.length,
          timestamp: new Date().toISOString(),
        },
      },
    })
  }
  console.log(`   ✅ Created audit log entry\n`)

  // Step 7: Summary
  console.log('📊 Migration Summary:')
  console.log(`   Total users processed: ${users.length}`)
  console.log(`   Person records created: ${users.length}`)
  console.log(`   UserRole records created: ${users.length}`)
  console.log(`   FamilyGroups created: ${familyGroupMap.size}`)
  console.log(`   Scouts added to families: ${scouts.length}`)

  console.log('\n✅ Migration completed successfully!\n')
  console.log('Next steps:')
  console.log('1. Run verification script: npx tsx scripts/verify-roster-migration.ts')
  console.log('2. Review data in database')
  console.log('3. Update application code to use new RBAC system (lib/rbac-v2.ts)')
  console.log('4. Test thoroughly before deploying')
}

main()
  .catch((e) => {
    console.error('❌ Migration failed:')
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
