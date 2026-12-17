'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, Phone, ShieldAlert } from 'lucide-react'
import { formatDateTime } from '@/lib/utils'
import toast from 'react-hot-toast'

export interface SavedContact {
  id: string
  name: string
  phone: string
  relationship: string
}

export interface ContactValue {
  name: string
  phone: string
  relationship: string
}

export interface ConfirmedContacts {
  contact1: ContactValue
  contact2: ContactValue
  confirmedAt: string
}

interface EmergencyContactsFormProps {
  eventId: string
  attendeeUserId: string
  /** Who the contacts are for, e.g. "you" or a scout's name. */
  attendeeLabel: string
  savedContacts: SavedContact[]
  current?: ConfirmedContacts | null
  /** True once the event has started; contacts can no longer be confirmed or changed. */
  locked?: boolean
}

const EMPTY: ContactValue = { name: '', phone: '', relationship: '' }
const CUSTOM = 'custom'

/** Prefill order: what was confirmed for this trip, else the family's saved contacts. */
function initialValue(
  current: ConfirmedContacts | null | undefined,
  saved: SavedContact[],
  slot: 0 | 1
): ContactValue {
  if (current) return slot === 0 ? current.contact1 : current.contact2
  const contact = saved[slot]
  return contact
    ? { name: contact.name, phone: contact.phone, relationship: contact.relationship }
    : { ...EMPTY }
}

function matchingSavedId(value: ContactValue, saved: SavedContact[]): string {
  const match = saved.find(
    (contact) =>
      contact.name === value.name &&
      contact.phone === value.phone &&
      contact.relationship === value.relationship
  )
  return match ? match.id : CUSTOM
}

export function EmergencyContactsForm({
  eventId,
  attendeeUserId,
  attendeeLabel,
  savedContacts,
  current,
  locked = false,
}: EmergencyContactsFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [editing, setEditing] = useState(!current)
  const [contacts, setContacts] = useState<[ContactValue, ContactValue]>([
    initialValue(current, savedContacts, 0),
    initialValue(current, savedContacts, 1),
  ])

  function update(slot: 0 | 1, field: keyof ContactValue, fieldValue: string) {
    setContacts((previous) => {
      const next: [ContactValue, ContactValue] = [{ ...previous[0] }, { ...previous[1] }]
      next[slot][field] = fieldValue
      return next
    })
  }

  function pickSaved(slot: 0 | 1, contactId: string) {
    setContacts((previous) => {
      const next: [ContactValue, ContactValue] = [{ ...previous[0] }, { ...previous[1] }]

      if (contactId === CUSTOM) {
        next[slot] = { ...EMPTY }
        return next
      }

      const saved = savedContacts.find((contact) => contact.id === contactId)
      if (!saved) return previous

      next[slot] = { name: saved.name, phone: saved.phone, relationship: saved.relationship }
      return next
    })
  }

  async function handleSubmit() {
    const incomplete = contacts.some(
      (contact) => !contact.name.trim() || !contact.phone.trim() || !contact.relationship.trim()
    )
    if (incomplete) {
      toast.error('Both contacts need a name, phone and relationship')
      return
    }

    startTransition(async () => {
      try {
        const res = await fetch(`/api/events/${eventId}/emergency-contacts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            attendeeUserId,
            contact1: contacts[0],
            contact2: contacts[1],
          }),
        })

        const data = await res.json().catch(() => ({}))

        if (!res.ok) {
          toast.error(typeof data.error === 'string' ? data.error : 'Failed to save contacts')
          return
        }

        toast.success('Emergency contacts confirmed')
        setEditing(false)
        router.refresh()
      } catch {
        toast.error('Something went wrong')
      }
    })
  }

  if (current && (!editing || locked)) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 p-3 bg-green-50 rounded-xl">
          <Badge variant="success">
            <CheckCircle className="w-3 h-3 mr-1" />
            Confirmed
          </Badge>
        </div>

        <div className="space-y-3">
          {[current.contact1, current.contact2].map((contact, index) => (
            <div key={index} className="flex items-start gap-3 text-sm">
              <Phone className="w-4 h-4 text-neutral-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium text-neutral-900">
                  {contact.name}{' '}
                  <span className="font-normal text-neutral-500">({contact.relationship})</span>
                </p>
                <p className="text-neutral-600">{contact.phone}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="text-sm text-neutral-500">
          Confirmed on {formatDateTime(new Date(current.confirmedAt))}
        </p>

        {!locked && (
          <Button variant="secondary" onClick={() => setEditing(true)} className="w-full">
            Update Contacts
          </Button>
        )}
      </div>
    )
  }

  if (locked) {
    return (
      <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-amber-800">
            This event has started, so emergency contacts for {attendeeLabel} can no longer be
            entered here. Please give them to a leader directly.
          </p>
        </div>
      </div>
    )
  }

  const savedOptions = [
    ...savedContacts.map((contact) => ({
      value: contact.id,
      label: `${contact.name} (${contact.relationship})`,
    })),
    { value: CUSTOM, label: 'Someone else - enter below' },
  ]

  return (
    <div className="space-y-5">
      <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium text-amber-900 mb-1">Emergency Contacts Required</p>
            <p className="text-sm text-amber-800">
              Two people a leader can reach for {attendeeLabel} during this campout. Pick from
              your saved contacts, or enter someone else just for this trip - changes here do
              not affect your saved list.
            </p>
          </div>
        </div>
      </div>

      {([0, 1] as const).map((slot) => (
        <div key={slot} className="space-y-3 p-4 bg-neutral-50 rounded-xl">
          <p className="font-medium text-neutral-900">Contact {slot + 1}</p>

          {savedContacts.length > 0 && (
            <Select
              label="Use a saved contact"
              options={savedOptions}
              value={matchingSavedId(contacts[slot], savedContacts)}
              onChange={(e) => pickSaved(slot, e.target.value)}
            />
          )}

          <Input
            label="Name"
            value={contacts[slot].name}
            onChange={(e) => update(slot, 'name', e.target.value)}
            placeholder="Jane Smith"
          />
          <Input
            label="Phone"
            type="tel"
            value={contacts[slot].phone}
            onChange={(e) => update(slot, 'phone', e.target.value)}
            placeholder="(262) 555-0134"
          />
          <Input
            label="Relationship"
            value={contacts[slot].relationship}
            onChange={(e) => update(slot, 'relationship', e.target.value)}
            placeholder="Grandmother"
          />
        </div>
      ))}

      {savedContacts.length === 0 && (
        <p className="text-sm text-neutral-500">
          Tip: save contacts under My Family and they will be prefilled for every campout.
        </p>
      )}

      <div className="flex gap-3">
        <Button variant="scout" onClick={handleSubmit} loading={isPending} className="flex-1">
          Confirm Contacts
        </Button>
        {current && (
          <Button variant="secondary" onClick={() => setEditing(false)} disabled={isPending}>
            Cancel
          </Button>
        )}
      </div>
    </div>
  )
}
