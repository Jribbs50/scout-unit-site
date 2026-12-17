'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Copy, ExternalLink } from 'lucide-react'
import toast from 'react-hot-toast'

export function CalendarSubscriptionCard() {
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function initToken() {
      try {
        // Try to get existing token
        let res = await fetch('/api/calendar/token')
        let data = await res.json()

        // If no token exists, generate one
        if (!data.token) {
          res = await fetch('/api/calendar/token', { method: 'POST' })
          data = await res.json()
        }

        setToken(data.token)
      } catch (error) {
        console.error('Failed to initialize token:', error)
      } finally {
        setLoading(false)
      }
    }

    initToken()
  }, [])

  async function copyToClipboard() {
    if (!token) return

    const url = `${window.location.origin}/api/calendar/feed.ics?token=${token}`
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Calendar link copied!')
    } catch (error) {
      toast.error('Failed to copy')
    }
  }

  if (loading) {
    return null
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-neutral-700">Subscribe to Calendar</span>
        <Button
          onClick={copyToClipboard}
          variant="outline"
          size="sm"
        >
          <Copy className="w-4 h-4" />
        </Button>
      </div>
      <a
        href="https://support.google.com/calendar/answer/37100"
        target="_blank"
        rel="noopener noreferrer"
        className="text-xs text-neutral-500 hover:text-scout-600 flex items-center gap-1"
      >
        Setup help
        <ExternalLink className="w-3 h-3" />
      </a>
    </div>
  )
}
