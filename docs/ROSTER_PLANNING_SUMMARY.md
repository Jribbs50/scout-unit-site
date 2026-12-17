# Roster & Permissions Planning Summary

## ✅ Completed: Schema Design & Migration Planning

### What's Been Done:

#### 1. **Schema Design** (`prisma/schema.prisma`)
   - ✅ Added new enums: `Role`, `MembershipStatus`, `MembershipType`, `AuditAction`
   - ✅ Created `Person` model - separates identity from login
   - ✅ Created `UserRole_New` model - enables multi-role support
   - ✅ Created `FamilyGroup` model - represents family units
   - ✅ Created `FamilyMembership` model - links Person to Family with invitation tracking
   - ✅ Created `AuditLog` model - tracks all admin actions
   - ✅ Updated `User` model - added `personId`, `isActive`; kept old fields for bridge migration

#### 2. **RBAC System V2** (`lib/rbac-v2.ts`)
   - ✅ Multi-role permission checking
   - ✅ Role-based helpers: `isAdminLeader()`, `isLeader()`, `isParent()`, `isScout()`
   - ✅ Permission-based helpers: `hasPermission()`, `requirePermission()`
   - ✅ Roster-specific auth: `canViewFullRoster()`, `canEditRoster()`, `canViewFamily()`
   - ✅ Server-side route protection: `requireAuth()`, `requireRole()`, `requireAdminLeader()`

#### 3. **Migration Scripts**
   - ✅ `scripts/migrate-roster-data.ts` - migrates existing users to new structure
   - ✅ `scripts/verify-roster-migration.ts` - verifies migration integrity

#### 4. **Documentation**
   - ✅ `docs/roster-schema-migration-plan.md` - detailed schema design
   - ✅ `docs/roster-migration-guide.md` - step-by-step migration instructions

### Permission Model Summary:

| Role | Permissions |
|------|------------|
| **PARENT** | View own family, RSVP, permission ack, mark paid |
| **SCOUT** | View own family (read-only) |
| **LEADER** | View ALL families (read-only), RSVP, permission ack, mark paid |
| **ADMIN_LEADER** | Full access - create/edit scouts, families, roles, invitations, everything |

### Key Design Decisions:

1. ✅ **Person.email** - nullable, non-unique (scouts may not have, adults might share)
2. ✅ **User.email** - unique (login emails must be unique)
3. ✅ **Multi-role support** - users can be PARENT+LEADER+ADMIN simultaneously
4. ✅ **FamilyMembership** - handles both active members AND pending invitations
5. ✅ **Bridge migration** - old User fields kept temporarily, removed in follow-up
6. ✅ **Historical data** - existing events/RSVPs still reference User model

## 🚧 TODO: Implementation Phase

### Next Steps (In Order):

#### Phase 1: Run Migration ⏭️
```bash
# 1. Backup database
pg_dump your_database > backup_before_roster_migration.sql

# 2. Run Prisma migration (creates tables)
npx prisma migrate dev --name add_roster_family_models

# 3. Run data migration (migrates existing users)
npx tsx scripts/migrate-roster-data.ts

# 4. Verify migration
npx tsx scripts/verify-roster-migration.ts
```

#### Phase 2: Build Roster UI Pages ⏭️

**A. Leader Roster Directory** (`/app/roster/page.tsx`)
- Shows all families grouped and expandable
- Sorted by primary adult last name
- Read-only for LEADER role
- Search/filter by name, email, phone
- Export to CSV (nice-to-have)
- Authorization: `requirePermission(rosterPermissions.READ_ALL_FAMILIES)`

**B. My Family View** (`/app/my-family/page.tsx`)
- Shows current user's family group(s)
- Displays all family members + contact info
- Read-only for PARENT/SCOUT
- Redirect here if user tries to access `/app/roster` without permission
- Authorization: `requirePermission(rosterPermissions.READ_OWN_FAMILY)`

**C. Admin Roster Management** (`/app/admin/roster/page.tsx`)
- Full CRUD operations
- Create scout (Person only, no User account)
- Create/edit family groups
- Attach/detach members
- Invite adults (with email)
- Deactivate/reactivate users/people
- Duplicate detection warnings
- Authorization: `requireAdminLeader()`

