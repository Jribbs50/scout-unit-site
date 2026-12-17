/**
 * Convert all user emails to lowercase for consistency
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixEmailCase() {
  console.log('Converting emails to lowercase...\n')

  const users = await prisma.user.findMany({
    select: { id: true, email: true },
  })

  for (const user of users) {
    const lowercaseEmail = user.email.toLowerCase()

    if (user.email !== lowercaseEmail) {
      await prisma.user.update({
        where: { id: user.id },
        data: { email: lowercaseEmail },
      })
      console.log(`✓ Updated: ${user.email} → ${lowercaseEmail}`)
    } else {
      console.log(`  Already lowercase: ${user.email}`)
    }
  }

  console.log('\nDone!')
}

fixEmailCase()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
