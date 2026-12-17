import { redirect } from 'next/navigation'
import { SiteSettingsForm } from '@/components/site/site-settings-form'
import { blankSiteSettings } from '@/lib/site-defaults'
import { settingsToInput } from '@/lib/site-form'
import { getSiteSetupState } from '@/lib/site-settings'

export const dynamic = 'force-dynamic'

export default async function SetupPage() {
  const { needsSetup } = await getSiteSetupState()
  if (!needsSetup) redirect('/')

  return (
    <div className="min-h-screen bg-neutral-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-neutral-900">Set up your unit</h1>
          <p className="mt-2 text-neutral-600">
            These details appear on the public site. You can change them later in Admin, Site settings.
            Photos, events, and news are added after you sign in.
          </p>
        </div>
        <div className="rounded-2xl bg-white p-6 md:p-8 shadow-card">
          <SiteSettingsForm mode="setup" initial={settingsToInput(blankSiteSettings())} />
        </div>
      </div>
    </div>
  )
}
