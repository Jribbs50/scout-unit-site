import { requireAuth } from '@/lib/rbac-v2'
import { redirect } from 'next/navigation'
import { getUserRoles, rosterAuth, isParent, isScout } from '@/lib/rbac-v2'
import { RosterDirectory } from './roster-directory'
import { MemberList } from './member-list'

export const metadata = {
  title: 'Roster Directory',
}

export default async function RosterPage() {
  const user = await requireAuth()
  const roles = await getUserRoles(user.id)

  if (rosterAuth.canViewFullRoster(roles)) {
    return (
      <div className="container-wide py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-neutral-900">Roster Directory</h1>
          <p className="mt-2 text-neutral-600">
            View contact information for all troop families
          </p>
        </div>
        <RosterDirectory canEdit={rosterAuth.canEditRoster(roles)} />
      </div>
    )
  }

  if (isParent(roles)) {
    return (
      <div className="container-wide py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-neutral-900">Parent Directory</h1>
          <p className="mt-2 text-neutral-600">
            Contact information for all troop parents
          </p>
        </div>
        <MemberList title="Parent Directory" description="Contact information for all troop parents" />
      </div>
    )
  }

  if (isScout(roles)) {
    return (
      <div className="container-wide py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-neutral-900">Scout Directory</h1>
          <p className="mt-2 text-neutral-600">
            Contact information for all troop scouts
          </p>
        </div>
        <MemberList title="Scout Directory" description="Contact information for all troop scouts" />
      </div>
    )
  }

  redirect('/app')
}
