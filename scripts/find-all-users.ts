/**
 * Find all users in the database
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function findAllUsers() {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      isActive: true,
      personId: true,
      displayName: true,
    },
    orderBy: {
      email: 'asc',
    },
  })

  console.log(`\n📧 Total users in database: ${users.length}\n`)

  const searchTerm = process.argv[2]?.toLowerCase()

  if (searchTerm) {
    console.log(`🔍 Filtering for emails containing: "${searchTerm}"\n`)
    const filtered = users.filter(u => u.email.toLowerCase().includes(searchTerm))

    filtered.forEach((user) => {
      console.log(`  Email: ${user.email}`)
      console.log(`  ID: ${user.id}`)
      console.log(`  Active: ${user.isActive}`)
      console.log(`  PersonID: ${user.personId}`)
      console.log(`  Name: ${user.displayName}`)
      console.log()
    })

    console.log(`Found ${filtered.length} matching user(s)\n`)
  } else {
    users.forEach((user) => {
      console.log(`  ${user.email} (Active: ${user.isActive})`)
    })
  }
}

findAllUsers()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
