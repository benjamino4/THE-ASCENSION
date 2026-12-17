# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Default-Deny Baseline**: Every path not explicitly matched is denied via `match /{document=**} { allow read, write: if false; }`.
2. **Verified Identity & Ownership**:
   - `/users/{userId}` can only be read, created, updated, or deleted by the authenticated, email-verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) or an `isAdmin()`.
   - `/users/{userId}/private/{docId}` enforces the Master Gate (`exists(/databases/$(database)/documents/users/$(userId))`) and is restricted strictly to `isOwner(userId)` (with `email_verified == true`) or `isAdmin()`.
   - `/leaderboard/{entryId}` is readable (`get`, `list`) only when signed in with `isValidLeaderboardEntry(resource.data)` constraints, and writable only when `entryId == request.auth.uid && incoming().uid == request.auth.uid && isEmailVerified()`.
   - `/admins/{adminUid}` is readable/writable only by verified administrators; regular users can never self-assign `'admin'` or modify `role` on `/users/{userId}`.
3. **Strict Shape & Size Bounds**:
   - Every document ID path variable (`userId`, `docId`, `entryId`, `adminUid`) must satisfy `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `size() <= 128`).
   - Every string field has strict `.size()` bounds synchronized verbatim with `firebase-blueprint.json`.
   - Every create checks `hasAll(...) && hasOnly(...)`, forbidding ghost/shadow fields.
   - Every update calls `isValid[Entity](incoming())`, verifies immutable fields (`uid`, `role`, `createdAt`), uses `affectedKeys().hasOnly(...)` action branches, and enforces `incoming().updatedAt == request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Create `/users/u1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Create `/users/u1` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Cross-Tenant Profile Read**: User `u2` reads `/users/u1` -> `PERMISSION_DENIED`.
4. **PII Leak Attempt**: User `u2` reads `/users/u1/private/info` -> `PERMISSION_DENIED`.
5. **Identity Spoofing**: User `u2` creates `/users/u2` with `uid: "u1"` -> `PERMISSION_DENIED`.
6. **Privilege Escalation (Self-Assigned Role)**: User `u1` creates `/users/u1` with `role: "admin"` -> `PERMISSION_DENIED`.
7. **Shadow / Ghost Field Injection**: User `u1` sends `isAdmin: true` or `freeCoins: 99999` on `/users/u1` -> `PERMISSION_DENIED`.
8. **Admin RBAC Self-Grant**: Non-admin user `u1` creates `/admins/u1` -> `PERMISSION_DENIED`.
9. **Path ID Poisoning**: Request path `/users/bad$id_over_128_chars...` -> `PERMISSION_DENIED`.
10. **Forged Timestamp**: Client submits `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Immutable Field Tampering**: User `u1` attempts to mutate `createdAt`, `uid`, or `role` during `update` -> `PERMISSION_DENIED`.
12. **Leaderboard Cross-User Poisoning**: User `u2` writes `/leaderboard/u1` or injects `email` PII onto `/leaderboard/u2` -> `PERMISSION_DENIED`.
