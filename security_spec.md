# Security Specification — SorSu Bulan Boarding House Finder

## 1. Data Invariants
1. **PII Isolation**: User email addresses and personal phone numbers are isolated in `/users/{userId}/private/contact` and readable only by `userId` or a verified admin.
2. **No Self-Assigned Admin**: Users may only register with `role` in `['student', 'owner']`. Admin privileges are verified strictly via `/admins/{uid}` or verified admin email (`request.auth.token.email_verified == true`).
3. **Owner-Bound Listings & Rooms**: A `boardingHouse` document must have `ownerId == request.auth.uid` on creation (unless created by Admin during starter seeding). A `room` or `housePhoto` cannot exist without an existing parent `boardingHouse` owned by `request.auth.uid` (Master Gate `get()`).
4. **Admin-Only Listing Approval**: Owners submit listings with `status == 'pending'`. Only an Admin can transition `status` to `'approved'` or `'rejected'`.
5. **Reservation Integrity**: A reservation can only be created by the authenticated student (`studentId == request.auth.uid`) for an existing `roomId` and `boardingHouseId` with `status == 'pending'` and `ownerId` matching the room's `ownerId`. Terminal states (`rejected`, `cancelled`) are locked against further non-admin status transitions.
6. **Immutable Ownership & Timestamps**: `ownerId`, `studentId`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
7. **Admin Access Request Workflow**: Non-primary admins cannot write to `/admins/{uid}` or set `role: 'admin'` on `/users/{uid}`. Instead, verified users may create a single `'pending'` request in `/adminRequests/{uid}` with `email == request.auth.token.email`; only an existing verified admin can approve or reject it and create the corresponding `/admins/{uid}` record.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Escalation**: `POST /users/{uid}` with `{ role: "admin" }` -> Denied by role enum `['student', 'owner']`.
2. **PII Scraping**: `GET /users/{otherUid}/private/contact` by non-owner student -> Denied by `isOwner(userId) || isAdmin()`.
3. **Blanket User List**: `LIST /users` by non-admin -> Denied by `allow list: if isAdmin()`.
4. **Shadow Field Injection on Listing**: `POST /boardingHouses/{id}` with extra field `{ isFeatured: true }` -> Denied by `keys().hasOnly(...)`.
5. **Self-Approved Listing**: Owner creates `/boardingHouses/{id}` with `{ status: "approved" }` -> Denied (`status == 'pending'` required for non-admin create).
6. **Owner Spoofing**: Attacker creates `/boardingHouses/{id}` with `ownerId: "victimUid"` -> Denied (`ownerId == request.auth.uid`).
7. **Orphan Room Creation**: Owner creates `/rooms/{roomId}` with nonexistent `boardingHouseId: "fake123"` -> Denied by `exists()` / `get()` Master Gate.
8. **Cross-Owner Room Hijack**: Owner B attempts to add a room to Owner A's `boardingHouseId` -> Denied by parent `get().data.ownerId == request.auth.uid`.
9. **Reservation Status Skip**: Student updates `/reservations/{id}` to `{ status: "approved" }` -> Denied (only room `ownerId` or `isAdmin()` can approve/reject).
10. **Terminal State Reopen**: Owner attempts to change `/reservations/{id}` from `rejected` back to `pending` -> Denied by terminal state lock.
11. **ID Poisoning**: Create `/boardingHouses/{200-char-invalid-id}` -> Denied by `isValidId()`.
12. **Unverified Email Write / Timestamp Forgery**: Write with `email_verified: false` or `createdAt: "2020-01-01"` -> Denied by `isVerifiedUser()` and `createdAt == request.time`.
