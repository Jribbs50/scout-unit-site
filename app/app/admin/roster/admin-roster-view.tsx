'use client'

import { useEffect, useState } from 'react'
import { ChevronDown, ChevronRight, Mail, Phone, Search, Users, UserPlus, Home, Plus, Download, Trash2, Edit, RefreshCw, Archive, RotateCcw, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import toast from 'react-hot-toast'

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
  personId?: string
  type: 'ADULT' | 'SCOUT'
  status: 'ACTIVE' | 'PENDING' | 'INACTIVE' | 'ARCHIVED'
  invitedEmail: string | null
  archivedAt?: Date
  person?: PersonData | {
    id?: string
    firstName: string
    lastName: string
    email: string | null
    phone: string | null
    dateOfBirth: string | null
  }
  user?: {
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
}

type Tab = 'active' | 'archived'

// Helper to extract person data from member
function getPersonData(member: MemberData) {
  if (member.person && 'firstName' in member.person) {
    return member.person
  }
  // Fallback to member if person is missing (shouldn't happen, but type-safe)
  return {
    id: member.personId,
    firstName: '',
    lastName: '',
    email: null,
    phone: null,
    dateOfBirth: null,
    isActive: true,
  }
}

export function AdminRosterView() {
  const [activeTab, setActiveTab] = useState<Tab>('active')
  const [data, setData] = useState<RosterResponse | null>(null)
  const [archivedData, setArchivedData] = useState<RosterResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedFamilies, setExpandedFamilies] = useState<Set<string>>(new Set())

  // Modal states
  const [showScoutModal, setShowScoutModal] = useState(false)
  const [showParentModal, setShowParentModal] = useState(false)
  const [showFamilyModal, setShowFamilyModal] = useState(false)
  const [editMember, setEditMember] = useState<MemberData | null>(null)
  const [reactivateMember, setReactivateMember] = useState<MemberData | null>(null)

  // Delete confirmation states
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: 'member' | 'family'
    id: string
    name: string
  } | null>(null)

  // Permanent delete confirmation (double confirmation for archived)
  const [permanentDeleteConfirm, setPermanentDeleteConfirm] = useState<{
    membershipId: string
    name: string
    email: string
  } | null>(null)

  useEffect(() => {
    fetchRoster()
  }, [])

  useEffect(() => {
    if (activeTab === 'archived') {
      fetchArchivedRoster()
    } else {
      fetchRoster()
    }
  }, [activeTab])

  async function fetchRoster() {
    try {
      setLoading(true)
      const res = await fetch('/api/roster')
      if (!res.ok) throw new Error('Failed to fetch roster')
      const data = await res.json()
      setData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  async function fetchArchivedRoster() {
    try {
      setLoading(true)
      const res = await fetch('/api/roster/archived')
      if (!res.ok) throw new Error('Failed to fetch archived roster')
      const data = await res.json()
      setArchivedData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  function toggleFamily(familyId: string) {
    setExpandedFamilies((prev) => {
      const next = new Set(prev)
      if (next.has(familyId)) {
        next.delete(familyId)
      } else {
        next.add(familyId)
      }
      return next
    })
  }

  function expandAll() {
    if (data) {
      setExpandedFamilies(new Set(data.families.map((f) => f.id)))
    }
  }

  function collapseAll() {
    setExpandedFamilies(new Set())
  }

  async function handleExportEmails() {
    try {
      const res = await fetch('/api/roster/export')
      if (!res.ok) {
        throw new Error('Failed to export emails')
      }

      // Get the blob and create download link
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `roster-emails-${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast.success('Emails exported successfully!')
    } catch (error) {
      toast.error('Failed to export emails')
    }
  }

  async function handleExportArchived() {
    try {
      const res = await fetch('/api/roster/archived/export')
      if (!res.ok) {
        throw new Error('Failed to export archived roster')
      }

      // Get the blob and create download link
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `archived-roster-${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast.success('Archived roster exported successfully!')
    } catch (error) {
      toast.error('Failed to export archived roster')
    }
  }

  async function handleResendInvite(membershipId: string, personName: string) {
    try {
      const res = await fetch('/api/roster/invite/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ membershipId }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'Unknown error' }))
        toast.error(data.error || 'Failed to resend invitation')
        return
      }

      const data = await res.json()

      if (data.emailSent === false) {
        toast.error(data.message || 'Invitation updated, but email failed to send.')
      } else {
        toast.success(`Invitation resent to ${personName}`)
      }

      // Copy URL to clipboard
      if (data.inviteUrl) {
        try {
          await navigator.clipboard.writeText(data.inviteUrl)
          toast.success('Invite link copied to clipboard!')
        } catch {
          // clipboard may be unavailable
        }
      }

      fetchRoster()
    } catch (error) {
      console.error('Error resending invite:', error)
      toast.error('An error occurred while resending invitation')
    }
  }

  async function handleDeleteMember(memberId: string) {
    try {
      const res = await fetch(`/api/roster/member/${memberId}`, {
        method: 'DELETE',
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'Unknown error' }))
        toast.error(data.error || 'Failed to delete member')
        return
      }

      toast.success('Member removed successfully')
      fetchRoster()
    } catch (error) {
      console.error('Error deleting member:', error)
      toast.error('An error occurred while deleting member')
    }
  }

  async function handleDeleteFamily(familyId: string) {
    try {
      const res = await fetch(`/api/roster/family/${familyId}`, {
        method: 'DELETE',
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'Unknown error' }))
        toast.error(data.error || 'Failed to delete family')
        return
      }

      await res.json() // Parse the success response
      toast.success('Family deleted successfully')
      fetchRoster()
    } catch (error) {
      console.error('Error deleting family:', error)
      toast.error('An error occurred while deleting family')
    }
  }

  function confirmDelete() {
    if (!deleteConfirm) return

    if (deleteConfirm.type === 'member') {
      handleDeleteMember(deleteConfirm.id)
    } else {
      handleDeleteFamily(deleteConfirm.id)
    }

    setDeleteConfirm(null)
  }

  async function handlePermanentDelete() {
    if (!permanentDeleteConfirm) return

    try {
      const res = await fetch(
        `/api/roster/archived/${permanentDeleteConfirm.membershipId}/permanent-delete`,
        { method: 'DELETE' }
      )

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Failed to permanently delete member')
      }

      toast.success('Member permanently deleted')
      setPermanentDeleteConfirm(null)
      fetchArchivedRoster() // Refresh archived list
    } catch (error) {
      console.error('Error permanently deleting member:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to permanently delete')
    }
  }

  // Get current data based on tab
  const currentData = activeTab === 'active' ? data : archivedData

  // Filter families by search query
  const filteredFamilies = currentData?.families.filter((family) => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      family.name.toLowerCase().includes(query) ||
      family.members.some(
        (m) => {
          const person = getPersonData(m)
          return (
            person.firstName?.toLowerCase().includes(query) ||
            person.lastName?.toLowerCase().includes(query) ||
            person.email?.toLowerCase().includes(query) ||
            person.phone?.includes(query)
          )
        }
      )
    )
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-scout-600 mx-auto"></div>
          <p className="mt-4 text-neutral-600">Loading roster...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <p className="text-red-800">Error: {error}</p>
        <Button onClick={fetchRoster} variant="secondary" className="mt-4">
          Try Again
        </Button>
      </div>
    )
  }

  if (!currentData || filteredFamilies?.length === 0) {
    return (
      <>
        {/* Tabs */}
        <div className="flex gap-2 border-b border-neutral-200 mb-6">
          <button
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'active'
                ? 'text-scout-600 border-b-2 border-scout-600'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Active Roster
          </button>
          <button
            onClick={() => setActiveTab('archived')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'archived'
                ? 'text-scout-600 border-b-2 border-scout-600'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <Archive className="h-4 w-4 inline mr-1" />
            Archived Users
          </button>
        </div>

        {/* Quick Actions (shown even when empty) */}
        {activeTab === 'active' && (
          <div className="flex flex-wrap gap-3 mb-6">
            <Button onClick={() => setShowScoutModal(true)} variant="scout">
              <UserPlus className="h-4 w-4 mr-2" />
              Add Scout
            </Button>
            <Button onClick={() => setShowParentModal(true)} variant="scout">
              <Mail className="h-4 w-4 mr-2" />
              Invite Parent
            </Button>
            <Button onClick={() => setShowFamilyModal(true)} variant="scout">
              <Home className="h-4 w-4 mr-2" />
              Create Family
            </Button>
          </div>
        )}

        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-8 text-center">
          <Users className="h-12 w-12 text-neutral-400 mx-auto" />
          <h3 className="mt-4 text-lg font-semibold text-neutral-900">No families found</h3>
          <p className="mt-2 text-neutral-600">
            {searchQuery
              ? 'Try adjusting your search'
              : activeTab === 'active'
              ? 'No families in the roster yet. Start by creating a family group above.'
              : 'No archived members'}
          </p>
        </div>

        {/* Modals */}
        {showScoutModal && data && (
          <CreateScoutModal
            families={data.families}
            onClose={() => setShowScoutModal(false)}
            onSuccess={() => {
              setShowScoutModal(false)
              fetchRoster()
            }}
          />
        )}
        {showParentModal && data && (
          <InviteParentModal
            families={data.families}
            onClose={() => setShowParentModal(false)}
            onSuccess={() => {
              setShowParentModal(false)
              fetchRoster()
            }}
          />
        )}
        {showFamilyModal && (
          <CreateFamilyModal
            onClose={() => setShowFamilyModal(false)}
            onSuccess={() => {
              setShowFamilyModal(false)
              fetchRoster()
            }}
          />
        )}
      </>
    )
  }

  const totalFamilies = currentData.families.length
  const totalMembers = currentData.families.reduce((sum, f) => sum + f.members.length, 0)

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-2 border-b border-neutral-200">
        <button
          onClick={() => {
            setActiveTab('active')
            setSearchQuery('')
          }}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'active'
              ? 'text-scout-600 border-b-2 border-scout-600'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          Active Roster
        </button>
        <button
          onClick={() => {
            setActiveTab('archived')
            setSearchQuery('')
          }}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'archived'
              ? 'text-scout-600 border-b-2 border-scout-600'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <Archive className="h-4 w-4 inline mr-1" />
          Archived Users
        </button>
      </div>

      {/* Quick Actions */}
      {activeTab === 'active' ? (
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setShowScoutModal(true)} variant="scout">
            <UserPlus className="h-4 w-4 mr-2" />
            Add Scout
          </Button>
          <Button onClick={() => setShowParentModal(true)} variant="scout">
            <Mail className="h-4 w-4 mr-2" />
            Invite Parent
          </Button>
          <Button onClick={() => setShowFamilyModal(true)} variant="scout">
            <Home className="h-4 w-4 mr-2" />
            Create Family
          </Button>
          <Button onClick={handleExportEmails} variant="secondary">
            <Download className="h-4 w-4 mr-2" />
            Export Emails
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button onClick={handleExportArchived} variant="secondary">
            <Download className="h-4 w-4 mr-2" />
            Export Archived Roster
          </Button>
        </div>
      )}

      {/* Search and Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative flex-1 sm:min-w-[300px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <Input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={expandAll}>
            Expand All
          </Button>
          <Button variant="ghost" size="sm" onClick={collapseAll}>
            Collapse All
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <p className="text-sm text-neutral-600">Total Families</p>
          <p className="text-2xl font-bold text-neutral-900">{totalFamilies}</p>
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <p className="text-sm text-neutral-600">Total Members</p>
          <p className="text-2xl font-bold text-neutral-900">{totalMembers}</p>
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white p-4 col-span-2 sm:col-span-1">
          <p className="text-sm text-neutral-600">Scouts</p>
          <p className="text-2xl font-bold text-neutral-900">
            {currentData.families.reduce(
              (sum, f) => sum + f.members.filter((m) => m.type === 'SCOUT').length,
              0
            )}
          </p>
        </div>
      </div>

      {/* Family List */}
      <div className="space-y-3">
        {filteredFamilies?.map((family) => {
          const isExpanded = expandedFamilies.has(family.id)
          const adults = family.members.filter((m) => m.type === 'ADULT')
          const scouts = family.members.filter((m) => m.type === 'SCOUT')

          return (
            <div key={family.id} className="rounded-xl border border-neutral-200 bg-white">
              {/* Family Header */}
              <div className="flex items-center justify-between p-4">
                <button
                  onClick={() => toggleFamily(family.id)}
                  className="flex-1 flex items-center gap-3 hover:bg-neutral-50 transition-colors -m-4 p-4 rounded-l-xl"
                >
                  <div className="flex items-center gap-3 flex-1">
                    {isExpanded ? (
                      <ChevronDown className="h-5 w-5 text-neutral-400" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-neutral-400" />
                    )}
                    <div className="text-left">
                      <h3 className="font-semibold text-neutral-900">{family.name}</h3>
                      <p className="text-sm text-neutral-600">
                        {family.members.length} member{family.members.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-sm text-neutral-600">
                    {adults.length} adult{adults.length !== 1 ? 's' : ''} • {scouts.length} scout
                    {scouts.length !== 1 ? 's' : ''}
                  </div>
                </button>
                {family.members.length === 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setDeleteConfirm({
                        type: 'family',
                        id: family.id,
                        name: family.name,
                      })
                    }
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>

              {/* Family Members */}
              {isExpanded && (
                <div className="border-t border-neutral-200 p-4 space-y-4">
                  {/* Adults */}
                  {adults.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-neutral-700 mb-3">Adults</h4>
                      <div className="space-y-3">
                        {adults.map((member) => {
                          const person = getPersonData(member)
                          return (
                            <MemberCard
                              key={member.id}
                              member={member}
                              isArchived={activeTab === 'archived'}
                              onEdit={() => setEditMember(member)}
                              onResendInvite={() => {
                                handleResendInvite(
                                  member.id,
                                  `${person.firstName} ${person.lastName}`
                                )
                              }}
                              onDelete={() => {
                                setDeleteConfirm({
                                  type: 'member',
                                  id: member.id,
                                  name: `${person.firstName} ${person.lastName}`,
                                })
                              }}
                              onReactivate={() => setReactivateMember(member)}
                              onPermanentDelete={() => {
                                setPermanentDeleteConfirm({
                                  membershipId: member.id,
                                  name: `${person.firstName} ${person.lastName}`,
                                  email: person.email || 'No email',
                                })
                              }}
                            />
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* Scouts */}
                  {scouts.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-neutral-700 mb-3">Scouts</h4>
                      <div className="space-y-3">
                        {scouts.map((member) => {
                          const person = getPersonData(member)
                          return (
                            <MemberCard
                              key={member.id}
                              member={member}
                              isArchived={activeTab === 'archived'}
                              onEdit={() => setEditMember(member)}
                              onResendInvite={() => {
                                handleResendInvite(
                                  member.id,
                                  `${person.firstName} ${person.lastName}`
                                )
                              }}
                              onDelete={() => {
                                setDeleteConfirm({
                                  type: 'member',
                                  id: member.id,
                                  name: `${person.firstName} ${person.lastName}`,
                                })
                              }}
                              onReactivate={() => setReactivateMember(member)}
                              onPermanentDelete={() => {
                                setPermanentDeleteConfirm({
                                  membershipId: member.id,
                                  name: `${person.firstName} ${person.lastName}`,
                                  email: person.email || 'No email',
                                })
                              }}
                            />
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Modals */}
      {showScoutModal && data && (
        <CreateScoutModal
          families={data.families}
          onClose={() => setShowScoutModal(false)}
          onSuccess={() => {
            setShowScoutModal(false)
            fetchRoster()
          }}
        />
      )}
      {showParentModal && data && (
        <InviteParentModal
          families={data.families}
          onClose={() => setShowParentModal(false)}
          onSuccess={() => {
            setShowParentModal(false)
            fetchRoster()
          }}
        />
      )}
      {showFamilyModal && (
        <CreateFamilyModal
          onClose={() => setShowFamilyModal(false)}
          onSuccess={() => {
            setShowFamilyModal(false)
            fetchRoster()
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-neutral-900 mb-4">Confirm Deletion</h2>
            <p className="text-neutral-600 mb-6">
              Are you sure you want to delete{' '}
              <span className="font-semibold">{deleteConfirm.name}</span>? This action cannot be
              undone.
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => setDeleteConfirm(null)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={confirmDelete}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
              >
                Delete
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Permanent Delete Confirmation Modal */}
      {permanentDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
              <h2 className="text-xl font-bold text-neutral-900">Permanent Deletion</h2>
            </div>

            <div className="mb-6 space-y-3">
              <p className="text-neutral-900 font-semibold">
                You are about to permanently delete{' '}
                <span className="text-red-600">{permanentDeleteConfirm.name}</span>.
              </p>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-800 font-semibold mb-2">
                  ⚠️ This is a permanent action that:
                </p>
                <ul className="text-sm text-red-700 space-y-1 list-disc list-inside">
                  <li>Removes all member data from the system</li>
                  <li>Deletes their user account permanently</li>
                  <li>Cannot be undone or recovered</li>
                  <li>Should only be used when absolutely necessary</li>
                </ul>
              </div>

              <p className="text-sm text-neutral-600">
                Member email: <span className="font-mono text-neutral-900">{permanentDeleteConfirm.email}</span>
              </p>

              <p className="text-sm text-neutral-700 font-semibold mt-4">
                Are you absolutely sure you want to proceed?
              </p>
            </div>

            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => setPermanentDeleteConfirm(null)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handlePermanentDelete}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
              >
                Yes, Permanently Delete
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Edit Member Modal */}
      {editMember && (
        <EditMemberModal
          member={editMember}
          families={data?.families || []}
          onClose={() => setEditMember(null)}
          onSuccess={() => {
            setEditMember(null)
            if (activeTab === 'active') {
              fetchRoster()
            } else {
              fetchArchivedRoster()
            }
          }}
        />
      )}

      {/* Reactivate Member Modal */}
      {reactivateMember && (
        <ReactivateMemberModal
          member={reactivateMember}
          families={data?.families || []}
          onClose={() => setReactivateMember(null)}
          onSuccess={() => {
            setReactivateMember(null)
            fetchArchivedRoster()
            toast.success('Member reactivated! Invite sent.')
          }}
        />
      )}
    </div>
  )
}

function MemberCard({
  member,
  isArchived,
  onEdit,
  onResendInvite,
  onDelete,
  onReactivate,
  onPermanentDelete,
}: {
  member: MemberData
  isArchived: boolean
  onEdit: () => void
  onResendInvite: () => void
  onDelete: () => void
  onReactivate: () => void
  onPermanentDelete: () => void
}) {
  const person = getPersonData(member)
  const { user, status, invitedEmail } = member

  return (
    <div className={`rounded-lg border p-3 ${isArchived ? 'border-neutral-300 bg-neutral-100' : 'border-neutral-100 bg-neutral-50'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h5 className="font-medium text-neutral-900">
              {person.firstName} {person.lastName}
            </h5>
            {status === 'PENDING' && !isArchived && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-700 border border-amber-200">
                Invite Pending
              </span>
            )}
            {isArchived && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-neutral-200 text-neutral-700 border border-neutral-300">
                Archived
              </span>
            )}
          </div>
          {user && user.roles && user.roles.length > 0 && !isArchived && (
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
          {status === 'PENDING' && invitedEmail && !isArchived && (
            <p className="text-xs text-neutral-500 mt-1">Invited: {invitedEmail}</p>
          )}
          {isArchived && 'archivedAt' in member && member.archivedAt && (
            <p className="text-xs text-neutral-500 mt-1">
              Archived: {new Date(member.archivedAt).toLocaleDateString()}
            </p>
          )}
        </div>
        <div className="flex gap-1 flex-shrink-0">
          {!isArchived && status === 'PENDING' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onResendInvite}
              className="text-scout-600 hover:text-scout-700 hover:bg-scout-50"
              title="Resend invitation"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}
          {isArchived ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={onReactivate}
                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                title="Reactivate member"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onPermanentDelete}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                title="Permanently delete member"
              >
                <XCircle className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={onEdit}
                className="text-neutral-600 hover:text-neutral-700 hover:bg-neutral-100"
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onDelete}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="mt-3 space-y-1">
        {person.email && (
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <Mail className="h-4 w-4 flex-shrink-0" />
            <a href={`mailto:${person.email}`} className="hover:text-scout-600">
              {person.email}
            </a>
          </div>
        )}
        {person.phone && (
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <Phone className="h-4 w-4 flex-shrink-0" />
            <a href={`tel:${person.phone}`} className="hover:text-scout-600">
              {person.phone}
            </a>
          </div>
        )}
      </div>
    </div>
  )
}

// Modal components imported from the admin-roster-management file
function CreateScoutModal({
  families,
  onClose,
  onSuccess,
}: {
  families: FamilyData[]
  onClose: () => void
  onSuccess: () => void
}) {
  const [loading, setLoading] = useState(false)
  const [inviteUrl, setInviteUrl] = useState('')
  const [formData, setFormData] = useState({
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    dateOfBirth: '',
    familyGroupId: '',
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const res = await fetch('/api/roster/scout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Failed to send invitation')
        return
      }

      toast.success('Invitation created successfully!')
      setInviteUrl(data.inviteUrl)
    } catch (error) {
      toast.error('An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold text-neutral-900 mb-4">Invite Scout to Family</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Email <span className="text-red-500">*</span>
            </label>
            <Input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="scout@example.com"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                First Name <span className="text-red-500">*</span>
              </label>
              <Input
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="Bobby"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Last Name <span className="text-red-500">*</span>
              </label>
              <Input
                required
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                placeholder="Scout"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Phone</label>
            <Input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="555-1234"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Date of Birth
            </label>
            <Input
              type="date"
              value={formData.dateOfBirth}
              onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Family Group <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={formData.familyGroupId}
              onChange={(e) => setFormData({ ...formData, familyGroupId: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-scout-500"
            >
              <option value="">-- Select Family --</option>
              {families.map((family) => (
                <option key={family.id} value={family.id}>
                  {family.name}
                </option>
              ))}
            </select>
          </div>

          {inviteUrl && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm font-medium text-green-900 mb-2">Invitation created!</p>
              <p className="text-sm text-green-700 mb-2">Share this link:</p>
              <div className="flex gap-2">
                <Input value={inviteUrl} readOnly className="bg-white" />
                <Button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(inviteUrl)
                    toast.success('Copied!')
                  }}
                  variant="secondary"
                >
                  Copy
                </Button>
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                if (inviteUrl) {
                  onSuccess()
                } else {
                  onClose()
                }
              }}
              className="flex-1"
            >
              {inviteUrl ? 'Done' : 'Cancel'}
            </Button>
            {!inviteUrl && (
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? 'Sending...' : 'Send Invitation'}
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  )
}

function InviteParentModal({
  families,
  onClose,
  onSuccess,
}: {
  families: FamilyData[]
  onClose: () => void
  onSuccess: () => void
}) {
  const [loading, setLoading] = useState(false)
  const [inviteUrl, setInviteUrl] = useState('')
  const [formData, setFormData] = useState({
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    familyGroupId: '',
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setInviteUrl('')

    try {
      const res = await fetch('/api/roster/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Failed to send invitation')
        return
      }

      toast.success('Invitation created successfully!')
      setInviteUrl(data.inviteUrl)
    } catch (error) {
      toast.error('An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold text-neutral-900 mb-4">Invite Parent to Family</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Email <span className="text-red-500">*</span>
            </label>
            <Input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="parent@example.com"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                First Name <span className="text-red-500">*</span>
              </label>
              <Input
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="Jane"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Last Name <span className="text-red-500">*</span>
              </label>
              <Input
                required
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                placeholder="Doe"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Phone</label>
            <Input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="555-4321"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Family Group <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={formData.familyGroupId}
              onChange={(e) => setFormData({ ...formData, familyGroupId: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-scout-500"
            >
              <option value="">-- Select Family --</option>
              {families.map((family) => (
                <option key={family.id} value={family.id}>
                  {family.name}
                </option>
              ))}
            </select>
          </div>

          {inviteUrl && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm font-medium text-green-900 mb-2">Invitation created!</p>
              <p className="text-sm text-green-700 mb-2">Share this link:</p>
              <div className="flex gap-2">
                <Input value={inviteUrl} readOnly className="bg-white" />
                <Button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(inviteUrl)
                    toast.success('Copied!')
                  }}
                  variant="secondary"
                >
                  Copy
                </Button>
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                if (inviteUrl) {
                  onSuccess()
                } else {
                  onClose()
                }
              }}
              className="flex-1"
            >
              {inviteUrl ? 'Done' : 'Cancel'}
            </Button>
            {!inviteUrl && (
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? 'Sending...' : 'Send Invitation'}
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  )
}

function CreateFamilyModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void
  onSuccess: () => void
}) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    primaryLastName: '',
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const res = await fetch('/api/roster/family', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Failed to create family')
        return
      }

      toast.success('Family group created successfully!')
      onSuccess()
    } catch (error) {
      toast.error('An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="max-w-md w-full p-6">
        <h2 className="text-xl font-bold text-neutral-900 mb-4">Create Family Group</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Family Name <span className="text-red-500">*</span>
            </label>
            <Input
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Smith Family"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Primary Last Name (for sorting)
            </label>
            <Input
              value={formData.primaryLastName}
              onChange={(e) => setFormData({ ...formData, primaryLastName: e.target.value })}
              placeholder="Smith"
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? 'Creating...' : 'Create Family'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

function EditMemberModal({
  member,
  families,
  onClose,
  onSuccess,
}: {
  member: MemberData
  families: FamilyData[]
  onClose: () => void
  onSuccess: () => void
}) {
  const person = getPersonData(member)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    firstName: person.firstName,
    lastName: person.lastName,
    email: person.email || '',
    phone: person.phone || '',
    dateOfBirth: person.dateOfBirth
      ? new Date(person.dateOfBirth).toISOString().split('T')[0]
      : '',
    familyGroupId: families.find((f) => f.members.some((m) => m.id === member.id))?.id || '',
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      // Update person details
      const personRes = await fetch(`/api/roster/person/${person.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email || null,
          phone: formData.phone || null,
          dateOfBirth: formData.dateOfBirth || null,
        }),
      })

      if (!personRes.ok) {
        const data = await personRes.json()
        toast.error(data.error || 'Failed to update person details')
        return
      }

      // Update family assignment if changed
      const currentFamily = families.find((f) => f.members.some((m) => m.id === member.id))
      if (formData.familyGroupId && formData.familyGroupId !== currentFamily?.id) {
        const memberRes = await fetch(`/api/roster/member/${member.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            familyGroupId: formData.familyGroupId,
          }),
        })

        if (!memberRes.ok) {
          const data = await memberRes.json()
          toast.error(data.error || 'Failed to update family assignment')
          return
        }
      }

      toast.success('Member updated successfully!')
      onSuccess()
    } catch (error) {
      console.error('Error updating member:', error)
      toast.error('An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold text-neutral-900 mb-4">
          Edit {member.type === 'SCOUT' ? 'Scout' : 'Adult'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                First Name <span className="text-red-500">*</span>
              </label>
              <Input
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Last Name <span className="text-red-500">*</span>
              </label>
              <Input
                required
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Email</label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="email@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Phone</label>
              <Input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="555-1234"
              />
            </div>
          </div>

          {member.type === 'SCOUT' && (
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Date of Birth
              </label>
              <Input
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Family Assignment
            </label>
            <select
              value={formData.familyGroupId}
              onChange={(e) => setFormData({ ...formData, familyGroupId: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-scout-500"
            >
              <option value="">-- Select Family --</option>
              {families.map((family) => (
                <option key={family.id} value={family.id}>
                  {family.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

function ReactivateMemberModal({
  member,
  families,
  onClose,
  onSuccess,
}: {
  member: MemberData
  families: FamilyData[]
  onClose: () => void
  onSuccess: () => void
}) {
  const person = getPersonData(member)
  const [loading, setLoading] = useState(false)
  const [inviteUrl, setInviteUrl] = useState('')
  const [formData, setFormData] = useState({
    firstName: person.firstName,
    lastName: person.lastName,
    email: person.email || '',
    phone: person.phone || '',
    dateOfBirth: person.dateOfBirth
      ? new Date(person.dateOfBirth).toISOString().split('T')[0]
      : '',
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const res = await fetch(`/api/roster/archived/${member.id}/reactivate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Failed to reactivate member')
        return
      }

      setInviteUrl(data.inviteUrl)
      toast.success('Member reactivated successfully!')
    } catch (error) {
      console.error('Error reactivating member:', error)
      toast.error('An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold text-neutral-900 mb-4">
          Reactivate {member.type === 'SCOUT' ? 'Scout' : 'Adult'}
        </h2>
        <p className="text-sm text-neutral-600 mb-4">
          Update information if needed, then reactivate. A new invitation will be sent to the email address.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                First Name <span className="text-red-500">*</span>
              </label>
              <Input
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Last Name <span className="text-red-500">*</span>
              </label>
              <Input
                required
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Email <span className="text-red-500">*</span>
            </label>
            <Input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="email@example.com"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Phone</label>
              <Input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="555-1234"
              />
            </div>
            {member.type === 'SCOUT' && (
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">
                  Date of Birth
                </label>
                <Input
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                />
              </div>
            )}
          </div>

          {inviteUrl && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm font-medium text-green-900 mb-2">Member reactivated!</p>
              <p className="text-sm text-green-700 mb-2">Share this invitation link:</p>
              <div className="flex gap-2">
                <Input value={inviteUrl} readOnly className="bg-white" />
                <Button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(inviteUrl)
                    toast.success('Copied!')
                  }}
                  variant="secondary"
                >
                  Copy
                </Button>
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                if (inviteUrl) {
                  onSuccess()
                } else {
                  onClose()
                }
              }}
              className="flex-1"
            >
              {inviteUrl ? 'Done' : 'Cancel'}
            </Button>
            {!inviteUrl && (
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? 'Reactivating...' : 'Reactivate & Send Invite'}
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  )
}
