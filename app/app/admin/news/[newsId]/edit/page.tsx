import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { requireLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { NewsForm } from '@/components/forms/news-form'
import { ArrowLeft } from 'lucide-react'

interface Props {
  params: Promise<{ newsId: string }>
}

async function getNewsPost(newsId: string) {
  try {
    return await prisma.newsPost.findUnique({ where: { id: newsId } })
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { newsId } = await params
  const post = await getNewsPost(newsId)
  return {
    title: post ? `Edit: ${post.title}` : 'Post Not Found',
  }
}

export default async function EditNewsPage({ params }: Props) {
  await requireLeader()
  const { newsId } = await params
  const post = await getNewsPost(newsId)

  if (!post) notFound()

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link href="/app/admin/news">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to News
        </Button>
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Edit Post</CardTitle>
        </CardHeader>
        <CardContent>
          <NewsForm mode="edit" post={post} />
        </CardContent>
      </Card>
    </div>
  )
}
