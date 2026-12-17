import { requireAdminLeader } from '@/lib/rbac-v2'
import { AuditLogViewer } from './audit-log-viewer'

export const metadata = {
  title: 'Audit Logs',
}

export default async function AuditPage() {
  await requireAdminLeader()

  return (
    <div className="container-wide py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-neutral-900">Audit Logs</h1>
        <p className="mt-2 text-neutral-600">
          View all administrative actions and changes
        </p>
      </div>

      <AuditLogViewer />
    </div>
  )
}
