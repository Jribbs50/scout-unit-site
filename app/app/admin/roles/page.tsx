import { requireAdminLeader } from '@/lib/rbac-v2'
import { RoleManagement } from './role-management'

export const metadata = {
  title: 'Role Management',
}

export default async function RolesPage() {
  await requireAdminLeader()

  return (
    <div className="container-wide py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-neutral-900">Role Management</h1>
        <p className="mt-2 text-neutral-600">
          Grant and revoke user roles
        </p>
      </div>

      <RoleManagement />
    </div>
  )
}
