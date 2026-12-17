import { Suspense } from 'react'
import { AcceptInviteForm } from './accept-invite-form'
import { getSiteSetupState } from '@/lib/site-settings'

export default async function AcceptInvitePage() {
  const { settings } = await getSiteSetupState()

  return (
    <Suspense fallback={null}>
      <AcceptInviteForm displayName={settings.displayName} />
    </Suspense>
  )
}
