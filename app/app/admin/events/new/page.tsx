import { Metadata } from 'next'
import Link from 'next/link'
import { requireLeader } from '@/lib/rbac-v2'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EventForm } from '@/components/forms/event-form'
import { ArrowLeft } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Create Event',
  description: 'Create a new troop event.',
}

export default async function NewEventPage() {
  await requireLeader()

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link href="/app/admin/events">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Events
        </Button>
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Create New Event</CardTitle>
        </CardHeader>
        <CardContent>
          <EventForm mode="create" />
        </CardContent>
      </Card>
    </div>
  )
}
