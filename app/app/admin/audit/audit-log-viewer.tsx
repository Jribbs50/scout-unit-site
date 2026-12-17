'use client'

import { useEffect, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight, Filter } from 'lucide-react'
import toast from 'react-hot-toast'

type AuditLog = {
  id: string
  userId: string
  action: string
  targetType: string
  targetId: string
  metadata: any
  createdAt: string
  user: {
    id: string
    email: string
    displayName: string
  }
}

const ACTION_COLORS: Record<string, string> = {
  USER_CREATED: 'bg-green-100 text-green-700',
  USER_DEACTIVATED: 'bg-red-100 text-red-700',
  PERSON_CREATED: 'bg-blue-100 text-blue-700',
  FAMILY_CREATED: 'bg-purple-100 text-purple-700',
  ROLE_GRANTED: 'bg-green-100 text-green-700',
  ROLE_REVOKED: 'bg-red-100 text-red-700',
  INVITATION_SENT: 'bg-yellow-100 text-yellow-700',
  MEMBERSHIP_CREATED: 'bg-blue-100 text-blue-700',
}

export function AuditLogViewer() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [selectedAction, setSelectedAction] = useState<string>('')
  const limit = 50

  useEffect(() => {
    fetchLogs()
  }, [page, selectedAction])

  async function fetchLogs() {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: (page * limit).toString(),
      })
      if (selectedAction) {
        params.append('action', selectedAction)
      }

      const res = await fetch(`/api/audit?${params}`)
      if (!res.ok) throw new Error('Failed to fetch audit logs')

      const data = await res.json()
      setLogs(data.logs)
      setTotal(data.total)
    } catch (error) {
      toast.error('Failed to load audit logs')
    } finally {
      setLoading(false)
    }
  }

  function formatAction(action: string): string {
    return action.replace(/_/g, ' ')
  }

  function formatDate(dateString: string): string {
    const date = new Date(dateString)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  function getActionDescription(log: AuditLog): string {
    const metadata = log.metadata || {}

    switch (log.action) {
      case 'USER_CREATED':
        return `Created user account`
      case 'USER_DEACTIVATED':
        return `Deactivated user: ${metadata.displayName || metadata.email}`
      case 'PERSON_CREATED':
        return `Created person: ${metadata.firstName} ${metadata.lastName}`
      case 'FAMILY_CREATED':
        return `Created family: ${metadata.name}`
      case 'FAMILY_UPDATED':
        return `Updated family group`
      case 'ROLE_GRANTED':
        return `Granted ${metadata.role} role to ${metadata.userDisplayName}`
      case 'ROLE_REVOKED':
        return `Revoked ${metadata.role} role from ${metadata.userDisplayName}`
      case 'INVITATION_SENT':
        return `Sent invitation to ${metadata.email} for ${metadata.familyName}`
      case 'MEMBERSHIP_CREATED':
        return `Added ${metadata.personName} to ${metadata.familyName}`
      case 'MEMBERSHIP_UNLINKED':
        return `Removed ${metadata.personName} from ${metadata.familyName}`
      default:
        return log.action
    }
  }

  const totalPages = Math.ceil(total / limit)

  if (loading && logs.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-scout-600 mx-auto"></div>
          <p className="mt-4 text-neutral-600">Loading audit logs...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-neutral-600">Total Actions</p>
            <p className="text-2xl font-bold text-neutral-900">{total}</p>
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-neutral-500" />
            <select
              value={selectedAction}
              onChange={(e) => {
                setSelectedAction(e.target.value)
                setPage(0)
              }}
              className="px-3 py-2 border border-neutral-300 rounded-lg text-sm"
            >
              <option value="">All Actions</option>
              <option value="USER_CREATED">User Created</option>
              <option value="USER_DEACTIVATED">User Deactivated</option>
              <option value="PERSON_CREATED">Person Created</option>
              <option value="FAMILY_CREATED">Family Created</option>
              <option value="ROLE_GRANTED">Role Granted</option>
              <option value="ROLE_REVOKED">Role Revoked</option>
              <option value="INVITATION_SENT">Invitation Sent</option>
              <option value="MEMBERSHIP_CREATED">Membership Created</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Logs List */}
      <div className="space-y-3">
        {logs.map((log) => (
          <Card key={log.id} className="p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <Badge className={ACTION_COLORS[log.action] || 'bg-neutral-100 text-neutral-700'}>
                    {formatAction(log.action)}
                  </Badge>
                  <span className="text-sm text-neutral-500">{formatDate(log.createdAt)}</span>
                </div>

                <p className="text-neutral-900 font-medium mb-1">{getActionDescription(log)}</p>

                <div className="flex items-center gap-4 text-sm text-neutral-600">
                  <span>By: {log.user.displayName}</span>
                  <span className="text-neutral-400">•</span>
                  <span>
                    Target: {log.targetType} ({log.targetId.slice(0, 8)}...)
                  </span>
                </div>

                {log.metadata && Object.keys(log.metadata).length > 0 && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-sm text-neutral-500 hover:text-neutral-700">
                      View details
                    </summary>
                    <pre className="mt-2 p-3 bg-neutral-50 rounded text-xs overflow-x-auto">
                      {JSON.stringify(log.metadata, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-neutral-600">
            Showing {page * limit + 1} - {Math.min((page + 1) * limit, total)} of {total}
          </p>

          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages - 1}
              onClick={() => setPage(page + 1)}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {logs.length === 0 && !loading && (
        <Card className="p-8 text-center">
          <p className="text-neutral-600">No audit logs found</p>
        </Card>
      )}
    </div>
  )
}
