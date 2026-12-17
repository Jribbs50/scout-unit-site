import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import sharp from 'sharp'
import { put, del } from '@vercel/blob'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'

function isBlobUrl(url: string): boolean {
  return url.startsWith('https://') && url.includes('.blob.vercel-storage.com/')
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024 // 2MB

function safeBaseName(fileName: string): string {
  return fileName.toLowerCase().replace(/[^a-z0-9.-]/g, '-').replace(/-+/g, '-')
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!isLeader(roles)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file')
    const folder = (formData.get('folder') as string) || 'misc'

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json({ error: 'Only JPG, PNG, WEBP, and GIF images are allowed' }, { status: 400 })
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json({ error: 'File too large. Maximum size is 2MB' }, { status: 400 })
    }

    /** Same blob layout as news: uploads/{news|hero|eagle}/timestamp-name.jpg */
    const allowedFolders = new Set(['hero', 'news', 'eagle'])
    const safeFolder = allowedFolders.has(folder) ? folder : 'misc'
    const extension = path.extname(file.name) || '.jpg'
    const baseName = safeBaseName(path.basename(file.name, extension)) || 'image'

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    let compressed: Buffer
    try {
      compressed = await sharp(buffer)
        .rotate()
        .resize({ width: 1920, withoutEnlargement: true })
        .jpeg({ quality: 80, mozjpeg: true })
        .toBuffer()
    } catch {
      return NextResponse.json({ error: 'Invalid or unsupported image file' }, { status: 400 })
    }

    const blob = await put(
      `uploads/${safeFolder}/${Date.now()}-${baseName}.jpg`,
      compressed,
      { access: 'public', contentType: 'image/jpeg' }
    )

    return NextResponse.json({ success: true, url: blob.url })
  } catch (error) {
    console.error('Image upload error:', error)
    return NextResponse.json({ error: 'Failed to upload image' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const roles = await getUserRoles(session.user.id)
    if (!isLeader(roles)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { url } = await request.json()
    if (!url || typeof url !== 'string' || !isBlobUrl(url)) {
      return NextResponse.json({ error: 'Valid blob URL required' }, { status: 400 })
    }

    await del(url)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Blob delete error:', error)
    return NextResponse.json({ error: 'Failed to delete blob' }, { status: 500 })
  }
}
