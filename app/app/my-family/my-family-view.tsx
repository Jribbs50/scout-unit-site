'use client'

import { useEffect, useState } from 'react'
import { Mail, Phone, Users, Calendar, Edit2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import toast from 'react-hot-toast'
import { formatDateOnly } from '@/lib/utils'

type PersonData = {
  id: string
  firstName: string
  lastName: string
  email: string | null
  phone: string | null
  dateOfBirth: string | null
  isActive: boolean
}

type MemberData = {
  id: string
  type: 'ADULT' | 'SCOUT'
  status: 'ACTIVE' | 'PENDING' | 'INACTIVE'
  invitedEmail: string | null
  person: PersonData
  user: {
    id: string
    email: string
    isActive: boolean
    roles: string[]
  } | null
}

type FamilyData = {
  id: string
  name: string
  primaryLastName: string | null
  members: MemberData[]
}

type RosterResponse = {
  families: FamilyData[]
  canEdit: boolean
  subscriptions?: {
    subscribeToNews: boolean
    subscribeToEvents: boolean
  }
}

export function MyFamilyView({ unitName }: { unitName: string }) {
  const [data, setData] = useState<RosterResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editFormData, setEditFormData] = useState({ email: '', phone: '' })
  const [editingMember, setEditingMember] = useState<MemberData | null>(null)
  const [saving, setSaving] = useState(false)
  const [subscriptions, setSubscriptions] = useState({
    subscribeToNews: true,
    subscribeToEvents: true,
  })
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  useEffect(() => {
    fetchFamily()
  }, [])

  async function fetchFamily() {
    try {
      setLoading(true)
      const res = await fetch('/api/my-family')
      if (!res.ok) throw new Error('Failed to fetch family')
      const data = await res.json()
      setData({ families: data.families, canEdit: false, subscriptions: data.subscriptions })
      if (data.subscriptions) {
        setSubscriptions(data.subscriptions)
      }
      if (data.currentUserId) {
        setCurrentUserId(data.currentUserId)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  function openEditModal(member: MemberData) {
    setEditingMember(member)
    setEditFormData({
      email: member.person.email || '',
      phone: member.person.phone || '',
    })
    setEditModalOpen(true)
  }

  function closeEditModal() {
    setEditModalOpen(false)
    setEditingMember(null)
    setEditFormData({ email: '', phone: '' })
  }

  function saveErrorMessage(result: unknown, fallback: string): string {
    if (!result || typeof result !== 'object') return fallback
    const r = result as {
      error?: string
      details?: Array<{ message?: string; path?: (string | number)[] }>
    }
    if (r.error === 'Validation failed' && Array.isArray(r.details) && r.details.length > 0) {
      const first = r.details[0]?.message
      if (first) return first
    }
    if (typeof r.error === 'string' && r.error.length > 0) return r.error
    return fallback
  }

  async function handleSaveMyInfo() {
    if (!editFormData.email) {
      toast.error('Email is required')
      return
    }

    if (!editingMember) {
      toast.error('No member selected for editing')
      return
    }

    const normalizedNewEmail = editFormData.email.trim().toLowerCase()
    const normalizedOldEmail = (editingMember.person.email || '').trim().toLowerCase()
    const emailChanged = normalizedNewEmail !== normalizedOldEmail

    try {
      setSaving(true)

      // Only the logged-in user's own row uses /me; scouts (even with accounts) use /member/[id]
      const isEditingSelf = Boolean(
        currentUserId && editingMember.user?.id === currentUserId
      )

      let res
      if (isEditingSelf) {
        res = await fetch('/api/my-family/me', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editFormData),
        })
      } else {
        res = await fetch(`/api/my-family/member/${editingMember.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editFormData),
        })
      }

      const result = await res.json()

      if (!res.ok) {
        const msg = saveErrorMessage(result, 'Failed to update')
        const isDuplicate =
          typeof result?.error === 'string' &&
          result.error.toLowerCase().includes('already in use')
        if (isDuplicate) {
          toast.error(
            'That email is already used by another account. Pick a different address.',
            { duration: 7000 }
          )
        } else {
          toast.error(msg, { duration: 6000 })
        }
        return
      }

      toast.success(
        isEditingSelf ? 'Your information has been updated!' : 'Family member information updated!'
      )

      if (emailChanged && editingMember.user) {
        const newEmail = normalizedNewEmail
        if (isEditingSelf) {
          toast(
            `Your login email is now ${newEmail}. Sign out and sign back in so your session matches.`,
            { duration: 10000, icon: '🔑' }
          )
        } else {
          toast(
            `${editingMember.person.firstName}'s login email is now ${newEmail}. They should sign out and sign back in.`,
            { duration: 10000, icon: '🔑' }
          )
        }
      }

      closeEditModal()
      fetchFamily()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update information')
    } finally {
      setSaving(false)
    }
  }

  async function handleSubscriptionChange(field: 'subscribeToNews' | 'subscribeToEvents', value: boolean) {
    const newSubscriptions = { ...subscriptions, [field]: value }
    setSubscriptions(newSubscriptions)

    try {
      // Find the current user's member record
      let currentMember: MemberData | undefined
      for (const family of data?.families || []) {
        currentMember = family.members.find((m) => m.user?.id === currentUserId)
        if (currentMember) break
      }

      if (!currentMember?.person.email) {
        toast.error('Email and phone required to update subscriptions')
        setSubscriptions({ ...subscriptions }) // Revert
        return
      }

      const res = await fetch('/api/my-family/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: currentMember.person.email,
          phone: currentMember.person.phone || '',
          [field]: value,
        }),
      })

      const result = await res.json()

      if (!res.ok) {
        throw new Error(result.error || 'Failed to update subscription')
      }

      toast.success(`${field === 'subscribeToNews' ? 'News' : 'Event'} notifications ${value ? 'enabled' : 'disabled'}`)
    } catch (err) {
      // Revert on error
      setSubscriptions({ ...subscriptions })
      toast.error(err instanceof Error ? err.message : 'Failed to update subscription')
    }
  }

  // Helper function to determine if current user can edit a member
  function canEditMember(member: MemberData, family: FamilyData, currentUserId: string | null): boolean {
    if (!currentUserId) return false

    // Find current user's membership in this family
    const currentUserMember = family.members.find((m) => m.user?.id === currentUserId)

    if (!currentUserMember) return false

    // Check if this member is the current user (can always edit yourself)
    const isSelf = member.user?.id === currentUserId

    if (isSelf) return true

    // If current user is a parent (ADULT), can edit scouts (SCOUT) only
    if (currentUserMember.type === 'ADULT' && member.type === 'SCOUT') {
      return true
    }

    // Scouts cannot edit others, adults cannot edit other adults
    return false
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-scout-600 mx-auto"></div>
          <p className="mt-4 text-neutral-600">Loading family...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <p className="text-red-800">Error: {error}</p>
        <Button onClick={fetchFamily} variant="secondary" className="mt-4">
          Try Again
        </Button>
      </div>
    )
  }

  if (!data || data.families.length === 0) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-8 text-center">
        <Users className="h-12 w-12 text-neutral-400 mx-auto" />
        <h3 className="mt-4 text-lg font-semibold text-neutral-900">No family found</h3>
        <p className="mt-2 text-neutral-600">
          You are not currently linked to a family group. Please contact a troop admin.
        </p>
      </div>
    )
  }

  // Display all families (user might be in multiple)
  return (
    <>
      <div className="space-y-6">
        {/* Email Subscription Preferences */}
        <div className="rounded-xl border border-neutral-200 bg-white p-6">
          <h2 className="text-xl font-bold text-neutral-900 mb-4">Email Notifications</h2>
          <p className="text-sm text-neutral-600 mb-6">
            Choose which email notifications you'd like to receive from {unitName}.
          </p>

          <div className="space-y-4">
            {/* News Subscription */}
            <div className="flex items-center justify-between p-4 rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors">
              <div className="flex-1">
                <h3 className="font-semibold text-neutral-900">News Articles</h3>
                <p className="text-sm text-neutral-600 mt-1">
                  Receive emails when new troop news is posted
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={subscriptions.subscribeToNews}
                  onChange={(e) => handleSubscriptionChange('subscribeToNews', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-scout-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-scout-600"></div>
              </label>
            </div>

            {/* Events Subscription */}
            <div className="flex items-center justify-between p-4 rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors">
              <div className="flex-1">
                <h3 className="font-semibold text-neutral-900">Event Announcements</h3>
                <p className="text-sm text-neutral-600 mt-1">
                  Receive emails when new events are scheduled and optional reminders before events
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={subscriptions.subscribeToEvents}
                  onChange={(e) => handleSubscriptionChange('subscribeToEvents', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-scout-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-scout-600"></div>
              </label>
            </div>
          </div>
        </div>

        {data.families.map((family) => {
          const adults = family.members.filter((m) => m.type === 'ADULT')
          const scouts = family.members.filter((m) => m.type === 'SCOUT')

          return (
            <div key={family.id} className="rounded-xl border border-neutral-200 bg-white p-6">
              {/* Family Header */}
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-neutral-900">{family.name}</h2>
                <p className="mt-1 text-neutral-600">
                  {family.members.length} member{family.members.length !== 1 ? 's' : ''}
                </p>
              </div>

              {/* Adults Section */}
              {adults.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-neutral-700 mb-4">Adults</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {adults.map((member) => (
                      <MemberCard
                        key={member.id}
                        member={member}
                        onEdit={canEditMember(member, family, currentUserId) ? () => openEditModal(member) : undefined}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Scouts Section */}
              {scouts.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-neutral-700 mb-4">Scouts</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {scouts.map((member) => (
                      <MemberCard
                        key={member.id}
                        member={member}
                        onEdit={canEditMember(member, family, currentUserId) ? () => openEditModal(member) : undefined}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Edit Modal */}
      {editModalOpen && editingMember && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-neutral-900">
                {currentUserId && editingMember.user?.id === currentUserId
                  ? 'Edit My Information'
                  : `Edit ${editingMember.person.firstName}'s Information`}
              </h3>
              <button
                onClick={closeEditModal}
                className="text-neutral-400 hover:text-neutral-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">
                  Email <span className="text-red-500">*</span>
                </label>
                <Input
                  type="email"
                  required
                  value={editFormData.email}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, email: e.target.value })
                  }
                  placeholder="your.email@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">
                  Phone
                </label>
                <Input
                  type="tel"
                  value={editFormData.phone}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, phone: e.target.value })
                  }
                  placeholder="(555) 123-4567"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                onClick={closeEditModal}
                variant="secondary"
                className="flex-1"
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveMyInfo}
                className="flex-1"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function MemberCard({
  member,
  onEdit,
}: {
  member: MemberData
  onEdit?: () => void
}) {
  const { person, user, status, invitedEmail } = member

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-semibold text-neutral-900">
              {person.firstName} {person.lastName}
            </h4>
            {status === 'PENDING' && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-700 border border-amber-200">
                Invite Pending
              </span>
            )}
          </div>
          {user && user.roles.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1">
              {user.roles.map((role) => (
                <span
                  key={role}
                  className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-scout-100 text-scout-700"
                >
                  {role.replace('_', ' ')}
                </span>
              ))}
            </div>
          )}
          {status === 'PENDING' && invitedEmail && (
            <p className="text-xs text-neutral-500 mt-1">Invited: {invitedEmail}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {onEdit && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onEdit}
              className="text-scout-600 hover:text-scout-700 hover:bg-scout-50"
              title="Edit my information"
            >
              <Edit2 className="h-4 w-4" />
            </Button>
          )}
          <div className="w-10 h-10 rounded-full bg-scout-100 text-scout-600 flex items-center justify-center font-medium">
            {person.firstName.charAt(0)}
            {person.lastName.charAt(0)}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {person.email && (
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <Mail className="h-4 w-4 flex-shrink-0" />
            <a
              href={`mailto:${person.email}`}
              className="hover:text-scout-600 transition-colors truncate"
            >
              {person.email}
            </a>
          </div>
        )}
        {person.phone && (
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <Phone className="h-4 w-4 flex-shrink-0" />
            <a href={`tel:${person.phone}`} className="hover:text-scout-600 transition-colors">
              {person.phone}
            </a>
          </div>
        )}
        {person.dateOfBirth && member.type === 'SCOUT' && (
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <Calendar className="h-4 w-4 flex-shrink-0" />
            <span>{formatDateOnly(person.dateOfBirth)}</span>
          </div>
        )}
      </div>
    </div>
  )
}
