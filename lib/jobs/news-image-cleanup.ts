/**
 * Deletes hero images for news posts past their retention window, both from
 * Vercel Blob storage and the post record.
 *
 * Runs as part of the monthly cleanup cron; also reachable on its own at
 * /api/maintenance/cleanup-news-images for manual runs.
 */
import { del } from '@vercel/blob'
import { prisma } from '@/lib/db'

export const NEWS_IMAGE_RETENTION_DAYS = 365 // 12 months
const LABEL = 'News Image Cleanup'

function cutoff(): Date {
  const date = new Date()
  date.setDate(date.getDate() - NEWS_IMAGE_RETENTION_DAYS)
  return date
}

function isVercelBlobUrl(url: string): boolean {
  return url.startsWith('https://') && url.includes('.blob.vercel-storage.com/')
}

async function findExpiredBlobPosts(cutoffDate: Date) {
  const oldPosts = await prisma.newsPost.findMany({
    where: {
      publishedAt: { lt: cutoffDate },
      heroImageUrl: { not: null },
    },
    select: { id: true, heroImageUrl: true },
  })

  return oldPosts.filter((post) => post.heroImageUrl && isVercelBlobUrl(post.heroImageUrl))
}

export async function runNewsImageCleanup() {
  const cutoffDate = cutoff()

  console.log(
    `[${LABEL}] Deleting images for posts published before: ${cutoffDate.toISOString()}`
  )

  const postsWithBlobImages = await findExpiredBlobPosts(cutoffDate)

  if (postsWithBlobImages.length === 0) {
    console.log(`[${LABEL}] No blob images to delete`)
    return {
      message: 'No news images to delete',
      deleted: 0,
      cutoffDate: cutoffDate.toISOString(),
    }
  }

  const urlsToDelete = postsWithBlobImages.map((post) => post.heroImageUrl as string)
  const postIds = postsWithBlobImages.map((post) => post.id)

  await del(urlsToDelete)

  await prisma.newsPost.updateMany({
    where: { id: { in: postIds } },
    data: { heroImageUrl: null },
  })

  console.log(`[${LABEL}] Deleted ${urlsToDelete.length} images`)

  return {
    message: `Successfully deleted ${urlsToDelete.length} news images`,
    deleted: urlsToDelete.length,
    cutoffDate: cutoffDate.toISOString(),
    retentionDays: NEWS_IMAGE_RETENTION_DAYS,
  }
}

/** Dry run: what a cleanup would delete right now. */
export async function getNewsImageCleanupStatus() {
  const cutoffDate = cutoff()

  const [expired, totalPostsWithImages] = await Promise.all([
    findExpiredBlobPosts(cutoffDate),
    prisma.newsPost.count({ where: { heroImageUrl: { not: null } } }),
  ])

  return {
    message: 'News image cleanup status',
    totalPostsWithImages,
    imagesToDelete: expired.length,
    cutoffDate: cutoffDate.toISOString(),
    retentionDays: NEWS_IMAGE_RETENTION_DAYS,
  }
}
