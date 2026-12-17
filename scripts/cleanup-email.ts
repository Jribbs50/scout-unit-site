/**
 * Cleanup script to free up an email address
 * Usage: npx tsx scripts/cleanup-email.ts <email>
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function cleanupEmail() {
  const email = process.argv[2]

  if (!email) {
    console.error('Usage: npx tsx scripts/cleanup-email.ts <email>')
    process.exit(1)
  }

  console.log(`\n🧹 Cleaning up records with email: ${email}\n`)

  await prisma.$transaction(async (tx) => {
    // Find all users with this email
    const users = await tx.user.findMany({
      where: {
        email: email.toLowerCase(),
      },
    })

    console.log(`Found ${users.length} user(s) with this email`)

    for (const user of users) {
      console.log(`\n📧 Processing user ${user.id}:`)

      if (user.isActive) {
        console.log(`  ⚠️  User is ACTIVE - skipping for safety`)
        continue
      }

      // Delete user roles
      const rolesDeleted = await tx.userRole_New.deleteMany({
        where: { userId: user.id },
      })
      console.log(`  ✓ Deleted ${rolesDeleted.count} role(s)`)

      // Delete sessions
      const sessionsDeleted = await tx.session.deleteMany({
        where: { userId: user.id },
      })
      console.log(`  ✓ Deleted ${sessionsDeleted.count} session(s)`)

      // Delete accounts
      const accountsDeleted = await tx.account.deleteMany({
        where: { userId: user.id },
      })
      console.log(`  ✓ Deleted ${accountsDeleted.count} account(s)`)

      // Archive the email
      await tx.user.update({
        where: { id: user.id },
        data: {
          email: `deleted_${user.id}@temp.local`,
          personId: null,
          isActive: false,
        },
      })
      console.log(`  ✓ Email archived to: deleted_${user.id}@temp.local`)
    }

    // Find people with this email who have no active memberships
    const people = await tx.person.findMany({
      where: {
        email: email.toLowerCase(),
      },
      include: {
        familyMemberships: true,
      },
    })

    console.log(`\nFound ${people.length} person/people with this email`)

    for (const person of people) {
      console.log(`\n👤 Processing person ${person.id} (${person.firstName} ${person.lastName}):`)

      if (person.familyMemberships.length > 0) {
        console.log(`  ⚠️  Person has ${person.familyMemberships.length} membership(s) - skipping for safety`)
        continue
      }

      // Delete person if no memberships
      await tx.person.delete({
        where: { id: person.id },
      })
      console.log(`  ✓ Person deleted (no memberships)`)
    }
  })

  console.log(`\n✅ Cleanup complete! Email ${email} should now be available.\n`)
}

cleanupEmail()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
