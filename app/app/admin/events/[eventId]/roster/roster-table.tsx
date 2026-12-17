'use client'

import { useState, useMemo } from 'react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle, Clock, Car, DollarSign } from 'lucide-react'

export interface RosterRow {
  id: string
  userName: string
  userRole: 'scout' | 'parent' | 'leader'
  parentName: string | null
  rsvpStatus: 'going' | 'not_going' | 'no_response'
  parentConfirmed: boolean | null
  canDrive: boolean
  paymentStatus: 'paid' | 'due' | 'na'
  paymentMethod: string | null
  emergencyContacts: EmergencyContactPair | null
}

export interface EmergencyContactPair {
  contact1: { name: string; phone: string; relationship: string }
  contact2: { name: string; phone: string; relationship: string }
}

interface RosterTableProps {
  rows: RosterRow[]
  hasCost: boolean
  /** Campouts collect emergency contacts; other events do not show the columns. */
  showEmergencyContacts: boolean
}

const roleLabels: Record<string, string> = {
  scout: 'Scout',
  parent: 'Parent',
  leader: 'Leader',
}

const paymentMethodLabels: Record<string, string> = {
  cash: 'Cash',
  check: 'Check',
  scout_account: 'Scout Account',
  venmo: 'Venmo',
}

type RoleTab = 'scouts' | 'parents'
type RsvpTab = 'all' | 'going' | 'not_going' | 'no_response'
type PillFilter = 'can_drive' | 'payment_due'

