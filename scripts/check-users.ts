import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkUsers() {
  // Get all users
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
    },
  })

  console.log('All users:')
  console.table(users)

  // Get all user_roles
  const userRoles = await prisma.userRole_New.findMany()
  console.log('\nAll UserRole_New records:')
  console.table(userRoles)
}

checkUsers()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
