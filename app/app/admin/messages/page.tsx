import { Metadata } from 'next'
import { requireLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { MessageSquare, Inbox } from 'lucide-react'
import { MessageRow } from './message-row'
import { getSiteSetupState } from '@/lib/site-settings'

export const metadata: Metadata = {
  title: 'Messages',
  description: 'View and manage contact form submissions.',
}

async function cleanupOldMessages() {
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

  try {
    await prisma.contactMessage.deleteMany({
      where: {
        responded: true,
        respondedAt: { lte: thirtyDaysAgo },
      },
    })
  } catch (error) {
    console.error('Failed to cleanup old messages:', error)
  }
}

async function getMessages(filter?: string) {
  try {
    const where =
      filter === 'unresponded'
        ? { responded: false }
        : filter === 'responded'
          ? { responded: true }
          : undefined

    return await prisma.contactMessage.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })
  } catch {
    return []
  }
}

interface PageProps {
  searchParams: Promise<{ filter?: string }>
}

export default async function AdminMessagesPage({ searchParams }: PageProps) {
  await requireLeader()

  // Cleanup old responded messages
  await cleanupOldMessages()

  const params = await searchParams
  const filter = params.filter || 'all'
  const messages = await getMessages(filter)
  const { settings } = await getSiteSetupState()

  const unrespondedCount = await prisma.contactMessage.count({
    where: { responded: false },
  })

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">Messages</h1>
        <p className="text-neutral-600 mt-1">
          Contact form submissions from the Join Us page
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-neutral-200">
        <FilterTab href="/app/admin/messages" active={filter === 'all'} label="All" />
        <FilterTab
          href="/app/admin/messages?filter=unresponded"
          active={filter === 'unresponded'}
          label="Unresponded"
          count={unrespondedCount}
        />
        <FilterTab
          href="/app/admin/messages?filter=responded"
          active={filter === 'responded'}
          label="Responded"
        />
      </div>

      {/* Messages List */}
      {messages.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Inbox className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-neutral-900 mb-2">
              {filter === 'unresponded'
                ? 'No unresponded messages'
                : filter === 'responded'
                  ? 'No responded messages'
                  : 'No messages yet'}
            </h3>
            <p className="text-neutral-600">
              {filter === 'all'
                ? 'Messages from the Join Us contact form will appear here.'
                : 'Check back later.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {messages.map((message) => (
            <MessageRow key={message.id} message={message} unitName={settings.displayName} />
          ))}
        </div>
      )}
    </div>
  )
}

interface FilterTabProps {
  href: string
  active: boolean
  label: string
  count?: number
}

function FilterTab({ href, active, label, count }: FilterTabProps) {
  return (
    <a
      href={href}
      className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
        active
          ? 'border-scout-600 text-scout-600'
          : 'border-transparent text-neutral-600 hover:text-neutral-900 hover:border-neutral-300'
      }`}
    >
      {label}
      {count !== undefined && count > 0 && (
        <Badge variant="danger" className="ml-2">
          {count}
        </Badge>
      )}
    </a>
  )
}
