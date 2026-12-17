/**
 * Update all admin API endpoints to use RBAC v2
 */

import * as fs from 'fs'
import * as path from 'path'

const adminApiDir = path.join(process.cwd(), 'app', 'api', 'admin')

function updateFile(filePath: string) {
  let content = fs.readFileSync(filePath, 'utf-8')
  let modified = false

  // Check if file needs the RBAC v2 import
  const needsImport = content.includes("session.user.role !== 'leader'")

  if (needsImport && !content.includes('from \'@/lib/rbac-v2\'')) {
    // Add RBAC v2 import after auth import
    content = content.replace(
      /import { getSession } from '@\/lib\/auth'/,
      "import { getSession } from '@/lib/auth'\nimport { getUserRoles, isLeader } from '@/lib/rbac-v2'"
    )
    modified = true
  }

  // Replace old auth check with new RBAC check
  const oldPattern = /(\s+)const session = await getSession\(\)\s+if \(!session\?\.user \|\| session\.user\.role !== 'leader'\) \{\s+return NextResponse\.json\(\{ error: 'Unauthorized' \}, \{ status: 401 \}\)\s+\}/g

  const newCheck = `$1const session = await getSession()
$1if (!session?.user?.id) {
$1  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
$1}

$1const roles = await getUserRoles(session.user.id)
$1if (!isLeader(roles)) {
$1  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
$1}`

  if (oldPattern.test(content)) {
    content = content.replace(oldPattern, newCheck)
    modified = true
  }

  if (modified) {
    fs.writeFileSync(filePath, content, 'utf-8')
    console.log(`✓ Updated: ${path.relative(process.cwd(), filePath)}`)
    return true
  }

  return false
}

function walkDir(dir: string): string[] {
  const files: string[] = []
  const items = fs.readdirSync(dir)

  for (const item of items) {
    const fullPath = path.join(dir, item)
    const stat = fs.statSync(fullPath)

    if (stat.isDirectory()) {
      files.push(...walkDir(fullPath))
    } else if (item.endsWith('.ts') && !item.endsWith('.d.ts')) {
      files.push(fullPath)
    }
  }

  return files
}

console.log('🔧 Updating admin API endpoints to use RBAC v2...\n')

const files = walkDir(adminApiDir)
let updatedCount = 0

for (const file of files) {
  if (updateFile(file)) {
    updatedCount++
  }
}

console.log(`\n✅ Updated ${updatedCount} file(s)`)
