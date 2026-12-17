import { requireAdminLeader } from '@/lib/rbac-v2'
import { AdminRosterView } from './admin-roster-view'

export const metadata = {
  title: 'Manage Roster',
}

export default async function AdminRosterPage() {
  await requireAdminLeader()

  return (
    <div className="container-wide py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-neutral-900">Roster Management</h1>
        <p className="mt-2 text-neutral-600">
          View all families and add scouts, parents, or family groups
        </p>
      </div>

      <AdminRosterView />
    </div>
  )
}
