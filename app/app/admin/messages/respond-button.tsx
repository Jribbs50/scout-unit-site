'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, X, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import toast from 'react-hot-toast'

interface RespondButtonProps {
  messageId: string
  currentlyResponded: boolean
  recipientEmail: string
  recipientName: string
  unitName: string
}

export function RespondButton({ messageId, currentlyResponded, recipientEmail, recipientName, unitName }: RespondButtonProps) {
  const router = useRouter()
  const [isUpdating, setIsUpdating] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [emailForm, setEmailForm] = useState({
    subject: '',
    message: '',
  })

  function handleOpenModal() {
    setEmailForm({
      subject: `${unitName} Inquiry Response`,
      message: `Hi ${recipientName},\n\nThank you for reaching out to ${unitName}!\n\n`,
    })
    setShowModal(true)
  }

  function handleCloseModal() {
    setShowModal(false)
    setEmailForm({ subject: '', message: '' })
  }

  async function handleSendResponse() {
    if (!emailForm.subject.trim() || !emailForm.message.trim()) {
      toast.error('Please fill in both subject and message')
      return
    }

    setIsUpdating(true)
    try {
      const res = await fetch(`/api/admin/messages/${messageId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: emailForm.subject,
          message: emailForm.message,
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Failed to send response')
      }

      toast.success('Response sent successfully!')
      handleCloseModal()
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to send response')
    } finally {
      setIsUpdating(false)
    }
  }

  async function handleMarkRespondedOnly() {
    if (!confirm('Mark as responded without sending an email?')) return

    setIsUpdating(true)
    try {
      const res = await fetch(`/api/admin/messages/${messageId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ responded: true }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.message || 'Failed to update message')
      }

      toast.success('Marked as responded')
      handleCloseModal()
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update message')
    } finally {
      setIsUpdating(false)
    }
  }

  async function handleToggle() {
    if (!confirm('Are you sure you want to mark as unresponded?')) return

    setIsUpdating(true)
    try {
      const res = await fetch(`/api/admin/messages/${messageId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ responded: false }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.message || 'Failed to update message')
      }

      toast.success('Marked as unresponded')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update message')
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <>
      <Button
        variant={currentlyResponded ? 'secondary' : 'scout'}
        size="sm"
        onClick={currentlyResponded ? handleToggle : handleOpenModal}
        disabled={isUpdating}
      >
        {currentlyResponded ? (
          <>
            <Check className="w-4 h-4 mr-1" />
            Responded
          </>
        ) : (
          <>
            <Send className="w-4 h-4 mr-1" />
            Respond
          </>
        )}
      </Button>

      {/* Email Compose Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-neutral-900">Send Email Response</h3>
              <button
                onClick={handleCloseModal}
                className="text-neutral-400 hover:text-neutral-600"
                disabled={isUpdating}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">
                  To:
                </label>
                <Input
                  type="email"
                  value={recipientEmail}
                  disabled
                  className="bg-neutral-50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">
                  Subject: <span className="text-red-500">*</span>
                </label>
                <Input
                  type="text"
                  value={emailForm.subject}
                  onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
                  placeholder="Email subject"
                  disabled={isUpdating}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">
                  Message: <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={emailForm.message}
                  onChange={(e) => setEmailForm({ ...emailForm, message: e.target.value })}
                  placeholder="Your response message..."
                  rows={10}
                  disabled={isUpdating}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-scout-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <Button
                onClick={handleCloseModal}
                variant="secondary"
                className="flex-1"
                disabled={isUpdating}
              >
                Cancel
              </Button>
              <Button
                onClick={handleMarkRespondedOnly}
                variant="outline"
                className="flex-1"
                disabled={isUpdating}
              >
                <Check className="w-4 h-4 mr-1" />
                Mark Responded (No Email)
              </Button>
              <Button
                onClick={handleSendResponse}
                className="flex-1"
                disabled={isUpdating}
              >
                <Send className="w-4 h-4 mr-1" />
                {isUpdating ? 'Sending...' : 'Send Response'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
