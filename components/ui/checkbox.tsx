'use client'

import { forwardRef } from 'react'
import { cn } from '@/lib/utils'
import { Check } from 'lucide-react'

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string
  description?: string
}

const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, description, id, ...props }, ref) => {
    const checkboxId = id || props.name

    return (
      <label
        htmlFor={checkboxId}
        className={cn(
          'flex items-start gap-3 cursor-pointer group',
          props.disabled && 'cursor-not-allowed opacity-50',
          className
        )}
      >
        <div className="relative flex items-center justify-center">
          <input
            type="checkbox"
            id={checkboxId}
            className="peer sr-only"
            ref={ref}
            {...props}
          />
          <div
            className={cn(
              'h-6 w-6 rounded-lg border-2 border-neutral-300 bg-white',
              'transition-all duration-200',
              'peer-checked:border-scout-600 peer-checked:bg-scout-600',
              'peer-focus-visible:ring-2 peer-focus-visible:ring-scout-500 peer-focus-visible:ring-offset-2',
              'group-hover:border-neutral-400 peer-checked:group-hover:border-scout-700'
            )}
          />
          <Check
            className={cn(
              'absolute h-4 w-4 text-white',
              'opacity-0 peer-checked:opacity-100',
              'transition-opacity duration-200'
            )}
            strokeWidth={3}
          />
        </div>
        {(label || description) && (
          <div className="pt-0.5">
            {label && (
              <span className="font-medium text-neutral-900 block">{label}</span>
            )}
            {description && (
              <span className="text-sm text-neutral-500 block mt-0.5">{description}</span>
            )}
          </div>
        )}
      </label>
    )
  }
)
Checkbox.displayName = 'Checkbox'

export { Checkbox }
