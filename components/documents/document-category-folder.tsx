import { ChevronRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface DocumentCategoryFolderProps {
  title: string
  description?: string
  count?: number
  /** First folder open makes initial scan easier when several categories exist */
  defaultOpen?: boolean
  children: React.ReactNode
}

export function DocumentCategoryFolder({
  title,
  description,
  count,
  defaultOpen = false,
  children,
}: DocumentCategoryFolderProps) {
  return (
    <details
      className="group overflow-hidden rounded-xl border border-neutral-200 bg-white"
      open={defaultOpen}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-semibold text-neutral-900 hover:bg-neutral-50 [&::-webkit-details-marker]:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <ChevronRight className="h-5 w-5 shrink-0 text-scout-600 transition-transform group-open:rotate-90" />
          <FolderTitle title={title} count={count} />
        </div>
      </summary>
      <div className="border-t border-neutral-100 px-4 pb-4 pt-1">
        {description ? (
          <p className="mb-3 pt-2 text-sm text-neutral-500">{description}</p>
        ) : null}
        {children}
      </div>
    </details>
  )
}

function FolderTitle({ title, count }: { title: string; count?: number }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <span className="truncate">{title}</span>
      {count != null ? <Badge variant="default">{count}</Badge> : null}
    </div>
  )
}
