/**
 * Eagle Icon - Simplified representation of the Eagle Scout award
 */

interface EagleIconProps {
  className?: string
}

export function EagleIcon({ className = 'w-6 h-6' }: EagleIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Eagle head */}
      <path d="M12 3 L13 4 L13 5 L12 6 L11 5 L11 4 Z" fill="currentColor" />

      {/* Eagle body/shield */}
      <path d="M12 6 L10 8 L10 14 L12 16 L14 14 L14 8 Z" fill="currentColor" opacity="0.3" />

      {/* Left wing */}
      <path d="M10 8 Q6 9 3 11 Q5 10 7 9.5 Q8 9 10 9" fill="currentColor" opacity="0.5" />
      <path d="M10 10 Q7 11 4 13 Q6 12 8 11.5" fill="currentColor" opacity="0.5" />
      <path d="M10 12 Q8 13 5 15 Q7 14 9 13.5" fill="currentColor" opacity="0.5" />

      {/* Right wing */}
      <path d="M14 8 Q18 9 21 11 Q19 10 17 9.5 Q16 9 14 9" fill="currentColor" opacity="0.5" />
      <path d="M14 10 Q17 11 20 13 Q18 12 16 11.5" fill="currentColor" opacity="0.5" />
      <path d="M14 12 Q16 13 19 15 Q17 14 15 13.5" fill="currentColor" opacity="0.5" />

      {/* Tail feathers */}
      <path d="M10 14 L9 17 L10 16 M12 14 L12 18 M14 14 L15 17 L14 16" />

      {/* Talons/base */}
      <path d="M10 16 L9 19 M12 16 L12 20 M14 16 L15 19" />
    </svg>
  )
}
