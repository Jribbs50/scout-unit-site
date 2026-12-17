/**
 * Deactivate a user by email.
 * Usage: npx tsx scripts/deactivate-user.ts user@example.com
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function deactivate() {
  const email = process.argv[2]?.toLowerCase()
  if (!email) {
    console.error('Usage: npx tsx scripts/deactivate-user.ts user@example.com')
    process.exit(1)
  }

  const result = await prisma.user.update({
    where: { email },
    data: { isActive: false },
  })

  console.log('Deactivated user:', result.email)
}

deactivate()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
