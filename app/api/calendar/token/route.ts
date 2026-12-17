import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import crypto from 'crypto'

function generateCalendarToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        calendarToken: true,
        calendarTokenCreatedAt: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({
      token: user.calendarToken,
      createdAt: user.calendarTokenCreatedAt,
    })
  } catch (error) {
    console.error('Get calendar token error:', error)
    return NextResponse.json({ error: 'Failed to retrieve token' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const token = generateCalendarToken()

    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        calendarToken: token,
        calendarTokenCreatedAt: new Date(),
      },
      select: {
        calendarToken: true,
        calendarTokenCreatedAt: true,
      },
    })

    return NextResponse.json({
      token: user.calendarToken,
      createdAt: user.calendarTokenCreatedAt,
    })
  } catch (error) {
    console.error('Generate calendar token error:', error)
    return NextResponse.json({ error: 'Failed to generate token' }, { status: 500 })
  }
}
