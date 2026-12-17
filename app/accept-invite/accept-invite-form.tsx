'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import Link from 'next/link'
import toast from 'react-hot-toast'

type InviteData = {
  valid: boolean
  firstName: string
  lastName: string
  email: string
  familyName: string
}

export function AcceptInviteForm({ displayName }: { displayName: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [inviteData, setInviteData] = useState<InviteData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  useEffect(() => {
    if (!token) {
      setError('No invitation token provided')
      setLoading(false)
      return
    }

    verifyInvitation()
    // The token is the only input; verifyInvitation closes over it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  async function verifyInvitation() {
    try {
      setLoading(true)
      const res = await fetch(`/api/invite/verify?token=${token}`)
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Invalid invitation')
        return
      }

      setInviteData(data)
    } catch {
      setError('Failed to verify invitation')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (password !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    if (password.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }

    setSubmitting(true)

    try {
      const res = await fetch('/api/invite/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Failed to accept invitation')
        return
      }

      toast.success('Account created! Redirecting to sign in...')
      setTimeout(() => {
        router.push('/login')
      }, 2000)
    } catch {
      toast.error('An error occurred')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-scout-600 mx-auto"></div>
            <p className="mt-4 text-neutral-600">Verifying invitation...</p>
          </div>
        </Card>
      </div>
    )
  }

  if (error || !inviteData) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-neutral-900 mb-4">Invalid Invitation</h1>
            <p className="text-neutral-600 mb-6">{error || 'This invitation is not valid.'}</p>
            <Link href="/">
              <Button variant="scout">Return Home</Button>
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-neutral-900">Welcome to {displayName}!</h1>
          <p className="mt-2 text-neutral-600">
            You've been invited to join the {inviteData.familyName}
          </p>
        </div>

        <div className="bg-scout-50 border border-scout-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-neutral-600">Creating account for:</p>
          <p className="font-semibold text-neutral-900">
            {inviteData.firstName} {inviteData.lastName}
          </p>
          <p className="text-sm text-neutral-600">{inviteData.email}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Create Password <span className="text-red-500">*</span>
            </label>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              minLength={8}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">
              Confirm Password <span className="text-red-500">*</span>
            </label>
            <Input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              minLength={8}
            />
          </div>

          <Button type="submit" disabled={submitting} className="w-full" variant="scout">
            {submitting ? 'Creating Account...' : 'Create Account'}
          </Button>

          <p className="text-xs text-neutral-500 text-center">
            By creating an account, you agree to join {displayName} as a member of the{' '}
            {inviteData.familyName}.
          </p>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-neutral-600">
            Already have an account?{' '}
            <Link href="/login" className="text-scout-600 hover:text-scout-700 font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </Card>
    </div>
  )
}
