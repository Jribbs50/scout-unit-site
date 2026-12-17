/**
 * Create the first admin account.
 * Usage: ADMIN_EMAIL=... ADMIN_NAME=... ADMIN_PASS=... npx tsx scripts/create-admin.ts
 *
 * Set DATABASE_URL in your .env to the database you want to update.
 */

import { PrismaClient, UserRole } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const ADMIN_EMAIL = process.env.ADMIN_EMAIL
const ADMIN_NAME = process.env.ADMIN_NAME
const ADMIN_PASS = process.env.ADMIN_PASS

async function main() {
  if (!ADMIN_EMAIL || !ADMIN_NAME || !ADMIN_PASS) {
    console.error('Set ADMIN_EMAIL, ADMIN_NAME, and ADMIN_PASS in the environment.')
    process.exit(1)
  }

  const existing = await prisma.user.findUnique({ where: { email: ADMIN_EMAIL } })
  if (existing) {
    console.log(`User ${ADMIN_EMAIL} already exists. Nothing created.`)
    return
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASS, 12)

  await prisma.user.create({
    data: {
      email: ADMIN_EMAIL,
      passwordHash,
      displayName: ADMIN_NAME,
      role: UserRole.leader,
      isActive: true,
      roles: {
        create: { role: 'ADMIN_LEADER' },
      },
    },
  })

  console.log(`Admin account created for ${ADMIN_EMAIL}`)
}

main()
  .catch((e) => { console.error('Error:', e); process.exit(1) })
  .finally(() => prisma.$disconnect())
