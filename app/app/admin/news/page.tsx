import { Metadata } from 'next'
import Link from 'next/link'
import { requireLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { formatDate } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FileText, Plus, Pencil, Eye } from 'lucide-react'
import { DeleteNewsButton } from './delete-news-button'

export const metadata: Metadata = {
  title: 'Manage News',
  description: 'Create and manage news posts.',
}

const categoryLabels: Record<string, string> = {
  campouts: 'Campouts',
  service: 'Service',
  advancement: 'Advancement',
  coh: 'Court of Honor',
  general: 'General Updates',
  misc: 'Miscellaneous',
}

async function getNewsPosts() {
  try {
    return await prisma.newsPost.findMany({
      orderBy: { publishedAt: 'desc' },
      include: {
        author: { select: { displayName: true } },
      },
    })
  } catch {
    return []
  }
}

export default async function AdminNewsPage() {
  await requireLeader()
  const posts = await getNewsPosts()

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">Manage News</h1>
          <p className="text-neutral-600 mt-1">Create and manage news posts</p>
        </div>
        <Link href="/app/admin/news/new">
          <Button variant="scout">
            <Plus className="w-4 h-4 mr-2" />
            New Post
          </Button>
        </Link>
      </div>

      {posts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-neutral-900 mb-2">No news posts yet</h3>
            <p className="text-neutral-600 mb-6">Create your first news post.</p>
            <Link href="/app/admin/news/new">
              <Button variant="scout">Create Post</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <Card key={post.id}>
              <CardContent className="py-4">
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-neutral-900 truncate">{post.title}</h3>
                      <Badge variant="scout">{categoryLabels[post.category]}</Badge>
                    </div>
                    <div className="text-sm text-neutral-500">
                      By {post.author.displayName} · {formatDate(post.publishedAt)}
                    </div>
                    {post.excerpt && (
                      <p className="text-neutral-600 mt-2 line-clamp-1">{post.excerpt}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Link href={`/news/${post.slug}`}>
                      <Button variant="ghost" size="sm">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Link href={`/app/admin/news/${post.id}/edit`}>
                      <Button variant="secondary" size="sm">
                        <Pencil className="w-4 h-4 mr-2" />
                        Edit
                      </Button>
                    </Link>
                    <DeleteNewsButton newsId={post.id} newsTitle={post.title} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
