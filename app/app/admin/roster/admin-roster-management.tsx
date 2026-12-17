'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Users, UserPlus, Home, Mail, Plus } from 'lucide-react'
import toast from 'react-hot-toast'

type Tab = 'scouts' | 'families' | 'invites'

export function AdminRosterManagement() {
  const [activeTab, setActiveTab] = useState<Tab>('scouts')

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="border-b border-neutral-200">
        <nav className="flex gap-4">
          <button
            onClick={() => setActiveTab('scouts')}
            className={`px-4 py-3 font-medium border-b-2 transition-colors ${
              activeTab === 'scouts'
                ? 'border-scout-600 text-scout-700'
                : 'border-transparent text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Invite Scouts
            </div>
          </button>
          <button
            onClick={() => setActiveTab('families')}
            className={`px-4 py-3 font-medium border-b-2 transition-colors ${
              activeTab === 'families'
                ? 'border-scout-600 text-scout-700'
                : 'border-transparent text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <Home className="h-4 w-4" />
              Manage Families
            </div>
          </button>
          <button
            onClick={() => setActiveTab('invites')}
            className={`px-4 py-3 font-medium border-b-2 transition-colors ${
              activeTab === 'invites'
                ? 'border-scout-600 text-scout-700'
                : 'border-transparent text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Invite Adults
            </div>
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'scouts' && <CreateScoutTab />}
      {activeTab === 'families' && <ManageFamiliesTab />}
      {activeTab === 'invites' && <InviteAdultsTab />}
    </div>
  )
}

function CreateScoutTab() {
  const [loading, setLoading] = useState(false)
  const [families, setFamilies] = useState<any[]>([])
  const [inviteUrl, setInviteUrl] = useState('')
  const [formData, setFormData] = useState({
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    familyGroupId: '',
  })

  // Fetch families for dropdown
  useState(() => {
    fetch('/api/roster')
      .then((res) => res.json())
      .then((data) => setFamilies(data.families || []))
      .catch(console.error)
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setInviteUrl('')

    try {
      const res = await fetch('/api/roster/scout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await res.json()

      if (!res.ok) {
        if (res.status === 409) {
          // Duplicate detected
          toast.error(
            `Duplicate found: ${data.message}\n\nDuplicates:\n${data.duplicates.map((d: any) => `${d.firstName} ${d.lastName}`).join('\n')}`
          )
        } else {
          toast.error(data.error || 'Failed to create scout')
        }
        return
      }

      toast.success('Invitation created successfully!')
      setInviteUrl(data.inviteUrl)
      setFormData({
        email: '',
        firstName: '',
        lastName: '',
        phone: '',
        familyGroupId: '',
      })
    } catch (error) {
      toast.error('An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-xl font-semibold text-neutral-900 mb-4">Invite Scout to Family</h2>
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
            placeholder="member@example.com"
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
              placeholder="First name"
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
              placeholder="Last name"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1">Phone</label>
          <Input
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="Optional"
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

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Sending Invitation...' : 'Send Invitation'}
        </Button>

        {inviteUrl && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm font-medium text-green-900 mb-2">Invitation created!</p>
            <p className="text-sm text-green-700 mb-2">Share this link with the invitee:</p>
            <div className="flex gap-2">
              <Input value={inviteUrl} readOnly className="bg-white" />
              <Button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(inviteUrl)
                  toast.success('Copied to clipboard!')
                }}
                variant="secondary"
              >
                Copy
              </Button>
            </div>
          </div>
        )}
      </form>
    </Card>
  )
}

function ManageFamiliesTab() {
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
      setFormData({ name: '', primaryLastName: '' })
    } catch (error) {
      toast.error('An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-xl font-semibold text-neutral-900 mb-4">Create Family Group</h2>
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

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Creating...' : 'Create Family Group'}
        </Button>
      </form>
    </Card>
  )
}

function InviteAdultsTab() {
  const [loading, setLoading] = useState(false)
  const [families, setFamilies] = useState<any[]>([])
  const [inviteUrl, setInviteUrl] = useState('')
  const [formData, setFormData] = useState({
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    familyGroupId: '',
  })

  // Fetch families for dropdown
  useState(() => {
    fetch('/api/roster')
      .then((res) => res.json())
      .then((data) => setFamilies(data.families || []))
      .catch(console.error)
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
      setFormData({
        email: '',
        firstName: '',
        lastName: '',
        phone: '',
        familyGroupId: '',
      })
    } catch (error) {
      toast.error('An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-xl font-semibold text-neutral-900 mb-4">Invite Adult to Family</h2>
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

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Sending...' : 'Send Invitation'}
        </Button>

        {inviteUrl && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm font-medium text-green-900 mb-2">Invitation created!</p>
            <p className="text-sm text-green-700 mb-2">Share this link with the invitee:</p>
            <div className="flex gap-2">
              <Input value={inviteUrl} readOnly className="bg-white" />
              <Button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(inviteUrl)
                  toast.success('Copied to clipboard!')
                }}
                variant="secondary"
              >
                Copy
              </Button>
            </div>
          </div>
        )}
      </form>
    </Card>
  )
}
