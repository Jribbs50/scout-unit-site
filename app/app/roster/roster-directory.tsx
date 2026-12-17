'use client'

import { useEffect, useState } from 'react'
import { ChevronDown, ChevronRight, Mail, Phone, Search, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Link from 'next/link'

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
}

export function RosterDirectory({ canEdit }: { canEdit: boolean }) {
  const [data, setData] = useState<RosterResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedFamilies, setExpandedFamilies] = useState<Set<string>>(new Set())

  useEffect(() => {
    fetchRoster()
  }, [])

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

  // Filter families by search query
  const filteredFamilies = data?.families.filter((family) => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      family.name.toLowerCase().includes(query) ||
      family.members.some(
        (m) =>
          m.person.firstName.toLowerCase().includes(query) ||
          m.person.lastName.toLowerCase().includes(query) ||
          m.person.email?.toLowerCase().includes(query) ||
          m.person.phone?.includes(query)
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

  if (!data || filteredFamilies?.length === 0) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-8 text-center">
        <Users className="h-12 w-12 text-neutral-400 mx-auto" />
        <h3 className="mt-4 text-lg font-semibold text-neutral-900">No families found</h3>
        <p className="mt-2 text-neutral-600">
          {searchQuery ? 'Try adjusting your search' : 'No families in the roster yet'}
        </p>
      </div>
    )
  }

  const totalFamilies = data.families.length
  const totalMembers = data.families.reduce((sum, f) => sum + f.members.length, 0)

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-4">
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
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={expandAll}>
            Expand All
          </Button>
          <Button variant="ghost" size="sm" onClick={collapseAll}>
            Collapse All
          </Button>
          {canEdit && (
            <Link href="/app/admin/roster">
              <Button variant="scout" size="sm">
                Manage Roster
              </Button>
            </Link>
          )}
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
            {data.families.reduce(
              (sum, f) => sum + f.members.filter((m) => m.type === 'SCOUT').length,
              0
            )}
          </p>
        </div>
      </div>

      {/* Family List */}
      <div className="space-y-3">
        {(filteredFamilies ?? []).map((family) => {
          const isExpanded = expandedFamilies.has(family.id)
          const adults = family.members.filter((m) => m.type === 'ADULT')
          const scouts = family.members.filter((m) => m.type === 'SCOUT')

          return (
            <div key={family.id} className="rounded-xl border border-neutral-200 bg-white">
              {/* Family Header */}
              <button
                onClick={() => toggleFamily(family.id)}
                className="w-full flex items-center justify-between p-4 hover:bg-neutral-50 transition-colors"
              >
                <div className="flex items-center gap-3">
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

              {/* Family Members */}
              {isExpanded && (
                <div className="border-t border-neutral-200 p-4 space-y-4">
                  {/* Adults */}
                  {adults.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-neutral-700 mb-3">Adults</h4>
                      <div className="space-y-3">
                        {adults.map((member) => (
                          <MemberCard key={member.id} member={member} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Scouts */}
                  {scouts.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-neutral-700 mb-3">Scouts</h4>
                      <div className="space-y-3">
                        {scouts.map((member) => (
                          <MemberCard key={member.id} member={member} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function MemberCard({ member }: { member: MemberData }) {
  const { person, user } = member

  return (
    <div className="rounded-lg border border-neutral-100 bg-neutral-50 p-3">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h5 className="font-medium text-neutral-900">
            {person.firstName} {person.lastName}
          </h5>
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
