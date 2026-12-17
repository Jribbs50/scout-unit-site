# Roster Schema Migration Plan

## Overview
Migrate from single-role User model to multi-role RBAC with Person/FamilyGroup structure.

## Current State Issues
1. ❌ Single role per user (can't be parent+leader)
2. ❌ No FamilyGroup concept
3. ❌ Scouts must have User accounts
4. ❌ No admin role
5. ❌ No audit logging
6. ❌ No deactivation tracking
7. ❌ No invitation/membership management

## Proposed Schema Changes

### 1. New Enums
```prisma
enum Role {
  PARENT
  SCOUT
  LEADER
  ADMIN
}

enum MembershipStatus {
  PENDING    // invited but not accepted
  ACTIVE     // active member
  INACTIVE   // deactivated
}

enum MembershipType {
  SCOUT      // scout member
  ADULT      // adult member (parent/leader)
}

enum AuditAction {
  USER_CREATED
  USER_DEACTIVATED
  USER_REACTIVATED
  PERSON_CREATED
  PERSON_UPDATED
  PERSON_DEACTIVATED
  FAMILY_CREATED
  FAMILY_UPDATED
  MEMBERSHIP_CREATED
  MEMBERSHIP_ACTIVATED
  MEMBERSHIP_DEACTIVATED
  ROLE_GRANTED
  ROLE_REVOKED
  INVITATION_SENT
  INVITATION_REVOKED
}
```

### 2. Person Model (NEW)
```prisma
model Person {
  id           String    @id @default(uuid())
  firstName    String    @map("first_name")
  lastName     String    @map("last_name")
  dateOfBirth  DateTime? @map("date_of_birth") @db.Date
  phone        String?
  email        String?   // optional for scouts

  // Status
  isActive     Boolean   @default(true) @map("is_active")

  // Timestamps
  createdAt    DateTime  @default(now()) @map("created_at")
  updatedAt    DateTime  @updatedAt @map("updated_at")

  // Relations
  user              User?              // optional User account (scouts may not have)
  familyMemberships FamilyMembership[]

  @@index([lastName, firstName])
  @@index([isActive])
  @@map("people")
}
```

### 3. User Model Changes
```prisma
model User {
  id            String    @id @default(uuid())
  email         String    @unique
  passwordHash  String?
  displayName   String    @map("display_name")

  // Link to Person
  personId      String?   @unique @map("person_id")
  person        Person?   @relation(fields: [personId], references: [id])

  // Status
  isActive      Boolean   @default(true) @map("is_active")

  // REMOVE: role field (replaced by UserRole join table)
  // REMOVE: parentId, parent, scouts (replaced by FamilyGroup)

  createdAt     DateTime  @default(now()) @map("created_at")
  updatedAt     DateTime  @updatedAt @map("updated_at")

  // Relations
  roles         UserRole[] // multi-role support

  // ... existing relations (events, rsvps, etc.) ...

  @@map("users")
}
```

### 4. UserRole Model (NEW - many-to-many join)
```prisma
model UserRole {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  role      Role

  grantedAt DateTime @default(now()) @map("granted_at")
  grantedBy String?  @map("granted_by") // userId who granted this role

  @@unique([userId, role])
  @@index([userId])
  @@index([role])
  @@map("user_roles")
}
```

### 5. FamilyGroup Model (NEW)
```prisma
model FamilyGroup {
  id               String   @id @default(uuid())
  name             String   // e.g., "Smith Family"
  primaryLastName  String?  @map("primary_last_name") // for sorting

  createdAt        DateTime @default(now()) @map("created_at")
  updatedAt        DateTime @updatedAt @map("updated_at")

  // Relations
  memberships      FamilyMembership[]

  @@index([primaryLastName])
  @@map("family_groups")
}
```

### 6. FamilyMembership Model (NEW)
```prisma
model FamilyMembership {
  id             String           @id @default(uuid())
  familyGroupId  String           @map("family_group_id")
  familyGroup    FamilyGroup      @relation(fields: [familyGroupId], references: [id], onDelete: Cascade)
  personId       String           @map("person_id")
  person         Person           @relation(fields: [personId], references: [id], onDelete: Cascade)

  type           MembershipType
  status         MembershipStatus @default(PENDING)

  // For pending invitations
  inviteEmail    String?          @map("invite_email")
  inviteToken    String?          @unique @map("invite_token")
  inviteExpiry   DateTime?        @map("invite_expiry")

  createdAt      DateTime         @default(now()) @map("created_at")
  updatedAt      DateTime         @updatedAt @map("updated_at")
  activatedAt    DateTime?        @map("activated_at")

  @@unique([familyGroupId, personId])
  @@index([personId])
  @@index([status])
  @@index([inviteToken])
  @@map("family_memberships")
}
```

### 7. AuditLog Model (NEW)
```prisma
model AuditLog {
  id         String      @id @default(uuid())
  userId     String      @map("user_id") // who performed the action
  action     AuditAction

  // Target of the action
  targetType String      @map("target_type") // "User", "Person", "FamilyGroup", etc.
  targetId   String      @map("target_id")

  // Additional context (JSON)
  metadata   Json?

  createdAt  DateTime    @default(now()) @map("created_at")

  @@index([userId])
  @@index([targetType, targetId])
  @@index([action])
  @@index([createdAt])
  @@map("audit_logs")
}
```

## Migration Strategy

### Phase 1: Add New Tables (Non-Breaking)
1. Create new enums (Role, MembershipStatus, MembershipType, AuditAction)
2. Create Person table
3. Create UserRole table
4. Create FamilyGroup table
5. Create FamilyMembership table
6. Create AuditLog table
7. Add `personId`, `isActive` to User table (nullable for now)

### Phase 2: Data Migration Script
```typescript
// Migrate existing users to new structure:
// 1. For each User:
//    - Create Person record
//    - Link User.personId to Person
//    - Create UserRole based on old User.role
//    - If parent: create FamilyGroup, add PARENT role
//    - If scout: find parent, add to parent's FamilyGroup, add SCOUT role
//    - If leader: add LEADER role
// 2. Mark all as ACTIVE status
```

### Phase 3: Remove Old Fields (Breaking)
1. Remove `role` field from User
2. Remove `parentId`, `parent`, `scouts` from User
3. Update all queries to use new structure

### Phase 4: Update Code
1. Update RBAC helpers (lib/rbac.ts)
2. Update all queries that use User.role
3. Update all queries that use parent-scout relationship
4. Add audit logging to all write operations

## Questions/Decisions Needed

1. **Person.email uniqueness**: Should Person.email be unique? (Adults might share email with family)
2. **Historical data**: Do we need to preserve the old parent-scout relationships for historical events/RSVPs?
3. **Event relations**: Should Event RSVPs/permissions reference Person or User?
4. **Backward compatibility**: Do we need to support old API endpoints during migration?

## Next Steps
1. ✅ Review and approve schema changes
2. Create Prisma migration files
3. Write data migration script
4. Update RBAC helpers
5. Build roster UI components
6. Write tests
