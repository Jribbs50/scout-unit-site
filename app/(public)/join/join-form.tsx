'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export function JoinForm({ unitName }: { unitName: string }) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [messageError, setMessageError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const formData = new FormData(e.currentTarget)
    const message = formData.get('message') as string

    if (message.trim().length < 10) {
      setMessageError('Message must be at least 10 characters')
      return
    }
    setMessageError('')
    setIsSubmitting(true)

    const data = {
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      phone: (formData.get('phone') as string) || undefined,
      scoutName: (formData.get('scoutName') as string) || undefined,
      scoutAge: (formData.get('scoutAge') as string) || undefined,
      message,
    }

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Failed to submit message')
      }

      setIsSubmitted(true)
      toast.success("Thanks! We'll be in touch soon.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to submit message')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isSubmitted) {
    return (
      <div className="text-center py-12 px-6 bg-scout-50 rounded-3xl">
        <CheckCircle className="w-16 h-16 text-scout-600 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-neutral-900 mb-2">Message Sent!</h3>
        <p className="text-neutral-600">
          Thanks for your interest in {unitName}. We'll reach out to you soon.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Input
          label="Your Name"
          name="name"
          required
          placeholder="John Smith"
        />
        <Input
          label="Email"
          type="email"
          name="email"
          required
          placeholder="john@example.com"
        />
      </div>

      <Input
        label="Phone (optional)"
        type="tel"
        name="phone"
        placeholder="(555) 123-4567"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Input
          label="Scout's Name"
          name="scoutName"
          placeholder="Scout's name"
        />
        <Input
          label="Scout's Age"
          name="scoutAge"
          placeholder="e.g., 12"
        />
      </div>

      <Textarea
        label="Message"
        name="message"
        required
        placeholder={`Tell us about your interest in joining ${unitName}...`}
        rows={4}
        error={messageError}
        onChange={() => { if (messageError) setMessageError('') }}
      />

      <Button
        type="submit"
        variant="scout"
        size="lg"
        loading={isSubmitting}
        className="w-full sm:w-auto"
      >
        Send Message
      </Button>
    </form>
  )
}
