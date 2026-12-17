import { Metadata } from 'next'
import { getSession } from '@/lib/auth'
import { getUserRoles } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { formatDate } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FileText, Download } from 'lucide-react'
import { sortDocumentCategoryEntries } from '@/lib/document-upload'
import { DocumentCategoryFolder } from '@/components/documents/document-category-folder'
import type { Role } from '@prisma/client'
import { documentLeaderVisibilityWhere } from '@/lib/documents-access'

export const metadata: Metadata = {
  title: 'Documents',
  description: 'Access documents and forms.',
}

const categoryLabels: Record<string, string> = {
  medical_blank: 'Medical Forms',
  policy: 'Policies',
  gear: 'Gear Lists',
  resources: 'Troop Resources',
  misc: 'Miscellaneous',
  agendas: 'Meeting Agendas',
}

const categoryDescriptions: Record<string, string> = {
  medical_blank: 'Blank medical forms for download. Do not upload completed forms.',
  policy: 'Troop policies and guidelines.',
  gear: 'Packing lists and gear recommendations.',
  resources: 'Scouting resources, learning materials, and helpful documents for scouts.',
  misc: 'Other useful documents.',
  agendas: 'Troop meeting agendas.',
}

async function getDocuments(roles: Role[]) {
  try {
    return await prisma.document.findMany({
      where: {
        category: {
          in: ['medical_blank', 'policy', 'gear', 'resources', 'misc', 'agendas'],
        },
        ...documentLeaderVisibilityWhere(roles),
      },
      orderBy: [{ category: 'asc' }, { title: 'asc' }],
    })
  } catch {
    return []
  }
}

export default async function DocumentsPage() {
  const session = await getSession()
  if (!session) return null

  const roles = await getUserRoles(session.user.id)
  const documents = await getDocuments(roles)

  const docsByCategory = documents.reduce(
    (acc, doc) => {
      if (!acc[doc.category]) {
        acc[doc.category] = []
      }
      acc[doc.category].push(doc)
      return acc
    },
    {} as Record<string, typeof documents>
  )

  const categoryEntries = sortDocumentCategoryEntries(
    Object.entries(docsByCategory) as [string, (typeof documents)[number][]][]
  )

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">Documents</h1>
        <p className="text-neutral-600 mt-1">
          Access troop forms, policies, and other important documents
        </p>
      </div>

      {/* Important Notice */}
      <Card className="border-l-4 border-l-amber-500 bg-amber-50">
        <CardContent className="py-4">
          <p className="text-amber-800">
            <strong>Note:</strong> Medical forms are provided as blank templates only. Completed
            medical forms should not be uploaded or stored in this system.
          </p>
        </CardContent>
      </Card>

      {documents.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-neutral-900 mb-2">No documents yet</h3>
            <p className="text-neutral-600">Documents will be added by troop leaders.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {categoryEntries.map(([category, categoryDocs], index) => (
            <DocumentCategoryFolder
              key={category}
              title={categoryLabels[category] || category}
              description={categoryDescriptions[category]}
              count={categoryDocs.length}
              defaultOpen={index === 0}
            >
              <div className="divide-y divide-neutral-100">
                {categoryDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <FileText className="h-5 w-5 shrink-0 text-neutral-400" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-neutral-900">{doc.title}</p>
                        <div className="flex flex-wrap items-center gap-2 text-sm text-neutral-500">
                          {doc.leaderOnly ? (
                            <Badge variant="default" className="font-normal">
                              Leader only
                            </Badge>
                          ) : null}
                          {doc.version && <span>v{doc.version}</span>}
                          <span>
                            Updated{' '}
                            {formatDate(doc.updatedAt, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                      </div>
                    </div>
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-4 flex shrink-0 items-center gap-2 rounded-xl bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-200"
                    >
                      <Download className="h-4 w-4" />
                      Download
                    </a>
                  </div>
                ))}
              </div>
            </DocumentCategoryFolder>
          ))}
        </div>
      )}
    </div>
  )
}
