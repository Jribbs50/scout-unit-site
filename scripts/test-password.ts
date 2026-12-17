import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function testPassword() {
  const email = process.argv[2]?.toLowerCase()
  const testPassword = process.argv[3]

  if (!email || !testPassword) {
    console.log('Usage: npx tsx scripts/test-password.ts <email> <password>')
    process.exit(1)
  }

  const user = await prisma.user.findUnique({
    where: { email },
  })

  if (!user) {
    console.log('User not found')
    return
  }

  console.log('User found:')
  console.log('  Email:', user.email)
  console.log('  Role:', user.role)
  console.log('  Active:', user.isActive)
  console.log('  Has password hash:', !!user.passwordHash)

  if (user.passwordHash) {
    const isValid = await bcrypt.compare(testPassword, user.passwordHash)
    console.log('Password verification:', isValid ? 'VALID' : 'INVALID')
  } else {
    console.log('No password hash stored')
  }
}

testPassword()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
