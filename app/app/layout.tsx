import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { getUserRoles } from '@/lib/rbac-v2'
import { AppSidebar } from '@/components/navigation/app-sidebar'
import { getSiteSetupState } from '@/lib/site-settings'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()

  if (!session) {
    redirect('/login')
  }

  // Fetch user's roles for sidebar
  const roles = await getUserRoles(session.user.id)
  const { settings } = await getSiteSetupState()

  return (
    <div className="min-h-screen bg-neutral-50">
      <AppSidebar
        user={{ ...session.user, roles }}
        displayName={settings.displayName}
        unitNumber={settings.unitNumber}
        unitLabel={settings.unitLabel}
      />
      <main className="lg:pl-64">
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  )
}
