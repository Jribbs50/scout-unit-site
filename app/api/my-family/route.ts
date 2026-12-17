/**
 * GET /api/my-family
 * Returns ONLY the current user's own family group(s)
 * Works for all roles - even admins only see their own family here
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { MembershipStatus } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user's person and their families
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        person: {
          include: {
            familyMemberships: {
              where: {
                status: {
                  in: [MembershipStatus.ACTIVE, MembershipStatus.PENDING],
                },
              },
              include: {
                familyGroup: {
                  include: {
                    memberships: {
                      where: {
                        status: {
                          in: [MembershipStatus.ACTIVE, MembershipStatus.PENDING],
                        },
                      },
                      include: {
                        person: {
                          include: {
                            user: {
                              select: {
                                id: true,
                                email: true,
                                isActive: true,
                                roles: {
                                  select: {
                                    role: true,
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                      orderBy: [
                        { type: 'asc' },
                        { person: { lastName: 'asc' } },
                        { person: { firstName: 'asc' } },
                      ],
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    if (!user?.person?.familyMemberships || user.person.familyMemberships.length === 0) {
      return NextResponse.json({
        families: [],
      })
    }

    const families = user.person.familyMemberships.map((membership) => ({
      id: membership.familyGroup.id,
      name: membership.familyGroup.name,
      primaryLastName: membership.familyGroup.primaryLastName,
      members: membership.familyGroup.memberships.map((m) => ({
        id: m.id,
        type: m.type,
        status: m.status,
        invitedEmail: m.invitedEmail,
        person: {
          id: m.person.id,
          firstName: m.person.firstName,
          lastName: m.person.lastName,
          email: m.person.email,
          phone: m.person.phone,
          dateOfBirth: m.person.dateOfBirth,
          isActive: m.person.isActive,
        },
        user: m.person.user
          ? {
              id: m.person.user.id,
              email: m.person.user.email,
              isActive: m.person.user.isActive,
              roles: m.person.user.roles.map((r) => r.role),
            }
          : null,
      })),
    }))

    return NextResponse.json({
      families,
      subscriptions: {
        subscribeToNews: user.subscribeToNews,
        subscribeToEvents: user.subscribeToEvents,
      },
      currentUserId: session.user.id,
    })
  } catch (error) {
    console.error('Error fetching my family:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
