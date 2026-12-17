/**
 * Cleanup script to deactivate Person records that have no active memberships
 * This fixes any scouts/adults that were deleted before we added the auto-deactivation logic
 */

import { PrismaClient, MembershipStatus } from '@prisma/client'

const prisma = new PrismaClient()

async function cleanupInactivePersons() {
  console.log('Starting cleanup of inactive persons...\n')

  // Find all active persons
  const activePersons = await prisma.person.findMany({
    where: {
      isActive: true,
    },
    include: {
      familyMemberships: {
        where: {
          status: MembershipStatus.ACTIVE,
        },
      },
    },
  })

  console.log(`Found ${activePersons.length} active persons`)

  // Find persons with no active memberships
  const orphanedPersons = activePersons.filter((p) => p.familyMemberships.length === 0)

  console.log(`Found ${orphanedPersons.length} persons with no active memberships\n`)

  if (orphanedPersons.length === 0) {
    console.log('No cleanup needed!')
    return
  }

  console.log('Orphaned persons:')
  orphanedPersons.forEach((p) => {
    console.log(`  - ${p.firstName} ${p.lastName} (${p.dateOfBirth?.toISOString().split('T')[0] || 'no DOB'})`)
  })

  // Deactivate orphaned persons
  console.log('\nDeactivating orphaned persons...')

  const result = await prisma.person.updateMany({
    where: {
      id: {
        in: orphanedPersons.map((p) => p.id),
      },
    },
    data: {
      isActive: false,
    },
  })

  console.log(`\n✓ Deactivated ${result.count} persons`)
  console.log('Cleanup complete!')
}

cleanupInactivePersons()
  .catch((error) => {
    console.error('Error during cleanup:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
