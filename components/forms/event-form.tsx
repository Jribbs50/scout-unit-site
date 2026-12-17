'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import toast from 'react-hot-toast'
import type { Event } from '@prisma/client'

// Default RSVP required based on category
const categoryRsvpDefaults: Record<string, boolean> = {
  troop_meeting: false,
  patrol_meeting: false,
  campout: true,
  committee_meeting: false,
  plc: false,
  court_of_honor: true,
  service_project: true,
  special_event: true,
}

interface EventFormProps {
  event?: Event | null
  mode: 'create' | 'edit'
}

export function EventForm({ event, mode }: EventFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [category, setCategory] = useState(event?.category || 'troop_meeting')
  const [rsvpRequired, setRsvpRequired] = useState(
    event?.rsvpRequired ?? categoryRsvpDefaults[event?.category || 'troop_meeting']
  )
  const [dateError, setDateError] = useState<string | null>(null)
  const [sendEmail, setSendEmail] = useState(true)
  const [sendReminderEmail, setSendReminderEmail] = useState(
    event?.sendReminderEmail ?? true
  )

  // Update RSVP default when category changes (only in create mode)
  useEffect(() => {
    if (mode === 'create') {
      setRsvpRequired(categoryRsvpDefaults[category] ?? false)
    }
  }, [category, mode])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setDateError(null)

    const formData = new FormData(e.currentTarget)
    const startDatetime = formData.get('startDatetime') as string
    const endDatetime = (formData.get('endDatetime') as string) || null

    // Validate end date is after start date
    if (endDatetime && new Date(endDatetime) < new Date(startDatetime)) {
      setDateError('End date & time must be after start date & time')
      return
    }

    setIsSubmitting(true)

    const data = {
      title: formData.get('title') as string,
      startDatetime,
      endDatetime,
      locationText: formData.get('locationText') as string,
      category: category,
      rsvpRequired: rsvpRequired,
      costAmount: formData.get('costAmount') ? parseFloat(formData.get('costAmount') as string) : null,
      description: (formData.get('description') as string) || null,
      packingNotes: (formData.get('packingNotes') as string) || null,
      visibility: formData.get('visibility') as 'public' | 'member_only',
      sendReminderEmail,
      reminderOffsetHours: 48,
      ...(mode === 'create' && { sendEmail }),
    }

    try {
      const url = mode === 'create' ? '/api/admin/events' : `/api/admin/events/${event?.id}`
      const method = mode === 'create' ? 'POST' : 'PUT'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.message || 'Failed to save event')
      }

      toast.success(mode === 'create' ? 'Event created!' : 'Event updated!')
      router.push('/app/admin/events')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save event')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Format datetime for input
  function formatDatetimeLocal(date: Date | string | null | undefined): string {
    if (!date) return ''
    const d = typeof date === 'string' ? new Date(date) : date
    return d.toISOString().slice(0, 16)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Input
        label="Event Title"
        name="title"
        required
        defaultValue={event?.title}
        placeholder="Monthly Campout"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Input
          label="Start Date & Time"
          type="datetime-local"
          name="startDatetime"
          required
          defaultValue={formatDatetimeLocal(event?.startDatetime)}
        />
        <Input
          label="End Date & Time (optional)"
          type="datetime-local"
          name="endDatetime"
          defaultValue={formatDatetimeLocal(event?.endDatetime)}
          error={dateError || undefined}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Input
          label="Location (Full Address)"
          name="locationText"
          required
          defaultValue={event?.locationText}
          placeholder="Camp Thunderbird, 123 Forest Rd"
        />
        <Select
          label="Event Category"
          name="category"
          value={category}
          onChange={(e) => setCategory(e.target.value as typeof category)}
          options={[
            { value: 'troop_meeting', label: 'Troop Meeting' },
            { value: 'patrol_meeting', label: 'Patrol Meeting' },
            { value: 'campout', label: 'Campout' },
            { value: 'committee_meeting', label: 'Committee Meeting' },
            { value: 'plc', label: 'PLC (Patrol Leaders Council)' },
            { value: 'court_of_honor', label: 'Court of Honor' },
            { value: 'service_project', label: 'Service Project' },
            { value: 'special_event', label: 'Special Event' },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Input
          label="Cost ($)"
          type="number"
          name="costAmount"
          step="0.01"
          min="0"
          defaultValue={event?.costAmount?.toString() || ''}
          placeholder="25.00"
        />
        <Select
          label="Visibility"
          name="visibility"
          defaultValue={event?.visibility || 'member_only'}
          options={[
            { value: 'member_only', label: 'Members Only' },
            { value: 'public', label: 'Public' },
          ]}
        />
        <Select
          label="RSVP Needed"
          name="rsvpRequired"
          value={rsvpRequired ? 'yes' : 'no'}
          onChange={(e) => setRsvpRequired(e.target.value === 'yes')}
          options={[
            { value: 'yes', label: 'Yes' },
            { value: 'no', label: 'No' },
          ]}
        />
      </div>

      <Textarea
        label="Description"
        name="description"
        defaultValue={event?.description || ''}
        placeholder="Describe the event..."
        rows={4}
      />

      <Textarea
        label="Packing Notes"
        name="packingNotes"
        defaultValue={event?.packingNotes || ''}
        placeholder="What to bring..."
        rows={3}
      />

      {mode === 'create' && (
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={sendEmail}
            onChange={(e) => setSendEmail(e.target.checked)}
            className="w-4 h-4 rounded border-neutral-300 text-scout-600 focus:ring-scout-500"
          />
          <span className="text-sm text-neutral-700">
            Send email notification to all members
          </span>
        </label>
      )}

      <div className="space-y-2">
        <label
          className={`flex items-start gap-3 ${event?.reminderSentAt ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
        >
          <input
            type="checkbox"
            checked={sendReminderEmail}
            disabled={!!event?.reminderSentAt}
            onChange={(e) => setSendReminderEmail(e.target.checked)}
            className="w-4 h-4 mt-0.5 rounded border-neutral-300 text-scout-600 focus:ring-scout-500"
          />
          <span className="text-sm text-neutral-700">
            Send reminder email 2 days before the event (to members subscribed to event emails)
          </span>
        </label>
        {event?.reminderSentAt && (
          <p className="text-xs text-neutral-500 pl-7">
            A reminder has already been sent for this event.
          </p>
        )}
      </div>

      <div className="flex gap-4 pt-4">
        <Button type="submit" variant="scout" loading={isSubmitting}>
          {mode === 'create' ? 'Create Event' : 'Update Event'}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