export function RosterTable({ rows, hasCost, showEmergencyContacts }: RosterTableProps) {
  const [roleTab, setRoleTab] = useState<RoleTab>('scouts')
  const [activeTab, setActiveTab] = useState<RsvpTab>('all')
  const [activePills, setActivePills] = useState<Set<PillFilter>>(new Set())

  const scoutRows = useMemo(() => rows.filter((r) => r.userRole === 'scout'), [rows])
  const parentRows = useMemo(() => rows.filter((r) => r.userRole !== 'scout'), [rows])

  const roleScopedRows = roleTab === 'scouts' ? scoutRows : parentRows

  const togglePill = (pill: PillFilter) => {
    setActivePills((prev) => {
      const next = new Set(prev)
      if (next.has(pill)) {
        next.delete(pill)
      } else {
        next.add(pill)
      }
      return next
    })
  }

  const filteredRows = useMemo(() => {
    let result = roleScopedRows

    if (activeTab !== 'all') {
      result = result.filter((r) => r.rsvpStatus === activeTab)
    }

    if (activePills.has('can_drive')) {
      result = result.filter((r) => r.canDrive)
    }
    if (activePills.has('payment_due')) {
      result = result.filter((r) => r.paymentStatus === 'due')
    }

    return result
  }, [roleScopedRows, activeTab, activePills])

  const isFiltered = activeTab !== 'all' || activePills.size > 0

  const roleTabs: { key: RoleTab; label: string; count: number }[] = [
    { key: 'scouts', label: 'Scouts', count: scoutRows.length },
    { key: 'parents', label: 'Parents', count: parentRows.length },
  ]

  const tabs: { key: RsvpTab; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'going', label: 'Going' },
    { key: 'not_going', label: 'Not Going' },
    { key: 'no_response', label: 'No Response' },
  ]

  const pills: { key: PillFilter; label: string }[] = [
    { key: 'can_drive', label: 'Can Drive' },
    ...(hasCost ? [{ key: 'payment_due' as PillFilter, label: 'Payment Due' }] : []),
  ]

  return (
    <Card>
      <CardHeader className="space-y-4">
        <CardTitle>{roleTab === 'scouts' ? 'Scout Roster' : 'Parent Roster'}</CardTitle>

        {/* Role tabs */}
        <div className="flex flex-wrap gap-2">
          {roleTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setRoleTab(tab.key)
                setActiveTab('all')
                setActivePills(new Set())
              }}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                roleTab === tab.key
                  ? 'bg-scout-600 text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              {tab.label}
              <span
                className={`ml-2 inline-flex min-w-[1.25rem] justify-center rounded-full px-1.5 text-xs ${
                  roleTab === tab.key ? 'bg-white/20' : 'bg-neutral-200 text-neutral-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* RSVP filter bar */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab.key
                    ? 'bg-scout-600 text-white'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {pills.map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => togglePill(pill.key)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                  activePills.has(pill.key)
                    ? 'bg-scout-50 border-scout-300 text-scout-700'
                    : 'bg-white border-neutral-200 text-neutral-500 hover:border-neutral-300'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {isFiltered && (
          <p className="text-sm text-neutral-500">
            Showing {filteredRows.length} of {roleScopedRows.length}
          </p>
        )}

        {filteredRows.length === 0 ? (
          <p className="text-neutral-500 text-center py-8">No members match the current filters</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-200">
                  <th className="text-left py-3 px-4 font-medium text-neutral-600">Name</th>
                  <th className="text-left py-3 px-4 font-medium text-neutral-600">Role</th>
                  <th className="text-center py-3 px-4 font-medium text-neutral-600">RSVP</th>
                  <th className="text-center py-3 px-4 font-medium text-neutral-600">Confirmed</th>
                  <th className="text-center py-3 px-4 font-medium text-neutral-600">Drive</th>
                  {hasCost && (
                    <>
                      <th className="text-center py-3 px-4 font-medium text-neutral-600">Payment</th>
                      <th className="text-center py-3 px-4 font-medium text-neutral-600">Payment Type</th>
                    </>
                  )}
                  {showEmergencyContacts && (
                    <>
                      <th className="text-left py-3 px-4 font-medium text-neutral-600 whitespace-nowrap">
                        Emergency Contact 1
                      </th>
                      <th className="text-left py-3 px-4 font-medium text-neutral-600 whitespace-nowrap">
                        Emergency Contact 2
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => (
                  <tr key={row.id} className="border-b border-neutral-100 last:border-0">
                    <td className="py-3 px-4">
                      <div className="font-medium text-neutral-900">{row.userName}</div>
                      {row.parentName && (
                        <div className="text-xs text-neutral-400">{row.parentName}</div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-neutral-600">
                      {roleLabels[row.userRole] || row.userRole}
                    </td>

                    <td className="py-3 px-4 text-center">
                      {row.rsvpStatus === 'going' && (
                        <Badge variant="success">Going</Badge>
                      )}
                      {row.rsvpStatus === 'not_going' && (
                        <Badge variant="danger">Not Going</Badge>
                      )}
                      {row.rsvpStatus === 'no_response' && (
                        <Badge variant="default">No Response</Badge>
                      )}
                    </td>

                    <td className="py-3 px-4 text-center">
                      {row.parentConfirmed === true && (
                        <CheckCircle className="w-4 h-4 text-green-600 inline-block" />
                      )}
                      {row.parentConfirmed === false && (
                        <Clock className="w-4 h-4 text-amber-500 inline-block" />
                      )}
                      {row.parentConfirmed === null && (
                        <span className="text-neutral-300">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-center">
                      {row.canDrive ? (
                        <Badge variant="info">
                          <Car className="w-3 h-3 mr-1" />
                          Drive
                        </Badge>
                      ) : (
                        <span className="text-neutral-300">—</span>
                      )}
                    </td>

                    {hasCost && (
                      <>
                        <td className="py-3 px-4 text-center">
                          {row.paymentStatus === 'paid' ? (
                            <Badge variant="success">
                              <DollarSign className="w-3 h-3 mr-1" />
                              Paid
                            </Badge>
                          ) : row.paymentStatus === 'due' ? (
                            <Badge variant="warning">
                              <Clock className="w-3 h-3 mr-1" />
                              Due
                            </Badge>
                          ) : (
                            <span className="text-neutral-300">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center text-neutral-600">
                          {row.paymentMethod
                            ? paymentMethodLabels[row.paymentMethod] || row.paymentMethod
                            : '—'}
                        </td>
                      </>
                    )}

                    {showEmergencyContacts && (
                      <>
                        <EmergencyContactCell
                          contact={row.emergencyContacts?.contact1}
                          rsvpStatus={row.rsvpStatus}
                        />
                        <EmergencyContactCell
                          contact={row.emergencyContacts?.contact2}
                          rsvpStatus={row.rsvpStatus}
                        />
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/**
 * One emergency contact in the roster table. Only an attendee who is going is
 * expected to have contacts on file, so anyone else shows a dash rather than a
 * "Missing" flag the leader cannot act on.
 */
function EmergencyContactCell({
  contact,
  rsvpStatus,
}: {
  contact?: { name: string; phone: string; relationship: string }
  rsvpStatus: RosterRow['rsvpStatus']
}) {
  if (contact) {
    return (
      <td className="py-3 px-4 text-neutral-600 whitespace-nowrap">
        <div className="font-medium text-neutral-900">{contact.name}</div>
        <div className="text-xs text-neutral-500">
          {contact.phone} &middot; {contact.relationship}
        </div>
      </td>
    )
  }

  return (
    <td className="py-3 px-4">
      {rsvpStatus === 'going' ? (
        <Badge variant="warning">Missing</Badge>
      ) : (
        <span className="text-neutral-300">&mdash;</span>
      )}
    </td>
  )
}
