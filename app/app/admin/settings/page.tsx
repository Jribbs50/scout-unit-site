import { SiteSettingsForm } from '@/components/site/site-settings-form'
import { settingsToInput } from '@/lib/site-form'
import { requireAdminLeader } from '@/lib/rbac-v2'
import { getSiteSetupState } from '@/lib/site-settings'

export const dynamic = 'force-dynamic'

export default async function SiteSettingsPage() {
  await requireAdminLeader()
  const { settings } = await getSiteSetupState()

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">Site settings</h1>
        <p className="text-neutral-600 mt-1">
          Unit name, colors, meeting information, and the leader shown on the public site.
        </p>
      </div>
      <div className="rounded-2xl bg-white p-6 md:p-8 shadow-card">
        <SiteSettingsForm mode="edit" initial={settingsToInput(settings)} />
      </div>
    </div>
  )
}
