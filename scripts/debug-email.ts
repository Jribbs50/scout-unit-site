/**
 * Debug script to find all records associated with an email
 * Usage: npx tsx scripts/debug-email.ts <email>
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function debugEmail() {
  const email = process.argv[2]

  if (!email) {
    console.error('Usage: npx tsx scripts/debug-email.ts <email>')
    process.exit(1)
  }

  console.log(`\n🔍 Searching for records with email: ${email}\n`)

  // Check users table
  const users = await prisma.user.findMany({
    where: {
      OR: [
        { email: email.toLowerCase() },
        { email: { contains: email.toLowerCase() } },
      ],
    },
    select: {
      id: true,
      email: true,
      isActive: true,
      personId: true,
      displayName: true,
    },
  })

  console.log(`📧 Users with this email (${users.length}):`)
  users.forEach((user) => {
    console.log(`  - ID: ${user.id}`)
    console.log(`    Email: ${user.email}`)
    console.log(`    Active: ${user.isActive}`)
    console.log(`    PersonID: ${user.personId}`)
    console.log(`    Name: ${user.displayName}`)
    console.log()
  })

  // Check people table
  const people = await prisma.person.findMany({
    where: {
      email: email.toLowerCase(),
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      isActive: true,
    },
  })

  console.log(`👤 People with this email (${people.length}):`)
  people.forEach((person) => {
    console.log(`  - ID: ${person.id}`)
    console.log(`    Name: ${person.firstName} ${person.lastName}`)
    console.log(`    Email: ${person.email}`)
    console.log(`    Active: ${person.isActive}`)
    console.log()
  })

  // Check memberships for these people
  if (people.length > 0) {
    const memberships = await prisma.familyMembership.findMany({
      where: {
        personId: {
          in: people.map((p) => p.id),
        },
      },
      include: {
        familyGroup: true,
      },
    })

    console.log(`📋 Memberships (${memberships.length}):`)
    memberships.forEach((m) => {
      console.log(`  - ID: ${m.id}`)
      console.log(`    Family: ${m.familyGroup.name}`)
      console.log(`    Status: ${m.status}`)
      console.log(`    Type: ${m.type}`)
      console.log()
    })
  }
}

debugEmail()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
