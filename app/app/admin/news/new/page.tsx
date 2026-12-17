import { Metadata } from 'next'
import Link from 'next/link'
import { requireLeader } from '@/lib/rbac-v2'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { NewsForm } from '@/components/forms/news-form'
import { ArrowLeft } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Create News Post',
  description: 'Create a new news post.',
}

export default async function NewNewsPage() {
  await requireLeader()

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
          <CardTitle>Create News Post</CardTitle>
        </CardHeader>
        <CardContent>
          <NewsForm mode="create" />
        </CardContent>
      </Card>
    </div>
  )
}
