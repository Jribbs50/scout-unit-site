# Roster API Endpoints

## Authorization Summary
- 🟢 **Public**: No authentication required
- 🔵 **Member**: Any authenticated user (PARENT, SCOUT, LEADER, ADMIN_LEADER)
- 🟡 **Leader**: LEADER or ADMIN_LEADER roles
- 🔴 **Admin**: ADMIN_LEADER role only

---

## Roster Endpoints

### GET /api/roster
**Authorization**: 🔵 Member (behavior varies by role)

Get roster data based on user role:
- **Leaders/Admin**: Returns all families with members
- **Parents/Scouts**: Returns only their own family

**Response**:
```json
{
  "families": [
    {
      "id": "uuid",
      "name": "Smith Family",
      "primaryLastName": "Smith",
      "members": [
        {
          "id": "uuid",
          "type": "ADULT" | "SCOUT",
          "person": {
            "id": "uuid",
            "firstName": "John",
            "lastName": "Smith",
            "email": "john@example.com",
            "phone": "555-1234",
            "dateOfBirth": "2010-01-01",
            "isActive": true
          },
          "user": {
            "id": "uuid",
            "email": "john@example.com",
            "isActive": true,
            "roles": ["PARENT"]
          }
        }
      ]
    }
  ],
  "canEdit": false
}
```

---

### GET /api/roster/[familyId]
**Authorization**: 🔵 Member (with family access check)

Get specific family details.
- **Leaders/Admin**: Can view any family
- **Parents/Scouts**: Can only view their own family

**Response**: Same as single family object from GET /api/roster

---

### POST /api/roster/scout
**Authorization**: 🔴 Admin

Create a new scout (Person record only, no User account).

**Request Body**:
```json
{
  "firstName": "Bobby",
  "lastName": "Scout",
  "dateOfBirth": "2012-05-15",
  "phone": "555-9876",
  "email": "",
  "familyGroupId": "uuid" // optional
}
```

**Response**:
```json
{
  "scout": {
    "id": "uuid",
    "firstName": "Bobby",
    "lastName": "Scout",
    "dateOfBirth": "2012-05-15",
    "phone": "555-9876",
    "email": null,
    "isActive": true
  },
  "membership": {...}, // if familyGroupId provided
  "message": "Scout created successfully"
}
```

**Duplicate Detection**: Returns 409 if scout with same first+last+DOB exists.

---

### POST /api/roster/family
**Authorization**: 🔴 Admin

Create a new family group.

**Request Body**:
```json
{
  "name": "Johnson Family",
  "primaryLastName": "Johnson"
}
```

**Response**:
```json
{
  "family": {
    "id": "uuid",
    "name": "Johnson Family",
    "primaryLastName": "Johnson"
  },
  "message": "Family group created successfully"
}
```

---

### PUT /api/roster/family/[familyId]
**Authorization**: 🔴 Admin

Update family group details.

**Request Body**:
```json
{
  "name": "Johnson-Smith Family",
  "primaryLastName": "Johnson"
}
```

**Response**: Same as POST /api/roster/family

---

### DELETE /api/roster/family/[familyId]
**Authorization**: 🔴 Admin

Delete a family group (only if no members).

**Response**:
```json
{
  "message": "Family group deleted successfully"
}
```

---

### POST /api/roster/membership
**Authorization**: 🔴 Admin

Add a person to a family group.

**Request Body**:
```json
{
  "familyGroupId": "uuid",
  "personId": "uuid",
  "type": "ADULT" | "SCOUT"
}
```

**Response**:
```json
{
  "membership": {...},
  "message": "Person added to family successfully"
}
```

---

### DELETE /api/roster/membership/[membershipId]
**Authorization**: 🔴 Admin

Remove a person from a family (soft delete - deactivates membership).

**Response**:
```json
{
  "message": "Person removed from family successfully"
}
```

---

### POST /api/roster/invite
**Authorization**: 🔴 Admin

Send invitation to an adult to join a family.

**Request Body**:
```json
{
  "email": "newparent@example.com",
  "firstName": "Jane",
  "lastName": "Doe",
  "familyGroupId": "uuid",
  "phone": "555-4321"
}
```

**Response**:
```json
{
  "person": {...},
  "membership": {...},
  "inviteUrl": "https://example.com/join?token=abc123...",
  "message": "Invitation sent successfully"
}
```

**Email Validation**: Returns 400 if email already in use.

---

### POST /api/roster/deactivate
**Authorization**: 🔴 Admin

Deactivate a user or person (removes login access, keeps data).

**Request Body**:
```json
{
  "userId": "uuid",  // optional
  "personId": "uuid" // optional
}
```

At least one of `userId` or `personId` must be provided.

**Response**:
```json
{
  "message": "Deactivated successfully"
}
```

---

## Role Management Endpoints

### GET /api/roles
**Authorization**: 🔴 Admin

Get all users with their roles.

**Response**:
```json
{
  "users": [
    {
      "id": "uuid",
      "email": "user@example.com",
      "displayName": "John Smith",
      "isActive": true,
      "person": {
        "id": "uuid",
        "firstName": "John",
        "lastName": "Smith",
        "phone": "555-1234"
      },
      "roles": [
        {
          "id": "uuid",
          "role": "PARENT",
          "grantedAt": "2024-01-01T00:00:00Z",
          "grantedBy": "uuid"
        }
      ]
    }
  ]
}
```

---

### POST /api/roles/grant
**Authorization**: 🔴 Admin

Grant a role to a user.

**Request Body**:
```json
{
  "userId": "uuid",
  "role": "PARENT" | "SCOUT" | "LEADER" | "ADMIN_LEADER"
}
```

**Response**:
```json
{
  "userRole": {...},
  "message": "Role PARENT granted successfully"
}
```

**Validation**: Returns 400 if user already has the role.

---

### POST /api/roles/revoke
**Authorization**: 🔴 Admin

Revoke a role from a user.

**Request Body**:
```json
{
  "userId": "uuid",
  "role": "PARENT" | "SCOUT" | "LEADER" | "ADMIN_LEADER"
}
```

**Response**:
```json
{
  "message": "Role PARENT revoked successfully"
}
```

**Protections**:
- Cannot revoke your own ADMIN_LEADER role
- Cannot revoke a user's last role (must have at least one)

---

## Error Responses

All endpoints return consistent error responses:

### 401 Unauthorized
```json
{
  "error": "Unauthorized"
}
```

### 403 Forbidden
```json
{
  "error": "Forbidden - Admin access required"
}
```

### 404 Not Found
```json
{
  "error": "User not found"
}
```

### 400 Bad Request
```json
{
  "error": "Validation failed",
  "details": [...]
}
```

### 409 Conflict (Duplicate)
```json
{
  "error": "Possible duplicate",
  "message": "A scout with the same name and date of birth already exists",
  "duplicates": [...]
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error"
}
```

---

## Audit Logging

All write operations (POST, PUT, DELETE) create audit log entries with:
- `userId`: Who performed the action
- `action`: Type of action (PERSON_CREATED, ROLE_GRANTED, etc.)
- `targetType`: What was modified (User, Person, FamilyGroup, etc.)
- `targetId`: ID of the modified entity
- `metadata`: Additional context (JSON)

Audit logs can be viewed via the admin UI (to be implemented).
