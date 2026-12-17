/**
 * Links the existing admin user account to a Person + FamilyGroup in the roster.
 * Run once after create-admin.ts if the admin wasn't added via the invite flow.
 *
 * Usage: npx tsx scripts/link-admin-to-roster.ts
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.toLowerCase()
const FIRST_NAME = process.env.ADMIN_FIRST_NAME
const LAST_NAME = process.env.ADMIN_LAST_NAME
const PHONE = process.env.ADMIN_PHONE || ''
const FAMILY_NAME = process.env.ADMIN_FAMILY_NAME || 'Family'

async function main() {
  if (!ADMIN_EMAIL || !FIRST_NAME || !LAST_NAME) {
    console.error('Set ADMIN_EMAIL, ADMIN_FIRST_NAME, and ADMIN_LAST_NAME.')
    process.exit(1)
  }

  // 1. Find the existing user
  const user = await prisma.user.findUnique({ where: { email: ADMIN_EMAIL } })
  if (!user) {
    console.error(`❌ No user found with email ${ADMIN_EMAIL}`)
    process.exit(1)
  }
  console.log(`✅ Found user: ${user.displayName} (${user.id})`)

  // 2. If user already has a personId, skip Person creation
  let personId = user.personId
  if (personId) {
    console.log(`ℹ️  User already linked to Person ${personId}`)
  } else {
    // Create a Person record
    const person = await prisma.person.create({
      data: {
        firstName: FIRST_NAME,
        lastName:  LAST_NAME,
        phone:     PHONE || null,
        email:     ADMIN_EMAIL,
        isActive:  true,
      },
    })
    personId = person.id
    console.log(`✅ Created Person: ${person.firstName} ${person.lastName} (${person.id})`)

    // Link the User to the Person
    await prisma.user.update({
      where: { id: user.id },
      data:  { personId: person.id },
    })
    console.log(`✅ Linked User → Person`)
  }

  // 3. Create or find the FamilyGroup
  let family = await prisma.familyGroup.findFirst({ where: { name: FAMILY_NAME } })
  if (family) {
    console.log(`ℹ️  Family group "${FAMILY_NAME}" already exists (${family.id})`)
  } else {
    family = await prisma.familyGroup.create({
      data: {
        name:            FAMILY_NAME,
        primaryLastName: LAST_NAME,
      },
    })
    console.log(`✅ Created FamilyGroup: "${family.name}" (${family.id})`)
  }

  // 4. Create the FamilyMembership (if not already exists)
  const existing = await prisma.familyMembership.findUnique({
    where: { familyGroupId_personId: { familyGroupId: family.id, personId: personId! } },
  })

  if (existing) {
    console.log(`ℹ️  FamilyMembership already exists (${existing.id})`)
  } else {
    const membership = await prisma.familyMembership.create({
      data: {
        familyGroupId: family.id,
        personId:      personId!,
        type:          'ADULT',
        status:        'ACTIVE',
        activatedAt:   new Date(),
      },
    })
    console.log(`✅ Created FamilyMembership (${membership.id})`)
  }

  console.log(`\n🎉 Done! ${FIRST_NAME} ${LAST_NAME} is now in "${FAMILY_NAME}" on the roster.`)
}

main()
  .catch((e) => { console.error('❌ Error:', e); process.exit(1) })
  .finally(() => prisma.$disconnect())
