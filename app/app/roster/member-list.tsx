'use client'

import { useEffect, useState } from 'react'
import { Mail, Phone, Search, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type MemberEntry = {
  id: string
  firstName: string
  lastName: string
  email: string | null
  phone: string | null
}

type MemberListResponse = {
  viewType: 'adults' | 'scouts'
  members: MemberEntry[]
}

interface MemberListProps {
  title: string
  description: string
}

export function MemberList({ title, description }: MemberListProps) {
  const [data, setData] = useState<MemberListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchMembers()
  }, [])

  async function fetchMembers() {
    try {
      setLoading(true)
      const res = await fetch('/api/roster')
      if (!res.ok) throw new Error('Failed to fetch directory')
      const json = await res.json()
      setData(json)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const filteredMembers = data?.members.filter((m) => {
    if (!searchQuery) return true
    const q = searchQuery.toLowerCase()
    return (
      m.firstName.toLowerCase().includes(q) ||
      m.lastName.toLowerCase().includes(q) ||
      m.email?.toLowerCase().includes(q) ||
      m.phone?.includes(q)
    )
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-scout-600 mx-auto"></div>
          <p className="mt-4 text-neutral-600">Loading directory...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <p className="text-red-800">Error: {error}</p>
        <Button onClick={fetchMembers} variant="secondary" className="mt-4">
          Try Again
        </Button>
      </div>
    )
  }

  if (!data || filteredMembers?.length === 0) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-8 text-center">
        <Users className="h-12 w-12 text-neutral-400 mx-auto" />
        <h3 className="mt-4 text-lg font-semibold text-neutral-900">No members found</h3>
        <p className="mt-2 text-neutral-600">
          {searchQuery ? 'Try adjusting your search' : 'No members in the directory yet'}
        </p>
      </div>
    )
  }

  const label = data.viewType === 'adults' ? 'parent' : 'scout'

  return (
    <div className="space-y-6">
      {/* Search */}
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
      </div>

      {/* Stats */}
      <div className="rounded-lg border border-neutral-200 bg-white p-4 inline-block">
        <p className="text-sm text-neutral-600">
          {data.members.length} {label}{data.members.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Member Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(filteredMembers ?? []).map((member) => (
          <div key={member.id} className="rounded-xl border border-neutral-200 bg-white p-4">
            <h3 className="font-semibold text-neutral-900">
              {member.firstName} {member.lastName}
            </h3>
            <div className="mt-3 space-y-1">
              {member.email && (
                <div className="flex items-center gap-2 text-sm text-neutral-600">
                  <Mail className="h-4 w-4 flex-shrink-0" />
                  <a href={`mailto:${member.email}`} className="hover:text-scout-600 truncate">
                    {member.email}
                  </a>
                </div>
              )}
              {member.phone && (
                <div className="flex items-center gap-2 text-sm text-neutral-600">
                  <Phone className="h-4 w-4 flex-shrink-0" />
                  <a href={`tel:${member.phone}`} className="hover:text-scout-600">
                    {member.phone}
                  </a>
                </div>
              )}
              {!member.email && !member.phone && (
                <p className="text-sm text-neutral-400">No contact info listed</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
