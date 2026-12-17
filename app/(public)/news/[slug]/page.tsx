import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/db'
import { formatDate } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getSiteSetupState } from '@/lib/site-settings'

interface Props {
  params: Promise<{ slug: string }>
}

const categoryLabels: Record<string, string> = {
  campouts: 'Campouts',
  service: 'Service',
  advancement: 'Advancement',
  coh: 'Court of Honor',
  general: 'General Updates',
  misc: 'Miscellaneous',
}

async function getNewsPost(slug: string) {
  try {
    return await prisma.newsPost.findUnique({
      where: { slug },
      include: {
        author: { select: { displayName: true } },
      },
    })
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getNewsPost(slug)

  if (!post) {
    return { title: 'Post Not Found' }
  }

  return {
    title: post.title,
    description: post.excerpt || `Read about ${post.title} on ${(await getSiteSetupState()).settings.displayName}`,
  }
}

export default async function NewsPostPage({ params }: Props) {
  const { slug } = await params
  const post = await getNewsPost(slug)

  if (!post) {
    notFound()
  }

  return (
    <article className="section">
      <div className="container-narrow">
        {/* Back Link */}
        <Link href="/news" className="inline-block mb-8">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to News
          </Button>
        </Link>

        {/* Hero Image */}
        {post.heroImageUrl && (
          <div className="aspect-video bg-neutral-100 rounded-3xl overflow-hidden mb-8">
            <img
              src={post.heroImageUrl}
              alt={post.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Meta */}
        <div className="flex items-center gap-3 mb-4">
          <Badge variant="scout">{categoryLabels[post.category] || post.category}</Badge>
          <span className="text-neutral-400">·</span>
          <span className="text-neutral-600">{formatDate(post.publishedAt)}</span>
        </div>

        {/* Title */}
        <h1 className="text-display-sm md:text-display-md font-bold text-neutral-900 mb-4">
          {post.title}
        </h1>

        {/* Author */}
        <p className="text-neutral-600 mb-8">By {post.author.displayName}</p>

        {/* Content */}
        <div className="prose-troop">
          {/* Simple rendering - in production you might use a markdown parser */}
          {post.body.split('\n\n').map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>

        {/* Back Link (bottom) */}
        <div className="mt-12 pt-8 border-t border-neutral-100">
          <Link href="/news">
            <Button variant="secondary">
              <ArrowLeft className="mr-2 h-4 w-4" />
              More News
            </Button>
          </Link>
        </div>
      </div>
    </article>
  )
}