**D. Role Management** (`/app/admin/roles/page.tsx`)
- View all users and their roles
- Grant/revoke roles
- Audit log of role changes
- Authorization: `requirePermission(rosterPermissions.MANAGE_ROLES)`

**E. Audit Log Viewer** (`/app/admin/audit/page.tsx`)
- View all admin actions
- Filter by user, action type, date range
- Export audit trail
- Authorization: `requireAdminLeader()`

#### Phase 3: Build API Endpoints ⏭️

**Roster API** (`/app/api/roster/...`)
- `GET /api/roster` - get all families (leaders) or own family (parents/scouts)
- `GET /api/roster/[familyId]` - get specific family
- `POST /api/roster/scout` - create scout [ADMIN only]
- `POST /api/roster/family` - create family group [ADMIN only]
- `PUT /api/roster/family/[familyId]` - update family [ADMIN only]
- `POST /api/roster/membership` - link person to family [ADMIN only]
- `DELETE /api/roster/membership/[id]` - unlink membership [ADMIN only]
- `POST /api/roster/invite` - send adult invitation [ADMIN only]
- `POST /api/roster/invite/[token]/accept` - accept invitation [PUBLIC]
- `PUT /api/roster/deactivate/[id]` - deactivate user/person [ADMIN only]

**Role API** (`/app/api/roles/...`)
- `GET /api/roles` - list all users with roles [ADMIN only]
- `POST /api/roles/grant` - grant role to user [ADMIN only]
- `DELETE /api/roles/revoke` - revoke role from user [ADMIN only]

**Audit API** (`/app/api/audit/...`)
- `GET /api/audit` - get audit logs [ADMIN only]

#### Phase 4: Update Existing Code ⏭️

1. Update auth helpers to use RBAC v2
2. Update header to show user roles
3. Update app sidebar navigation based on roles
4. Update event RSVP to check family membership
5. Add audit logging to all admin actions

#### Phase 5: Testing ⏭️

1. Unit tests for RBAC helpers
2. Integration tests for API endpoints:
   - Leader can view all families (read-only)
   - Parent/Scout can only view own family
   - Only ADMIN_LEADER can write
   - Permission checks work correctly
3. E2E tests for roster workflows:
   - Admin creates scout
   - Admin invites adult
   - Adult accepts invitation
   - Leader views roster
   - Parent views own family

#### Phase 6: Remove Deprecated Fields ⏭️

```bash
# After everything works, remove old User fields
npx prisma migrate dev --name remove_deprecated_user_fields
```

Update schema to remove:
- `User.role` enum field
- `User.parentId`, `parent`, `scouts` relations
- `UserRole` old enum

## 📁 Files Created/Modified:

### Created:
- ✅ `prisma/schema.prisma` - updated with new models
- ✅ `lib/rbac-v2.ts` - new RBAC system
- ✅ `scripts/migrate-roster-data.ts` - data migration
- ✅ `scripts/verify-roster-migration.ts` - verification
- ✅ `docs/roster-schema-migration-plan.md` - design doc
- ✅ `docs/roster-migration-guide.md` - migration guide
- ✅ `docs/ROSTER_PLANNING_SUMMARY.md` - this file
- ✅ `components/navigation/header.tsx` - updated for logged-in users
- ✅ `components/ui/dropdown-menu.tsx` - new component

### Modified:
- ✅ `prisma/schema.prisma` - added new models and enums

## 🎯 Current Branch: `roles-and-responsibilities`

All changes are on this feature branch. Ready to commit and push.

## ❓ Questions Before Implementation:

1. Should we run the migration now, or wait until UI is built?
2. Do you want to review the schema before migration?
3. Any specific UI preferences for the roster pages?
4. Should audit logs be visible to all leaders, or just admin leaders?

## 🚀 Ready to Proceed With:

1. Running the migration (after your approval)
2. Building the roster UI pages
3. Creating API endpoints
4. Writing tests

**What would you like me to start with next?**
