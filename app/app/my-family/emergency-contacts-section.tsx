'use client'

import { useEffect, useState, useTransition } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Phone, Plus, Trash2, Pencil, ShieldAlert } from 'lucide-react'
import toast from 'react-hot-toast'

interface EmergencyContact {
  id: string
  name: string
  phone: string
  relationship: string
}

type Draft = Omit<EmergencyContact, 'id'>

const EMPTY_DRAFT: Draft = { name: '', phone: '', relationship: '' }

/**
 * The family's emergency contact address book.
 *
 * These are the people prefilled on every campout. Rendered only for adults —
 * the page hides this section from scouts.
 */
export function EmergencyContactsSection() {
  const [contacts, setContacts] = useState<EmergencyContact[]>([])
  const [loading, setLoading] = useState(true)
  const [isPending, startTransition] = useTransition()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const res = await fetch('/api/my-family/emergency-contacts')
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled) setContacts(data.contacts || [])
      } catch {
        // Leave the list empty; the section still renders its empty state.
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  function startAdd() {
    setEditingId(null)
    setDraft(EMPTY_DRAFT)
    setAdding(true)
  }

  function startEdit(contact: EmergencyContact) {
    setAdding(false)
    setEditingId(contact.id)
    setDraft({
      name: contact.name,
      phone: contact.phone,
      relationship: contact.relationship,
    })
  }

  function cancelEdit() {
    setAdding(false)
    setEditingId(null)
    setDraft(EMPTY_DRAFT)
  }

  function handleSave() {
    if (!draft.name.trim() || !draft.phone.trim() || !draft.relationship.trim()) {
      toast.error('Name, phone and relationship are all required')
      return
    }

    startTransition(async () => {
      try {
        const editing = Boolean(editingId)
        const res = await fetch(
          editing
            ? `/api/my-family/emergency-contacts/${editingId}`
            : '/api/my-family/emergency-contacts',
          {
            method: editing ? 'PATCH' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(draft),
          }
        )

        const data = await res.json().catch(() => ({}))

        if (!res.ok) {
          toast.error(typeof data.error === 'string' ? data.error : 'Failed to save contact')
          return
        }

        setContacts((previous) =>
          editing
            ? previous.map((contact) => (contact.id === editingId ? data.contact : contact))
            : [...previous, data.contact]
        )
        toast.success(editing ? 'Contact updated' : 'Contact added')
        cancelEdit()
      } catch {
        toast.error('Something went wrong')
      }
    })
  }

  function handleDelete(contact: EmergencyContact) {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/my-family/emergency-contacts/${contact.id}`, {
          method: 'DELETE',
        })

        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          toast.error(typeof data.error === 'string' ? data.error : 'Failed to remove contact')
          return
        }

        setContacts((previous) => previous.filter((item) => item.id !== contact.id))
        toast.success(`Removed ${contact.name}`)
      } catch {
        toast.error('Something went wrong')
      }
    })
  }

  const isEditingSomething = adding || editingId !== null

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Emergency Contacts</CardTitle>
          {!loading && contacts.length < 2 && <Badge variant="warning">Add 2 contacts</Badge>}
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-neutral-600 mb-4">
          Two people a leader can reach during a campout. These are prefilled whenever you
          confirm contacts for a trip, and you can swap in someone else for a single campout
          without changing this list. Scouts cannot see or edit these.
        </p>

        {!loading && contacts.length < 2 && (
          <div className="flex items-start gap-3 p-4 mb-4 bg-amber-50 rounded-xl border border-amber-200">
            <ShieldAlert className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-amber-800">
              Campouts ask for two emergency contacts. Saving them here means you will not have
              to type them in for every trip.
            </p>
          </div>
        )}

        {loading ? (
          <p className="text-sm text-neutral-500">Loading contacts...</p>
        ) : (
          <div className="space-y-3">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className="flex items-start justify-between gap-4 p-4 bg-neutral-50 rounded-xl"
              >
                {editingId === contact.id ? (
                  <div className="flex-1 space-y-3">
                    <Input
                      label="Name"
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    />
                    <Input
                      label="Phone"
                      type="tel"
                      value={draft.phone}
                      onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                    />
                    <Input
                      label="Relationship"
                      value={draft.relationship}
                      onChange={(e) => setDraft({ ...draft, relationship: e.target.value })}
                    />
                    <div className="flex gap-2">
                      <Button
                        variant="scout"
                        size="sm"
                        onClick={handleSave}
                        loading={isPending}
                      >
                        Save
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={cancelEdit}
                        disabled={isPending}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start gap-3">
                      <Phone className="w-4 h-4 text-neutral-400 mt-1 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-neutral-900">
                          {contact.name}{' '}
                          <span className="font-normal text-neutral-500">
                            ({contact.relationship})
                          </span>
                        </p>
                        <p className="text-sm text-neutral-600">{contact.phone}</p>
                      </div>
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => startEdit(contact)}
                        disabled={isPending}
                        title={`Edit ${contact.name}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(contact)}
                        disabled={isPending}
                        title={`Remove ${contact.name}`}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))}

            {adding && (
              <div className="space-y-3 p-4 bg-neutral-50 rounded-xl">
                <Input
                  label="Name"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="Jane Smith"
                />
                <Input
                  label="Phone"
                  type="tel"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  placeholder="(262) 555-0134"
                />
                <Input
                  label="Relationship"
                  value={draft.relationship}
                  onChange={(e) => setDraft({ ...draft, relationship: e.target.value })}
                  placeholder="Grandmother"
                />
                <div className="flex gap-2">
                  <Button variant="scout" size="sm" onClick={handleSave} loading={isPending}>
                    Add Contact
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={cancelEdit}
                    disabled={isPending}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {contacts.length === 0 && !adding && (
              <p className="text-sm text-neutral-500">No emergency contacts saved yet.</p>
            )}

            {!isEditingSomething && (
              <Button variant="secondary" size="sm" onClick={startAdd} disabled={isPending}>
                <Plus className="w-4 h-4 mr-1" />
                Add Contact
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
