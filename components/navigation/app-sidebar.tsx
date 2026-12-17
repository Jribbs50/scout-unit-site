'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { cn } from '@/lib/utils'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Home,
  Calendar,
  FileText,
  FolderOpen,
  Settings,
  LogOut,
  Menu,
  X,
  Shield,
  MessageSquare,
  Users,
  UserCog,
  ScrollText,
} from 'lucide-react'
import type { Role } from '@prisma/client'

interface User {
  id: string
  name: string
  email: string
  role: string // old role (deprecated)
  roles?: Role[] // new roles array
  image?: string | null
}

interface AppSidebarProps {
  user: User
  displayName: string
  unitNumber: string
  unitLabel: string
}

const memberLinks = [
  { href: '/app', label: 'Dashboard', icon: Home },
  { href: '/app/events', label: 'Events', icon: Calendar },
  { href: '/app/documents', label: 'Documents', icon: FileText },
  { href: '/app/resources', label: 'Resources', icon: FolderOpen },
  { href: '/app/my-family', label: 'My Family', icon: Users },
  { href: '/app/roster', label: 'Roster', icon: Users },
]

const contentAdminLinks = [
  { href: '/app/admin', label: 'Admin Home', icon: Shield },
  { href: '/app/admin/events', label: 'Manage Events', icon: Calendar },
  { href: '/app/admin/news', label: 'Manage News', icon: FileText },
  { href: '/app/admin/documents', label: 'Manage Docs', icon: FolderOpen },
  { href: '/app/admin/messages', label: 'Messages', icon: MessageSquare },
]

const restrictedAdminLinks = [
  { href: '/app/admin/settings', label: 'Site Settings', icon: Settings },
  { href: '/app/admin/roster', label: 'Manage Roster', icon: Settings },
  { href: '/app/admin/roles', label: 'Roles', icon: UserCog },
  { href: '/app/admin/audit', label: 'Audit Logs', icon: ScrollText },
]

export function AppSidebar({ user, displayName, unitNumber, unitLabel }: AppSidebarProps) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [unrespondedCount, setUnrespondedCount] = useState(0)

  // Check roles using RBAC v2 system
  const userRoles = user.roles || []
  const isLeader = userRoles.includes('LEADER' as Role) || userRoles.includes('SCOUT_LEADER' as Role) || userRoles.includes('ADMIN_LEADER' as Role)
  const isAdmin = userRoles.includes('ADMIN_LEADER' as Role)

  // Fetch unresponded message count for leaders
  useEffect(() => {
    if (!isLeader) return

    async function fetchMessageCount() {
      try {
        const res = await fetch('/api/admin/messages/count')
        if (res.ok) {
          const data = await res.json()
          setUnrespondedCount(data.count)
        } else {
          setUnrespondedCount(0)
        }
      } catch {
        setUnrespondedCount(0)
      }
    }

    fetchMessageCount()

    // Refresh count every 30 seconds
    const interval = setInterval(fetchMessageCount, 30000)
    return () => clearInterval(interval)
  }, [isLeader])

  function NavLink({
    href,
    label,
    icon: Icon,
    badgeCount,
  }: {
    href: string
    label: string
    icon: React.ElementType
    badgeCount?: number
  }) {
    const isActive =
      pathname === href ||
      (href !== '/app' && href !== '/app/admin' && pathname.startsWith(href))

    return (
      <Link
        href={href}
        onClick={() => setMobileOpen(false)}
        className={cn(
          'flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all',
          'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900',
          isActive && 'bg-scout-50 text-scout-700 hover:bg-scout-100'
        )}
      >
        <Icon className="w-5 h-5" />
        <span className="flex-1">{label}</span>
        {badgeCount !== undefined && badgeCount > 0 && (
          <Badge variant="danger" className="ml-auto">
            {badgeCount}
          </Badge>
        )}
      </Link>
    )
  }

  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="p-6 border-b border-neutral-100">
        <Link href="/" className="flex items-center gap-2 font-semibold text-lg">
          <div
            className={cn(
              'w-8 h-8 rounded-full bg-scout-600 flex items-center justify-center text-white font-bold',
              unitNumber.length > 2 ? 'text-[10px]' : 'text-sm'
            )}
          >
            {unitNumber}
          </div>
          <span>{displayName}</span>
        </Link>
      </div>

      {/* User Info */}
      <div className="p-4 border-b border-neutral-100">
        <div className="flex items-center gap-3 p-3 bg-neutral-50 rounded-xl">
          <Avatar name={user.name} src={user.image} size="md" />
          <div className="flex-1 min-w-0">
            <p className="font-medium text-neutral-900 truncate">{user.name}</p>
            <p className="text-sm text-neutral-500 capitalize">{user.role}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {memberLinks.map((link) => (
          <NavLink key={link.href} {...link} />
        ))}

        {isLeader && (
          <>
            <div className="my-4 pt-4 border-t border-neutral-100">
              <p className="px-4 text-xs font-medium text-neutral-400 uppercase tracking-wider mb-2">
                {unitLabel} leadership
              </p>
            </div>
            {contentAdminLinks.map((link) => (
              <NavLink
                key={link.href}
                {...link}
                badgeCount={link.href === '/app/admin/messages' ? unrespondedCount : undefined}
              />
            ))}
          </>
        )}

        {isAdmin && (
          <>
            <div className="my-4 pt-4 border-t border-neutral-100">
              <p className="px-4 text-xs font-medium text-neutral-400 uppercase tracking-wider mb-2">
                Roster and security
              </p>
            </div>
            {restrictedAdminLinks.map((link) => (
              <NavLink key={link.href} {...link} />
            ))}
          </>
        )}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-neutral-100">
        <button
          onClick={() => signOut({ callbackUrl: '/' })}
          className="flex items-center gap-3 w-full px-4 py-3 rounded-xl font-medium text-neutral-600 hover:bg-red-50 hover:text-red-600 transition-all"
        >
          <LogOut className="w-5 h-5" />
          Sign Out
        </button>
      </div>
    </>
  )

  return (
    <>
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-neutral-100 px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <div
            className={cn(
              'w-8 h-8 rounded-full bg-scout-600 flex items-center justify-center text-white font-bold',
              unitNumber.length > 2 ? 'text-[10px]' : 'text-sm'
            )}
          >
            {unitNumber}
          </div>
          <span>{displayName}</span>
        </Link>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 -mr-2 text-neutral-600 hover:text-neutral-900"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-30">
          <div
            className="absolute inset-0 bg-black/20"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute top-16 left-0 bottom-0 w-72 bg-white flex flex-col shadow-xl">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed top-0 left-0 bottom-0 w-64 bg-white border-r border-neutral-100 flex-col z-30">
        <SidebarContent />
      </aside>

      {/* Mobile Spacer */}
      <div className="lg:hidden h-16" />
    </>
  )
}
