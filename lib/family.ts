import { prisma } from '@/lib/db'

export interface ParentContact {
  email: string
  name: string
}

/**
 * Every active adult in the scout's active family group(s), deduplicated by email.
 *
 * Used to notify parents about a scout's RSVP — both the notification sent when
 * the scout first submits and the weekly reminders that follow until a parent
 * approves or denies it.
 */
export async function getParentContactsForScout(
  scoutUserId: string
): Promise<ParentContact[]> {
  const scoutUser = await prisma.user.findUnique({
    where: { id: scoutUserId },
    include: {
      person: {
        include: {
          familyMemberships: {
            where: { status: 'ACTIVE' },
            include: {
              familyGroup: {
                include: {
                  memberships: {
                    where: {
                      status: 'ACTIVE',
                      type: 'ADULT',
                    },
                    include: {
                      person: {
                        include: {
                          user: {
                            select: {
                              email: true,
                              displayName: true,
                              isActive: true,
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  })

  const contacts = new Map<string, string>() // email -> display name

  scoutUser?.person?.familyMemberships.forEach((membership) => {
    membership.familyGroup.memberships.forEach((adult) => {
      const user = adult.person.user
      if (user?.isActive && user.email) {
        contacts.set(user.email, user.displayName)
      }
    })
  })

  return Array.from(contacts.entries()).map(([email, name]) => ({ email, name }))
}
