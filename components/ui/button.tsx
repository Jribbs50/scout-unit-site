'use client'

import { forwardRef } from 'react'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'scout' | 'scout-outline' | 'danger' | 'danger-outline'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => {
    const variants = {
      primary: 'bg-neutral-900 text-white hover:bg-neutral-800 shadow-btn hover:shadow-lg',
      secondary: 'bg-neutral-100 text-neutral-900 hover:bg-neutral-200',
      outline: 'border-2 border-neutral-900 text-neutral-900 hover:bg-neutral-900 hover:text-white',
      ghost: 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100',
      scout: 'bg-scout-600 text-white hover:bg-scout-700 shadow-btn hover:shadow-lg',
      'scout-outline': 'border border-scout-300 text-scout-600 hover:bg-scout-50 hover:border-scout-400',
      danger: 'bg-red-600 text-white hover:bg-red-700 shadow-btn hover:shadow-lg',
      'danger-outline': 'border border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400',
    }

    const sizes = {
      sm: 'px-4 py-2 text-sm',
      md: 'px-6 py-3 text-base',
      lg: 'px-8 py-4 text-lg',
    }

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-200',
          'rounded-full disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {children}
      </button>
    )
  }
)
Button.displayName = 'Button'

export { Button }
