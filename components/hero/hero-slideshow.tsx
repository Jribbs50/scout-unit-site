'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { cn } from '@/lib/utils'

interface HeroImage {
  id: string
  imageUrl: string
  altText: string | null
}

interface HeroSlideshowProps {
  images: HeroImage[]
  fallbackAlt?: string
  children: React.ReactNode
}

export function HeroSlideshow({ images, fallbackAlt = 'Unit photo', children }: HeroSlideshowProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const transitionTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const hasMultipleImages = images.length > 1

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current)
      }
    }
  }, [])

  const startTransition = useCallback((newIndex: number) => {
    if (isTransitioning) return
    setIsTransitioning(true)
    setCurrentIndex(newIndex)

    if (transitionTimeoutRef.current) {
      clearTimeout(transitionTimeoutRef.current)
    }
    transitionTimeoutRef.current = setTimeout(() => setIsTransitioning(false), 500)
  }, [isTransitioning])

  const goToNext = useCallback(() => {
    if (!hasMultipleImages) return
    startTransition((currentIndex + 1) % images.length)
  }, [images.length, hasMultipleImages, currentIndex, startTransition])

  // Auto-advance slideshow
  useEffect(() => {
    if (!hasMultipleImages) return
    const interval = setInterval(goToNext, 6000)
    return () => clearInterval(interval)
  }, [goToNext, hasMultipleImages])

  // Fallback if no images
  if (images.length === 0) {
    return (
      <section className="relative bg-scout-700 text-white">
        <div className="container-wide section-lg">
          {children}
        </div>
      </section>
    )
  }

  return (
    <section className="relative min-h-[500px] md:min-h-[600px]">
      {/* Background images */}
      {images.map((image, index) => (
        <div
          key={image.id}
          className={cn(
            'absolute inset-0 transition-opacity duration-500',
            index === currentIndex ? 'opacity-100' : 'opacity-0'
          )}
        >
          <img
            src={image.imageUrl}
            alt={image.altText || fallbackAlt}
            className="w-full h-full object-cover"
          />
          {/* Gradient overlay - fade to white at bottom */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 from-0% via-black/20 via-40% via-transparent via-70% to-white" />
        </div>
      ))}

      {/* Content overlay */}
      <div className="relative z-10 container-wide section-lg">
        {children}
      </div>


      {/* Dots indicator */}
      {hasMultipleImages && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {images.map((_, index) => (
            <button
              key={index}
              onClick={() => startTransition(index)}
              className={cn(
                'w-2.5 h-2.5 rounded-full transition-colors',
                index === currentIndex
                  ? 'bg-white'
                  : 'bg-white/50 hover:bg-white/75'
              )}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  )
}
