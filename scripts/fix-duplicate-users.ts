/**
 * Find and fix duplicate user accounts with same personId
 * This clears personId from inactive users to allow new account creation
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixDuplicateUsers() {
  console.log('Finding users with duplicate personId...\n')

  // Find all inactive users with a personId
  const inactiveUsers = await prisma.user.findMany({
    where: {
      isActive: false,
      personId: { not: null },
    },
    select: {
      id: true,
      email: true,
      personId: true,
      isActive: true,
    },
  })

  console.log(`Found ${inactiveUsers.length} inactive users with personId\n`)

  for (const user of inactiveUsers) {
    console.log(`Clearing personId for inactive user:`)
    console.log(`  User ID: ${user.id}`)
    console.log(`  Email: ${user.email}`)
    console.log(`  Person ID: ${user.personId}`)

    // Clear the personId to allow new user creation
    await prisma.user.update({
      where: { id: user.id },
      data: { personId: null },
    })

    console.log(`  ✓ Cleared personId\n`)
  }

  console.log('Done!')
}

fixDuplicateUsers()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
