/**
 * Verification Script: Check roster migration integrity
 *
 * Verifies that the data migration completed successfully and data integrity is maintained.
 *
 * Run with: npx tsx scripts/verify-roster-migration.ts
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🔍 Starting roster migration verification...\n')

  let errors = 0
  let warnings = 0

  // Check 1: All users should have Person records
  console.log('✅ Check 1: User-Person linkage')
  const usersWithoutPerson = await prisma.user.count({
    where: { personId: null },
  })
  if (usersWithoutPerson > 0) {
    console.error(`   ❌ ERROR: ${usersWithoutPerson} users without Person records`)
    errors++
  } else {
    console.log(`   ✅ All users have Person records`)
  }

  // Check 2: All users should have at least one role
  console.log('\n✅ Check 2: User roles')
  const users = await prisma.user.findMany({
    include: {
      roles: true,
    },
  })

  const usersWithoutRoles = users.filter((u) => u.roles.length === 0)
  if (usersWithoutRoles.length > 0) {
    console.error(`   ❌ ERROR: ${usersWithoutRoles.length} users without roles:`)
    usersWithoutRoles.forEach((u) => console.error(`      - ${u.displayName} (${u.email})`))
    errors++
  } else {
    console.log(`   ✅ All users have at least one role`)
  }

  // Check 3: Verify role distribution
  console.log('\n✅ Check 3: Role distribution')
  const roleCounts = await prisma.userRole_New.groupBy({
    by: ['role'],
    _count: true,
  })
  console.log('   Role breakdown:')
  roleCounts.forEach((rc) => {
    console.log(`      ${rc.role}: ${rc._count}`)
  })

  // Check 4: All Person records should be linked to families
  console.log('\n✅ Check 4: Person-Family linkage')
  const peopleWithoutFamily = await prisma.person.count({
    where: {
      familyMemberships: {
        none: {},
      },
    },
  })
  if (peopleWithoutFamily > 0) {
    console.warn(`   ⚠️  WARNING: ${peopleWithoutFamily} people not in any family`)
    const orphans = await prisma.person.findMany({
      where: {
        familyMemberships: {
          none: {},
        },
      },
      include: {
        user: true,
      },
    })
    orphans.forEach((p) => {
      console.warn(`      - ${p.firstName} ${p.lastName} (${p.user?.email || 'no user'})`)
    })
    warnings++
  } else {
    console.log(`   ✅ All people are in families`)
  }

  // Check 5: Verify family group structure
  console.log('\n✅ Check 5: Family group structure')
  const families = await prisma.familyGroup.findMany({
    include: {
      memberships: {
        include: {
          person: {
            include: {
              user: true,
            },
          },
        },
      },
    },
  })

  console.log(`   Total families: ${families.length}`)

  const familiesWithoutMembers = families.filter((f) => f.memberships.length === 0)
  if (familiesWithoutMembers.length > 0) {
    console.warn(`   ⚠️  WARNING: ${familiesWithoutMembers.length} empty families`)
    warnings++
  }

  const familiesWithoutAdults = families.filter(
    (f) => !f.memberships.some((m) => m.type === 'ADULT')
  )
  if (familiesWithoutAdults.length > 0) {
    console.warn(`   ⚠️  WARNING: ${familiesWithoutAdults.length} families without adults`)
    warnings++
  }

  const familyStats = {
    totalMembers: families.reduce((sum, f) => sum + f.memberships.length, 0),
    totalAdults: families.reduce(
      (sum, f) => sum + f.memberships.filter((m) => m.type === 'ADULT').length,
      0
    ),
    totalScouts: families.reduce(
      (sum, f) => sum + f.memberships.filter((m) => m.type === 'SCOUT').length,
      0
    ),
  }

  console.log(`   Total members: ${familyStats.totalMembers}`)
  console.log(`   Total adults: ${familyStats.totalAdults}`)
  console.log(`   Total scouts: ${familyStats.totalScouts}`)

  // Check 6: Verify old parent-scout relationships match new family structure
  console.log('\n✅ Check 6: Parent-Scout relationship preservation')
  const scoutUsers = await prisma.user.findMany({
    where: {
      role: 'scout',
      parentId: { not: null },
    },
    include: {
      person: {
        include: {
          familyMemberships: {
            include: {
              familyGroup: {
                include: {
                  memberships: {
                    include: {
                      person: {
                        include: {
                          user: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      parent: true,
    },
  })

  let relationshipMismatches = 0
  for (const scout of scoutUsers) {
    if (!scout.parentId || !scout.parent) continue

    // Check if scout and parent are in the same family
    const scoutFamily = scout.person?.familyMemberships[0]?.familyGroup
    if (!scoutFamily) {
      console.error(`   ❌ Scout ${scout.displayName} not in any family`)
      relationshipMismatches++
      continue
    }

    const parentInSameFamily = scoutFamily.memberships.some(
      (m) => m.person.user?.id === scout.parentId
    )

    if (!parentInSameFamily) {
      console.error(
        `   ❌ Scout ${scout.displayName} and parent ${scout.parent.displayName} not in same family`
      )
      relationshipMismatches++
    }
  }

  if (relationshipMismatches > 0) {
    console.error(`   ❌ ERROR: ${relationshipMismatches} parent-scout relationship mismatches`)
    errors++
  } else {
    console.log(`   ✅ All parent-scout relationships preserved in families`)
  }

  // Check 7: Verify all memberships are ACTIVE
  console.log('\n✅ Check 7: Membership status')
  const membershipsByStatus = await prisma.familyMembership.groupBy({
    by: ['status'],
    _count: true,
  })
  console.log('   Membership status breakdown:')
  membershipsByStatus.forEach((ms) => {
    console.log(`      ${ms.status}: ${ms._count}`)
  })

  const pendingMemberships = membershipsByStatus.find((ms) => ms.status === 'PENDING')
  if (pendingMemberships && pendingMemberships._count > 0) {
    console.warn(
      `   ⚠️  WARNING: ${pendingMemberships._count} memberships still PENDING (expected after migration)`
    )
  }

  // Check 8: Verify no duplicate Person records
  console.log('\n✅ Check 8: Duplicate detection')
  const duplicateEmails = await prisma.person.groupBy({
    by: ['email'],
    where: {
      email: { not: null },
    },
    having: {
      email: {
        _count: {
          gt: 1,
        },
      },
    },
    _count: true,
  })

  if (duplicateEmails.length > 0) {
    console.warn(`   ⚠️  WARNING: ${duplicateEmails.length} duplicate email addresses in Person table`)
    console.warn('      Note: This is expected as Person.email is non-unique')
    duplicateEmails.forEach((de) => {
      console.warn(`      - ${de.email}: ${de._count} occurrences`)
    })
  } else {
    console.log(`   ✅ No duplicate emails in Person table`)
  }

  // Summary
  console.log('\n' + '='.repeat(60))
  console.log('📊 Verification Summary:')
  console.log('='.repeat(60))
  console.log(`Total users: ${users.length}`)
  console.log(`Total people: ${await prisma.person.count()}`)
  console.log(`Total families: ${families.length}`)
  console.log(`Total memberships: ${await prisma.familyMembership.count()}`)
  console.log(`Total audit logs: ${await prisma.auditLog.count()}`)
  console.log()
  console.log(`Errors: ${errors}`)
  console.log(`Warnings: ${warnings}`)
  console.log()

  if (errors > 0) {
    console.error('❌ Verification FAILED - please review errors above')
    process.exit(1)
  } else if (warnings > 0) {
    console.warn('⚠️  Verification completed with warnings - please review')
    process.exit(0)
  } else {
    console.log('✅ Verification PASSED - migration successful!')
    process.exit(0)
  }
}

main()
  .catch((e) => {
    console.error('❌ Verification failed with exception:')
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
