import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { requireLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EventForm } from '@/components/forms/event-form'
import { ArrowLeft } from 'lucide-react'
import { DeleteEventButton } from './delete-button'

interface Props {
  params: Promise<{ eventId: string }>
}

async function getEvent(eventId: string) {
  try {
    return await prisma.event.findUnique({
      where: { id: eventId },
    })
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { eventId } = await params
  const event = await getEvent(eventId)
  return {
    title: event ? `Edit: ${event.title}` : 'Event Not Found',
  }
}

export default async function EditEventPage({ params }: Props) {
  await requireLeader()
  const { eventId } = await params
  const event = await getEvent(eventId)

  if (!event) notFound()

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link href="/app/admin/events">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Events
        </Button>
      </Link>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Edit Event</CardTitle>
          <DeleteEventButton eventId={event.id} eventTitle={event.title} />
        </CardHeader>
        <CardContent>
          <EventForm event={event} mode="edit" />
        </CardContent>
      </Card>
    </div>
  )
}
