/**
 * Client-side helpers for leader image uploads via POST /api/admin/uploads
 * (same Sharp compression + Vercel Blob storage as news hero images).
 */

export type LeaderImageFolder = 'news' | 'hero' | 'eagle'

export const LEADER_IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif'

export const LEADER_IMAGE_HELP_TEXT = 'JPG, PNG, WEBP, GIF (max 2MB)'

export function isVercelBlobImageUrl(url: string): boolean {
  return url.startsWith('https://') && url.includes('.blob.vercel-storage.com/')
}

export async function deleteLeaderImageBlob(url: string): Promise<void> {
  await fetch('/api/admin/uploads', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  })
}

export async function uploadLeaderImage(
  file: File,
  folder: LeaderImageFolder
): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('folder', folder)

  const res = await fetch('/api/admin/uploads', {
    method: 'POST',
    body: formData,
  })

  const data = await res.json()
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Upload failed')
  }

  return data.url as string
}
