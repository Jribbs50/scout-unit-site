'use client'

import { useState } from 'react'
import { Check, MessageSquare } from 'lucide-react'
import toast from 'react-hot-toast'

/**
 * Resources tile that asks the troop's admin leaders for a Slack invitation.
 *
 * Slack invite links expire every 30 days and cannot be renewed through an API,
 * so members request an invite and an admin sends one by email from Slack.
 */
export function SlackInviteRequestTile() {
  const [loading, setLoading] = useState(false)
  const [requested, setRequested] = useState(false)

  async function handleClick() {
    try {
      setLoading(true)
      const res = await fetch('/api/slack-invite', { method: 'POST' })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        toast.error(
          typeof data.error === 'string' ? data.error : 'Could not send your request'
        )
        return
      }

      setRequested(true)
      toast.success(
        typeof data.message === 'string'
          ? data.message
          : 'Request sent — a leader will email you a Slack invitation.'
      )
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const Icon = requested ? Check : MessageSquare

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading || requested}
      className="flex flex-col items-center p-4 bg-neutral-50 hover:bg-neutral-100 rounded-xl transition-colors text-center group disabled:cursor-default disabled:hover:bg-neutral-50"
    >
      <Icon
        className={`w-8 h-8 mb-2 ${requested ? 'text-green-600' : 'text-scout-600'}`}
      />
      <p
        className={`font-medium text-neutral-900 ${requested ? '' : 'group-hover:text-scout-600'}`}
      >
        Slack Channel
      </p>
      <p className="text-sm text-neutral-500 mt-1">
        {requested
          ? 'Request sent — watch your email'
          : loading
            ? 'Sending request…'
            : 'Request an invite to our workspace'}
      </p>
    </button>
  )
}
