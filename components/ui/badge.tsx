import { cn } from '@/lib/utils'

type BadgeVariant =
  | 'default'
  | 'scout'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  // Event category variants
  | 'troop_meeting'
  | 'patrol_meeting'
  | 'campout'
  | 'committee_meeting'
  | 'plc'
  | 'court_of_honor'
  | 'service_project'
  | 'special_event'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-neutral-100 text-neutral-700',
  scout: 'bg-scout-100 text-scout-700',
  success: 'bg-green-100 text-green-700',
  warning: 'bg-amber-100 text-amber-700',
  danger: 'bg-red-100 text-red-700',
  info: 'bg-blue-100 text-blue-700',
  // Event category variants
  troop_meeting: 'bg-blue-100 text-blue-700',
  patrol_meeting: 'bg-cyan-100 text-cyan-700',
  campout: 'bg-green-100 text-green-700',
  committee_meeting: 'bg-purple-100 text-purple-700',
  plc: 'bg-orange-100 text-orange-700',
  court_of_honor: 'bg-yellow-100 text-yellow-700',
  service_project: 'bg-rose-100 text-rose-700',
  special_event: 'bg-pink-100 text-pink-700',
}

export function Badge({ className, variant = 'default', children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium',
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}
