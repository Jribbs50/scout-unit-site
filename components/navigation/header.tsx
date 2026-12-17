'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { cn } from '@/lib/utils'
import { Menu, X, ChevronRight, LogOut, LayoutDashboard, ChevronDown } from 'lucide-react'
import { Button } from '../ui/button'
import type { SiteChrome } from '@/lib/site-defaults'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '../ui/dropdown-menu'

const publicLinks = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/calendar', label: 'Calendar' },
  { href: '/news', label: 'News' },
  { href: '/eagle-scouts', label: 'Eagle Scouts' },
  { href: '/meeting-info', label: 'Meetings' },
  { href: '/join', label: 'Join Us' },
]

export function Header({ displayName, unitNumber, showEagle }: SiteChrome) {
  const pathname = usePathname()
  const links = publicLinks.filter((link) => showEagle || link.href !== '/eagle-scouts')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const { data: session, status } = useSession()
  const isLoading = status === 'loading'
  const dropdownRef = useRef<HTMLDivElement>(null)

  const handleSignOut = () => {
    signOut({ callbackUrl: '/' })
  }

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
    }

    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [dropdownOpen])

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-neutral-100">
      <div className="container-wide">
        <nav className="flex items-center justify-between h-16 md:h-18">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 font-semibold text-lg">
            <Image
              src="/images/bsa-fleur-de-lis.png"
              alt="BSA"
              width={32}
              height={32}
              className="flex-shrink-0"
            />
            <div
              className={cn(
                'w-8 h-8 rounded-full bg-scout-600 flex items-center justify-center text-white font-bold',
                unitNumber.length > 2 ? 'text-[10px]' : 'text-sm'
              )}
            >
              {unitNumber}
            </div>
            <span className="hidden sm:inline">{displayName}</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'nav-link text-sm',
                  pathname === link.href && 'nav-link-active'
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Desktop CTA */}
          <div className="hidden lg:flex items-center gap-3">
            {!isLoading && (
              <>
                {session?.user ? (
                  <div ref={dropdownRef}>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                      onClick={() => setDropdownOpen(!dropdownOpen)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-neutral-50 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-scout-100 text-scout-600 flex items-center justify-center font-medium text-sm">
                        {session.user.name?.charAt(0).toUpperCase() || 'U'}
                      </div>
                      <span className="text-sm font-medium text-neutral-700">
                        {session.user.name}
                      </span>
                      <ChevronDown className="h-4 w-4 text-neutral-500" />
                    </DropdownMenuTrigger>
                    {dropdownOpen && (
                      <DropdownMenuContent>
                        <div className="px-3 py-2">
                          <p className="text-sm font-medium text-neutral-900">{session.user.name}</p>
                          <p className="text-xs text-neutral-500">{session.user.email}</p>
                        </div>
                        <DropdownMenuSeparator />
                        <Link href="/app" onClick={() => setDropdownOpen(false)}>
                          <DropdownMenuItem>
                            <LayoutDashboard className="mr-2 h-4 w-4" />
                            <span>Dashboard</span>
                          </DropdownMenuItem>
                        </Link>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleSignOut}>
                          <LogOut className="mr-2 h-4 w-4" />
                          <span>Sign Out</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    )}
                    </DropdownMenu>
                  </div>
                ) : (
                  <>
                    <Link href="/login">
                      <Button variant="ghost" size="sm">
                        Sign In
                      </Button>
                    </Link>
                    <Link href="/join">
                      <Button variant="scout" size="sm">
                        Join {displayName}
                      </Button>
                    </Link>
                  </>
                )}
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 -mr-2 text-neutral-600 hover:text-neutral-900 tap-highlight-none"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </nav>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden absolute top-full left-0 right-0 bg-white border-b border-neutral-100 shadow-lg">
          <div className="container-wide py-4 space-y-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'flex items-center justify-between py-3 px-4 rounded-xl text-base font-medium',
                  'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50',
                  pathname === link.href && 'text-scout-600 bg-scout-50'
                )}
              >
                {link.label}
                <ChevronRight className="h-4 w-4 text-neutral-400" />
              </Link>
            ))}
            {!isLoading && (
              <div className="pt-4 mt-4 border-t border-neutral-100 flex flex-col gap-2">
                {session?.user ? (
                  <>
                    <div className="px-4 py-3 bg-neutral-50 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-scout-100 text-scout-600 flex items-center justify-center font-medium">
                          {session.user.name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-neutral-900">{session.user.name}</p>
                          <p className="text-xs text-neutral-500">{session.user.email}</p>
                        </div>
                      </div>
                    </div>
                    <Link href="/app" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="secondary" className="w-full justify-start">
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        Dashboard
                      </Button>
                    </Link>
                    <Button
                      variant="secondary"
                      className="w-full justify-start"
                      onClick={() => {
                        setMobileMenuOpen(false)
                        handleSignOut()
                      }}
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign Out
                    </Button>
                  </>
                ) : (
                  <>
                    <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="secondary" className="w-full">
                        Sign In
                      </Button>
                    </Link>
                    <Link href="/join" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="scout" className="w-full">
                        Join {displayName}
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
