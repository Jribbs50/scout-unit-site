import { Metadata } from 'next'
import Link from 'next/link'
import { requireLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { eventCurrentlyListedWhere } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Calendar,
  FileText,
  FolderOpen,
  Users,
  ArrowRight,
  TrendingUp,
  MessageSquare,
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'Admin Dashboard',
  description: 'Administration dashboard.',
}

async function getStats() {
  try {
    const [eventCount, upcomingEvents, memberCount, newsCount, unrespondedMessages] = await Promise.all([
      prisma.event.count(),
      prisma.event.count({
        where: eventCurrentlyListedWhere(),
      }),
      prisma.user.count(),
      prisma.newsPost.count(),
      prisma.contactMessage.count({
        where: { responded: false },
      }),
    ])

    return { eventCount, upcomingEvents, memberCount, newsCount, unrespondedMessages }
  } catch {
    return { eventCount: 0, upcomingEvents: 0, memberCount: 0, newsCount: 0, unrespondedMessages: 0 }
  }
}

export default async function AdminPage() {
  await requireLeader()
  const stats = await getStats()

  const adminSections = [
    {
      title: 'Events',
      description: 'Create and manage troop events',
      href: '/app/admin/events',
      icon: Calendar,
      stat: `${stats.upcomingEvents} upcoming`,
    },
    {
      title: 'News',
      description: 'Post news and updates',
      href: '/app/admin/news',
      icon: FileText,
      stat: `${stats.newsCount} posts`,
    },
    {
      title: 'Documents',
      description: 'Manage downloadable documents',
      href: '/app/admin/documents',
      icon: FolderOpen,
      stat: 'Forms & policies',
    },
    {
      title: 'Messages',
      description: 'View contact form submissions',
      href: '/app/admin/messages',
      icon: MessageSquare,
      stat: stats.unrespondedMessages > 0
        ? `${stats.unrespondedMessages} unresponded`
        : 'No new messages',
    },
    {
      title: 'Roster',
      description: 'View and export member roster',
      href: '/app/admin/roster',
      icon: Users,
      stat: `${stats.memberCount} members`,
    },
  ]

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">Admin Dashboard</h1>
        <p className="text-neutral-600 mt-1">Manage site content and members</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-scout-100 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-scout-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-neutral-900">{stats.upcomingEvents}</p>
                <p className="text-sm text-neutral-500">Upcoming Events</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-scout-100 flex items-center justify-center">
                <Users className="w-5 h-5 text-scout-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-neutral-900">{stats.memberCount}</p>
                <p className="text-sm text-neutral-500">Members</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-scout-100 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-scout-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-neutral-900">{stats.unrespondedMessages}</p>
                <p className="text-sm text-neutral-500">New Messages</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-scout-100 flex items-center justify-center">
                <FileText className="w-5 h-5 text-scout-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-neutral-900">{stats.newsCount}</p>
                <p className="text-sm text-neutral-500">News Posts</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Admin Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {adminSections.map((section) => (
          <Link key={section.href} href={section.href}>
            <Card interactive className="h-full">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-scout-100 flex items-center justify-center flex-shrink-0">
                    <section.icon className="w-6 h-6 text-scout-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-neutral-900">{section.title}</h3>
                    <p className="text-neutral-600 mt-1">{section.description}</p>
                    <p className="text-sm text-scout-600 font-medium mt-2">{section.stat}</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-neutral-400" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Link href="/app/admin/events/new">
              <Button variant="scout">Create Event</Button>
            </Link>
            <Link href="/app/admin/news/new">
              <Button variant="secondary">Post News</Button>
            </Link>
            <Link href="/app/admin/roster">
              <Button variant="secondary">Export Roster</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
