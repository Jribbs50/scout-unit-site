/**
 * Fix users who have UserRole_New but null role in User table
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixUserRoles() {
  console.log('Fixing user roles...\n')

  // Find users with null role
  const usersWithNullRole = await prisma.user.findMany({
    where: {
      role: null,
    },
    include: {
      roles: true,
    },
  })

  console.log(`Found ${usersWithNullRole.length} users with null role`)

  for (const user of usersWithNullRole) {
    if (user.roles.length > 0) {
      // Use the first role as the primary role for backwards compatibility
      const primaryRole = user.roles[0].role.toLowerCase()

      await prisma.user.update({
        where: { id: user.id },
        data: { role: primaryRole as any },
      })

      console.log(`✓ Updated ${user.email} - set role to ${primaryRole}`)
    }
  }

  console.log('\nDone!')
}

fixUserRoles()
  .catch((error) => {
    console.error('Error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
