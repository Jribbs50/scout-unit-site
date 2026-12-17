import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { sendSlackInviteRequestBatch } from '@/lib/email'

/**
 * Slack's shared invite links expire after 30 days on every plan and there is no
 * API to renew them, so the Resources page asks an admin for an invite instead of
 * publishing a link that rots. Set SLACK_INVITE_URL to this unit's own Slack
 * admin invite page. Leave it unset if the unit does not use Slack.
 */
function slackInviteUrl(): string {
  return process.env.SLACK_INVITE_URL || ''
}

/**
 * Best-effort throttle so a double-click does not mail every admin twice.
 * Serverless instances are short-lived and not shared, so this catches the
 * common case rather than enforcing a hard limit.
 */
const REQUEST_COOLDOWN_MS = 10 * 60 * 1000
const recentRequests = new Map<string, number>()

function pruneCooldowns(now: number) {
  Array.from(recentRequests.entries()).forEach(([userId, requestedAt]) => {
    if (now - requestedAt >= REQUEST_COOLDOWN_MS) {
      recentRequests.delete(userId)
    }
  })
}

export async function POST() {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { displayName: true, email: true },
    })

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const now = Date.now()
    pruneCooldowns(now)

    const lastRequestedAt = recentRequests.get(session.user.id)
    if (lastRequestedAt && now - lastRequestedAt < REQUEST_COOLDOWN_MS) {
      return NextResponse.json({
        success: true,
        notified: 0,
        message: 'Your request is already with the troop leaders.',
      })
    }

    // Same audience as the public contact form: every active admin leader.
    const admins = await prisma.user.findMany({
      where: {
        isActive: true,
        roles: {
          some: {
            role: 'ADMIN_LEADER',
          },
        },
      },
      select: { email: true },
    })

    if (admins.length === 0) {
      console.error('[slack-invite] No active admin leaders to notify.')
      return NextResponse.json(
        { error: 'No admins are available right now. Please ask a leader directly.' },
        { status: 503 }
      )
    }

    const inviteUrl = slackInviteUrl()
    if (!inviteUrl) {
      return NextResponse.json(
        { error: 'Slack is not set up for this unit yet.' },
        { status: 400 }
      )
    }

    const sent = await sendSlackInviteRequestBatch({
      adminEmails: admins.map((admin) => admin.email),
      requesterName: user.displayName,
      requesterEmail: user.email,
      slackInviteUrl: inviteUrl,
    })

    if (!sent) {
      return NextResponse.json(
        { error: 'Could not send your request. Please try again in a few minutes.' },
        { status: 502 }
      )
    }

    recentRequests.set(session.user.id, now)
    console.log(
      `[slack-invite] ${user.email} requested a Slack invite. Notified ${admins.length} admin leader(s).`
    )

    return NextResponse.json({
      success: true,
      notified: admins.length,
      message: 'Request sent — a leader will email you a Slack invitation.',
    })
  } catch (error) {
    console.error('[slack-invite] Failed to handle invite request:', error)
    return NextResponse.json({ error: 'Failed to send your request' }, { status: 500 })
  }
}
