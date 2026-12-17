import { Metadata } from 'next'
import Link from 'next/link'
import { prisma } from '@/lib/db'
import { formatDate } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FileText, ArrowRight } from 'lucide-react'
import { getSiteSetupState } from '@/lib/site-settings'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteSetupState()
  return {
    title: 'News',
    description: `Stay updated with the latest news and stories from ${settings.displayName}.`,
  }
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

export default async function NewsPage() {
  const { settings } = await getSiteSetupState()
  const posts = await getNewsPosts()

  return (
    <div className="section">
      <div className="container-wide">
        {/* Header */}
        <div className="max-w-3xl mb-12">
          <h1 className="text-display-md md:text-display-lg font-bold text-neutral-900 mb-4">
            News & Stories
          </h1>
          <p className="text-lg text-neutral-600">
            Catch up on the latest adventures, achievements, and announcements from {settings.displayName}.
          </p>
        </div>

        {/* News Grid - Unified feed sorted by date */}
        {posts.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-neutral-900 mb-2">No news yet</h3>
              <p className="text-neutral-600">Check back soon for updates.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Link key={post.id} href={`/news/${post.slug}`}>
                <Card interactive className="h-full flex flex-col">
                  {post.heroImageUrl && (
                    <div className="aspect-video bg-neutral-100 rounded-2xl mb-4 overflow-hidden -mt-6 -mx-6">
                      <img
                        src={post.heroImageUrl}
                        alt={post.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <CardContent className={`flex-1 flex flex-col ${post.heroImageUrl ? 'pt-0' : ''}`}>
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="scout" className="text-xs">
                        {categoryLabels[post.category] || post.category}
                      </Badge>
                      <span className="text-sm text-neutral-500">
                        {formatDate(post.publishedAt)}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-neutral-900 mb-2 line-clamp-2">
                      {post.title}
                    </h3>
                    {post.excerpt && (
                      <p className="text-neutral-600 text-sm line-clamp-3 flex-1">
                        {post.excerpt}
                      </p>
                    )}
                    <div className="mt-4 flex items-center text-scout-600 font-medium text-sm">
                      Read more
                      <ArrowRight className="ml-1 w-4 h-4" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
