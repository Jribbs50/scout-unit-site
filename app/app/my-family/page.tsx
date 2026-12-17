import { requireAuth } from '@/lib/rbac-v2'
import { canManageEmergencyContacts } from '@/lib/emergency-contacts'
import { MyFamilyView } from './my-family-view'
import { getSiteSetupState } from '@/lib/site-settings'
import { EmergencyContactsSection } from './emergency-contacts-section'

export const metadata = {
  title: 'My Family',
}

export default async function MyFamilyPage() {
  const user = await requireAuth()

  // Scouts never see emergency contacts, on their own record or anyone else's.
  const showEmergencyContacts = canManageEmergencyContacts(user.roles)
  const { settings } = await getSiteSetupState()

  return (
    <div className="container-wide py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-neutral-900">My Family</h1>
        <p className="mt-2 text-neutral-600">
          View contact information for your family members
        </p>
      </div>

      <MyFamilyView unitName={settings.displayName} />

      {showEmergencyContacts && (
        <div className="mt-8">
          <EmergencyContactsSection />
        </div>
      )}
    </div>
  )
}
