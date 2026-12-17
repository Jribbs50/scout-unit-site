/**
 * Fix users who have null role by setting it based on their UserRole_New records
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixNullRoles() {
  console.log('Fixing null roles...\n')

  // Use raw SQL to update users with null roles
  const result = await prisma.$executeRaw`
    UPDATE users
    SET role = CAST('parent' AS "UserRole")
    WHERE role IS NULL
      AND id IN (SELECT user_id FROM user_roles WHERE role = 'PARENT')
  `

  console.log(`✓ Updated ${result} user(s) with null roles`)
  console.log('\nDone!')
}

fixNullRoles()
  .catch((error) => {
    console.error('Error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
