'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { UserPlus, UserMinus, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import toast from 'react-hot-toast'

type Role = 'PARENT' | 'SCOUT' | 'LEADER' | 'SCOUT_LEADER' | 'ADMIN_LEADER'

type UserWithRoles = {
  id: string
  email: string
  displayName: string
  isActive: boolean
  person: {
    id: string
    firstName: string
    lastName: string
    phone: string | null
  } | null
  roles: {
    id: string
    role: Role
    grantedAt: string
    grantedBy: string | null
  }[]
}

const ROLE_COLORS: Record<Role, string> = {
  PARENT: 'bg-blue-100 text-blue-700',
  SCOUT: 'bg-green-100 text-green-700',
  LEADER: 'bg-purple-100 text-purple-700',
  SCOUT_LEADER: 'bg-amber-100 text-amber-700',
  ADMIN_LEADER: 'bg-red-100 text-red-700',
}

export function RoleManagement() {
  const [users, setUsers] = useState<UserWithRoles[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedUser, setSelectedUser] = useState<UserWithRoles | null>(null)
  const [showGrantModal, setShowGrantModal] = useState(false)
  const [showRevokeModal, setShowRevokeModal] = useState(false)
  const [selectedRole, setSelectedRole] = useState<Role | null>(null)

  useEffect(() => {
    fetchUsers()
  }, [])

  async function fetchUsers() {
    try {
      const res = await fetch('/api/roles')
      if (!res.ok) throw new Error('Failed to fetch users')
      const data = await res.json()
      setUsers(data.users)
    } catch (error) {
      toast.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  async function grantRole(userId: string, role: Role) {
    try {
      const res = await fetch('/api/roles/grant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Failed to grant role')
        return
      }

      toast.success(data.message)
      fetchUsers()
      setShowGrantModal(false)
      setSelectedUser(null)
      setSelectedRole(null)
    } catch (error) {
      toast.error('An error occurred')
    }
  }

  async function revokeRole(userId: string, role: Role) {
    try {
      const res = await fetch('/api/roles/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Failed to revoke role')
        return
      }

      toast.success(data.message)
      fetchUsers()
      setShowRevokeModal(false)
      setSelectedUser(null)
      setSelectedRole(null)
    } catch (error) {
      toast.error('An error occurred')
    }
  }

  const filteredUsers = users.filter(
    (user) =>
      user.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-scout-600 mx-auto"></div>
          <p className="mt-4 text-neutral-600">Loading users...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
        <Input
          type="text"
          placeholder="Search by name or email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Users List */}
      <div className="space-y-3">
        {filteredUsers.map((user) => (
          <Card key={user.id} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-semibold text-neutral-900">{user.displayName}</h3>
                <p className="text-sm text-neutral-600">{user.email}</p>

                <div className="flex flex-wrap gap-2 mt-3">
                  {user.roles.map((role) => (
                    <Badge key={role.id} className={ROLE_COLORS[role.role]}>
                      {role.role.replace('_', ' ')}
                    </Badge>
                  ))}
                  {user.roles.length === 0 && (
                    <span className="text-sm text-neutral-500">No roles assigned</span>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSelectedUser(user)
                    setShowGrantModal(true)
                  }}
                >
                  <UserPlus className="h-4 w-4" />
                </Button>
                {user.roles.length > 0 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setSelectedUser(user)
                      setShowRevokeModal(true)
                    }}
                  >
                    <UserMinus className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Grant Role Modal */}
      {showGrantModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-neutral-900 mb-4">Grant Role</h2>
            <p className="text-neutral-600 mb-4">
              Grant a role to <strong>{selectedUser.displayName}</strong>
            </p>

            <div className="space-y-2 mb-6">
              {(['PARENT', 'SCOUT', 'LEADER', 'SCOUT_LEADER', 'ADMIN_LEADER'] as Role[]).map((role) => {
                const hasRole = selectedUser.roles.some((r) => r.role === role)
                const isScout = selectedUser.roles.some((r) => r.role === 'SCOUT')
                const isParent = selectedUser.roles.some((r) => r.role === 'PARENT')

                // Validation: Scouts cannot be LEADER or ADMIN_LEADER
                const scoutRestricted = isScout && (role === 'LEADER' || role === 'ADMIN_LEADER')
                // Validation: Parents cannot be SCOUT_LEADER
                const parentRestricted = isParent && role === 'SCOUT_LEADER'

                const isDisabled = hasRole || scoutRestricted || parentRestricted
                const disabledReason = hasRole
                  ? 'Already has this role'
                  : scoutRestricted
                    ? 'Scouts cannot be Leaders or Admin Leaders'
                    : parentRestricted
                      ? 'Parents cannot be Scout Leaders'
                      : ''

                return (
                  <button
                    key={role}
                    disabled={isDisabled}
                    onClick={() => setSelectedRole(role)}
                    className={`w-full p-3 rounded-lg border-2 text-left transition-all ${
                      selectedRole === role
                        ? 'border-scout-600 bg-scout-50'
                        : isDisabled
                          ? 'border-neutral-200 bg-neutral-100 opacity-50 cursor-not-allowed'
                          : 'border-neutral-200 hover:border-scout-600'
                    }`}
                  >
                    <div className="font-medium">{role.replace('_', ' ')}</div>
                    {disabledReason && (
                      <div className="text-sm text-neutral-500">{disabledReason}</div>
                    )}
                  </button>
                )
              })}
            </div>

            <div className="flex gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  setShowGrantModal(false)
                  setSelectedUser(null)
                  setSelectedRole(null)
                }}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                disabled={!selectedRole}
                onClick={() => selectedRole && grantRole(selectedUser.id, selectedRole)}
              >
                Grant Role
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Revoke Role Modal */}
      {showRevokeModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-neutral-900 mb-4">Revoke Role</h2>
            <p className="text-neutral-600 mb-4">
              Revoke a role from <strong>{selectedUser.displayName}</strong>
            </p>

            <div className="space-y-2 mb-6">
              {selectedUser.roles.map((userRole) => (
                <button
                  key={userRole.id}
                  onClick={() => setSelectedRole(userRole.role)}
                  className={`w-full p-3 rounded-lg border-2 text-left transition-all ${
                    selectedRole === userRole.role
                      ? 'border-red-600 bg-red-50'
                      : 'border-neutral-200 hover:border-red-600'
                  }`}
                >
                  <div className="font-medium">{userRole.role.replace('_', ' ')}</div>
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  setShowRevokeModal(false)
                  setSelectedUser(null)
                  setSelectedRole(null)
                }}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                disabled={!selectedRole}
                onClick={() => selectedRole && revokeRole(selectedUser.id, selectedRole)}
              >
                Revoke Role
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
