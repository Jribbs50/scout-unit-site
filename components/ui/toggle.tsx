'use client'

import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

export interface ToggleProps {
  checked?: boolean
  onChange?: (checked: boolean) => void
  label?: string
  description?: string
  disabled?: boolean
  className?: string
  id?: string
  name?: string
}

const Toggle = forwardRef<HTMLButtonElement, ToggleProps>(
  ({ checked = false, onChange, label, description, disabled, className, id, name }, ref) => {
    return (
      <div className={cn('flex items-center justify-between gap-4', className)}>
        {(label || description) && (
          <div>
            {label && <span className="font-medium text-neutral-900 block">{label}</span>}
            {description && (
              <span className="text-sm text-neutral-500 block mt-0.5">{description}</span>
            )}
          </div>
        )}
        <button
          ref={ref}
          type="button"
          role="switch"
          id={id || name}
          aria-checked={checked}
          disabled={disabled}
          onClick={() => onChange?.(!checked)}
          className={cn(
            'relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full',
            'transition-colors duration-200 ease-in-out',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-scout-500 focus-visible:ring-offset-2',
            checked ? 'bg-scout-600' : 'bg-neutral-200',
            disabled && 'cursor-not-allowed opacity-50'
          )}
        >
          <span
            className={cn(
              'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm',
              'ring-0 transition-transform duration-200 ease-in-out',
              checked ? 'translate-x-6' : 'translate-x-1'
            )}
          />
        </button>
      </div>
    )
  }
)
Toggle.displayName = 'Toggle'

export { Toggle }
