'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Select } from '@/components/ui/select'
import { CheckCircle, DollarSign, ExternalLink, AlertCircle } from 'lucide-react'
import { formatDateTime, generateVenmoLink } from '@/lib/utils'
import toast from 'react-hot-toast'
import type { PaymentMark } from '@prisma/client'

type PaymentMethod = 'cash' | 'check' | 'scout_account' | 'venmo'

const paymentMethodLabels: Record<PaymentMethod, string> = {
  cash: 'Cash',
  check: 'Check',
  scout_account: 'Scout Account',
  venmo: 'Venmo',
}

interface PaymentSectionProps {
  eventId: string
  costAmount: number
  currentPayment?: PaymentMark | null
  scoutUserId?: string | null
  /** True once the event has started; the payment method can no longer be chosen or changed. */
  locked?: boolean
  unitName: string
}

export function PaymentSection({
  eventId,
  costAmount,
  currentPayment,
  scoutUserId,
  locked = false,
  unitName,
}: PaymentSectionProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | ''>('')
  const [isChanging, setIsChanging] = useState(false)

  const defaultVenmoUsername = process.env.NEXT_PUBLIC_VENMO_USERNAME || ''
  const paymentLink = generateVenmoLink(defaultVenmoUsername, costAmount, `${unitName} Event`)
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(paymentLink)}`

  async function handleMethodSelect(method: PaymentMethod) {
    setSelectedMethod(method)

    startTransition(async () => {
      try {
        const res = await fetch(`/api/events/${eventId}/mark-paid`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: costAmount,
            paymentMethod: method,
            scoutUserId: scoutUserId || undefined,
          }),
        })

        if (!res.ok) throw new Error('Failed to record payment method')

        toast.success('Payment method recorded')
        setIsChanging(false)
        setSelectedMethod('')
        router.refresh()
      } catch {
        toast.error('Failed to record payment method')
        setSelectedMethod('')
      }
    })
  }

  // Payment completed state
  if (currentPayment && !isChanging) {
    const methodLabel = paymentMethodLabels[currentPayment.paymentMethod as PaymentMethod] || currentPayment.paymentMethod

    return (
      <div className="space-y-4">
        {/* Cost Display */}
        <div className="flex items-center gap-3 p-4 bg-neutral-50 rounded-xl">
          <DollarSign className="w-8 h-8 text-scout-600" />
          <div>
            <p className="text-2xl font-bold text-neutral-900">${costAmount}</p>
            <p className="text-sm text-neutral-500">Amount due</p>
          </div>
        </div>

        {/* Completed Status */}
        <div className="p-4 bg-green-50 rounded-xl space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <span className="font-medium text-green-800">Payment Method Selected</span>
          </div>
          <div className="text-sm text-green-700 space-y-1">
            <p>Method: <span className="font-medium">{methodLabel}</span></p>
            <p>Recorded on {formatDateTime(currentPayment.markedAt)}</p>
          </div>
        </div>

        {/* Payment instructions based on method */}
        {(currentPayment.paymentMethod === 'cash' || currentPayment.paymentMethod === 'check') && (
          <div className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-800">
              Please submit payment to the Troop treasurer by the event date.
            </p>
          </div>
        )}

        {currentPayment.paymentMethod === 'scout_account' && (
          <div className="flex gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-blue-800">
              Payment will be taken from your Scout Account. If there are any issues, the Troop treasurer will contact you.
            </p>
          </div>
        )}

        {currentPayment.paymentMethod === 'venmo' && !defaultVenmoUsername && (
          <div className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-800">
              Venmo is not set up yet. Ask a leader how to pay.
            </p>
          </div>
        )}

        {currentPayment.paymentMethod === 'venmo' && defaultVenmoUsername && (
          <div className="space-y-4">
            <div className="flex gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl">
              <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-blue-800">
                Please use the QR code or link below to submit payment to the {unitName} Venmo account.
              </p>
            </div>

            {/* QR Code */}
            <div className="flex justify-center p-4 bg-white rounded-xl border border-neutral-200">
              <img
                src={qrCodeUrl}
                alt="Venmo QR Code"
                className="w-40 h-40"
              />
            </div>

            {/* Venmo Link Button */}
            <a
              href={paymentLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-[#008CFF] text-white font-medium rounded-xl hover:bg-[#0070CC] transition-colors"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-5 h-5"
              >
                <path d="M19.5 3c.9 1.5 1.3 3.1 1.3 5.1 0 5.9-5 13.5-9.1 18.9H4.9L2 3.2l7.1-.7 1.4 11.5c1.3-2.1 2.9-5.4 2.9-7.7 0-1.9-.3-3.2-.9-4.3L19.5 3z" />
              </svg>
              Pay with Venmo
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )}

        {!locked && (
          <button
            type="button"
            onClick={() => setIsChanging(true)}
            className="w-full text-sm font-medium text-scout-600 hover:text-scout-700"
          >
            Change payment method
          </button>
        )}

        <p className="text-xs text-neutral-400 text-center">
          Leaders will verify payment records
        </p>
      </div>
    )
  }

  // Event started before a method was chosen
  if (locked) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-4 bg-neutral-50 rounded-xl">
          <DollarSign className="w-8 h-8 text-scout-600" />
          <div>
            <p className="text-2xl font-bold text-neutral-900">${costAmount}</p>
            <p className="text-sm text-neutral-500">Amount due</p>
          </div>
        </div>

        <div className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800">
            This event has started, so a payment method can no longer be selected here. Please contact the Troop treasurer.
          </p>
        </div>
      </div>
    )
  }

  // Payment needed state
  return (
    <div className="space-y-6">
      {/* Cost Display */}
      <div className="flex items-center gap-3 p-4 bg-neutral-50 rounded-xl">
        <DollarSign className="w-8 h-8 text-scout-600" />
        <div>
          <p className="text-2xl font-bold text-neutral-900">${costAmount}</p>
          <p className="text-sm text-neutral-500">Amount due</p>
        </div>
      </div>

      {/* Payment Method Selection */}
      <div className="space-y-4">
        <Select
          label="Payment Method"
          value={selectedMethod}
          onChange={(e) => {
            if (e.target.value) handleMethodSelect(e.target.value as PaymentMethod)
          }}
          disabled={isPending}
          options={[
            { value: '', label: 'Select payment method...' },
            { value: 'cash', label: 'Cash' },
            { value: 'check', label: 'Check' },
            { value: 'scout_account', label: 'Scout Account' },
            { value: 'venmo', label: 'Venmo' },
          ]}
        />

        {/* Contextual Warning Messages */}
        {selectedMethod === 'cash' && (
          <div className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-800">
              Please submit payment to the Troop treasurer by the event date.
            </p>
          </div>
        )}

        {selectedMethod === 'check' && (
          <div className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-800">
              Please submit payment to the Troop treasurer by the event date.
            </p>
          </div>
        )}

        {selectedMethod === 'scout_account' && (
          <div className="flex gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-blue-800">
              Payment will be taken from your Scout Account. If there are any issues, the Troop treasurer will contact you.
            </p>
          </div>
        )}

        {selectedMethod === 'venmo' && !defaultVenmoUsername && (
          <div className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-800">
              Venmo is not set up yet. Ask a leader how to pay, or choose another method.
            </p>
          </div>
        )}

        {selectedMethod === 'venmo' && defaultVenmoUsername && (
          <div className="space-y-4">
            <div className="flex gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl">
              <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-blue-800">
                Please use the QR code or link below to submit payment to the {unitName} Venmo account.
              </p>
            </div>

            {/* QR Code */}
            <div className="flex justify-center p-4 bg-white rounded-xl border border-neutral-200">
              <img
                src={qrCodeUrl}
                alt="Venmo QR Code"
                className="w-40 h-40"
              />
            </div>

            {/* Venmo Link Button */}
            <a
              href={paymentLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-[#008CFF] text-white font-medium rounded-xl hover:bg-[#0070CC] transition-colors"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-5 h-5"
              >
                <path d="M19.5 3c.9 1.5 1.3 3.1 1.3 5.1 0 5.9-5 13.5-9.1 18.9H4.9L2 3.2l7.1-.7 1.4 11.5c1.3-2.1 2.9-5.4 2.9-7.7 0-1.9-.3-3.2-.9-4.3L19.5 3z" />
              </svg>
              Pay with Venmo
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )}
      </div>

      {isPending && (
        <p className="text-sm text-neutral-500 text-center">Recording payment method...</p>
      )}

      {currentPayment && !isPending && (
        <button
          type="button"
          onClick={() => {
            setIsChanging(false)
            setSelectedMethod('')
          }}
          className="w-full text-sm font-medium text-neutral-500 hover:text-neutral-700"
        >
          Cancel — keep {paymentMethodLabels[currentPayment.paymentMethod as PaymentMethod] || currentPayment.paymentMethod}
        </button>
      )}

      <p className="text-xs text-neutral-400 text-center">
        Leaders will verify payment records
      </p>
    </div>
  )
}
