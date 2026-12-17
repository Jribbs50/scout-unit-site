# Roster Migration Guide

## Overview
This guide walks through migrating from the old single-role User model to the new multi-role RBAC system with Person and FamilyGroup models.

## Migration Steps

### Step 1: Run the Prisma Migration

The schema changes have been added to `prisma/schema.prisma`. To create and apply the migration:

```bash
# Create the migration (interactive - run this in your terminal)
npx prisma migrate dev --name add_roster_family_models

# Or if you want to apply an existing migration
npx prisma migrate deploy
```

This will create the following new tables:
- `people` - Person records (scouts and adults)
- `user_roles` - Multi-role join table
- `family_groups` - Family units
- `family_memberships` - Person-to-Family relationships with invitation tracking
- `audit_logs` - Action audit trail

And add these new columns to `users`:
- `person_id` - Link to Person record
- `is_active` - Active/inactive status

### Step 2: Run the Data Migration Script

After the schema migration, run the data migration to migrate existing users:

```bash
npx tsx scripts/migrate-roster-data.ts
```

This script will:
1. Create Person records for all existing Users
2. Link each User to their Person record
3. Create UserRole records based on old User.role field
4. Create FamilyGroups based on parent-scout relationships
5. Create FamilyMemberships linking People to Families
6. Log all actions to AuditLog

### Step 3: Verify the Migration

After migration, verify the data:

```bash
npx tsx scripts/verify-roster-migration.ts
```

This will check:
- All Users have Person records
- All Users have at least one Role
- All parent-scout relationships are preserved in FamilyGroups
- All memberships are ACTIVE

### Step 4: Update Code to Use New RBAC

Gradually update code to use the new RBAC system:

**Before:**
```typescript
import { requireLeader } from '@/lib/rbac'

export default async function AdminPage() {
  await requireLeader()
  // ...
}
```

**After:**
```typescript
import { requireLeader } from '@/lib/rbac-v2'

export default async function AdminPage() {
  const user = await requireLeader()
  // user.roles is now Role[]
  // ...
}
```

### Step 5: Update API Routes

Update API routes to check permissions using new system:

**Before:**
```typescript
if (session.user.role !== 'leader') {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
}
```

**After:**
```typescript
import { getUserRoles, isAdminLeader } from '@/lib/rbac-v2'

const roles = await getUserRoles(session.user.id)
if (!isAdminLeader(roles)) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
}
```

### Step 6: Remove Old Fields (Follow-up Migration)

After verifying everything works, create a follow-up migration to remove deprecated fields:

```bash
npx prisma migrate dev --name remove_old_user_fields
```

This will remove:
- `User.role` field
- `User.parentId`, `parent`, `scouts` relations

## Rollback Plan

If something goes wrong, you can rollback:

```bash
# Rollback the last migration
npx prisma migrate resolve --rolled-back <migration_name>

# Restore from database backup (RECOMMENDED before migration)
pg_restore -d your_database backup.sql
```

## Testing the Migration

Before running in production:

1. **Backup the database:**
   ```bash
   pg_dump your_database > backup_before_roster_migration.sql
   ```

2. **Test on a copy:**
   - Clone the database
   - Run migration on the clone
   - Verify data integrity
   - Test application functionality

3. **Run in production:**
   - Schedule maintenance window
   - Backup database
   - Run migration
   - Verify
   - Monitor for issues

## Data Migration Script Details

The data migration script (`scripts/migrate-roster-data.ts`) performs these operations:

### For each User:

1. **Create Person:**
   ```typescript
   const person = await prisma.person.create({
     data: {
       firstName: extractFirstName(user.displayName),
       lastName: extractLastName(user.displayName),
       email: user.role === 'scout' ? null : user.email,
       isActive: true,
     }
   })
   ```

2. **Link User to Person:**
   ```typescript
   await prisma.user.update({
     where: { id: user.id },
     data: { personId: person.id }
   })
   ```

3. **Create UserRole:**
   ```typescript
   // Map old role to new Role enum
   const role = user.role === 'leader' ? 'ADMIN_LEADER' : user.role.toUpperCase()
   await prisma.userRole_New.create({
     data: {
       userId: user.id,
       role: role,
       grantedAt: user.createdAt,
     }
   })
   ```

4. **Create FamilyGroups (for parents):**
   ```typescript
   if (user.role === 'parent' || user.role === 'leader') {
     const family = await prisma.familyGroup.create({
       data: {
         name: `${extractLastName(user.displayName)} Family`,
         primaryLastName: extractLastName(user.displayName),
       }
     })

     // Add parent to family
     await prisma.familyMembership.create({
       data: {
         familyGroupId: family.id,
         personId: person.id,
         type: 'ADULT',
         status: 'ACTIVE',
         activatedAt: user.createdAt,
       }
     })
   }
   ```

5. **Add Scouts to Families:**
   ```typescript
   if (user.parentId) {
     const parentFamily = await findParentFamily(user.parentId)
     await prisma.familyMembership.create({
       data: {
         familyGroupId: parentFamily.id,
         personId: person.id,
         type: 'SCOUT',
         status: 'ACTIVE',
         activatedAt: user.createdAt,
       }
     })
   }
   ```

## New RBAC Usage Examples

### Check if user can view full roster:
```typescript
import { rosterAuth, getUserRoles } from '@/lib/rbac-v2'

const roles = await getUserRoles(userId)
if (rosterAuth.canViewFullRoster(roles)) {
  // Show full roster
} else {
  // Redirect to "My Family" view
}
```

### Check if user can edit roster:
```typescript
import { rosterAuth, requireAdminLeader } from '@/lib/rbac-v2'

const user = await requireAdminLeader() // Throws if not admin
// User is admin, allow edits
```

### Check if user can view specific family:
```typescript
import { rosterAuth } from '@/lib/rbac-v2'

const canView = await rosterAuth.canViewFamily(userId, familyGroupId)
if (!canView) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
}
```

## Troubleshooting

### Issue: Migration fails with foreign key constraint
**Solution:** Ensure no orphaned records exist. Run cleanup script first.

### Issue: Users have no roles after migration
**Solution:** Check the data migration script logs. Re-run role assignment.

### Issue: Family groups not created
**Solution:** Check that parent-scout relationships exist. Manually create missing families.

### Issue: TypeScript errors about Role enum
**Solution:** Regenerate Prisma client: `npx prisma generate`

## Next Steps

After successful migration:
1. ✅ Create roster UI pages (Leader Roster, My Family, Admin Roster Management)
2. ✅ Create role management UI (Admin only)
3. ✅ Create adult invitation flow
4. ✅ Create scout creation flow
5. ✅ Add audit log viewer (Admin only)
6. ✅ Write integration tests
7. ✅ Remove deprecated User fields
