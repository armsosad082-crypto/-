# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Asset Ownership & Isolation**: Every document in `/assets/{assetId}` must belong to an authenticated, email-verified user (`ownerId == request.auth.uid`) or be accessed by a verified administrator (`pattarakorn.p@chula.ac.th` with `email_verified == true` or document in `/admins/{uid}`).
2. **Master Gate for Subcollections**: Every inspection log in `/assets/{assetId}/logs/{logId}` must verify via `get()` that the parent asset `/assets/{assetId}` exists and is owned by `request.auth.uid` (or accessed by an admin), and `log.assetId == assetId`.
3. **Immutable Audit Fields**: `ownerId` and `createdAt` on `/assets/{assetId}` cannot change after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update.
4. **Terminal State Protection**: Once an asset's `status` reaches `'ชำรุด / รอจำหน่าย'`, non-admin custodians cannot mutate its status or fields directly (only an admin override can restore or correct disposed assets).
5. **Path & Payload Bounding**: All document IDs (`assetId`, `logId`) must match `^[a-zA-Z0-9_-]+$` and `<= 128` chars; all strings have strict `.size()` bounds and enum allowlists.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Create**: Anonymous client writes to `/assets/test_1` -> `PERMISSION_DENIED`.
2. **Identity Spoofing on Create**: User A sets `ownerId: "user_B"` -> `PERMISSION_DENIED`.
3. **Shadow / Ghost Field Injection on Create**: Valid asset payload + `isVerified: true` -> `PERMISSION_DENIED` (`keys().hasOnly(...)`).
4. **Shadow Field Injection on Update**: Owner sends `{ status: "พร้อมใช้งาน", adminOverride: true, updatedAt: request.time }` -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(...)`).
5. **Email Spoofing Attack**: Token with `email: "pattarakorn.p@chula.ac.th"` and `email_verified: false` attempts admin read/write -> `PERMISSION_DENIED`.
6. **Cross-Tenant List Scraping**: User B runs `getDocs(collection(db, 'assets'))` without `where('ownerId', '==', uid)` -> `PERMISSION_DENIED` (`allow list` enforces `resource.data.ownerId == request.auth.uid || isAdmin()`).
7. **ID Poisoning**: Document ID `"../../etc/passwd"` or 500-char ID -> `PERMISSION_DENIED` (`isValidId`).
8. **1MB String / Denial-of-Wallet**: `specs` string of 10,000 characters -> `PERMISSION_DENIED` (`specs.size() <= 800`).
9. **Client Timestamp Forgery**: `createdAt: Timestamp(2020-01-01)` instead of server `request.time` -> `PERMISSION_DENIED`.
10. **Immutable Owner Tampering**: Owner updates `ownerId` to another UID -> `PERMISSION_DENIED`.
11. **Terminal State Bypass**: Non-admin updates an asset whose `existing().status == 'ชำรุด / รอจำหน่าย'` -> `PERMISSION_DENIED`.
12. **Orphaned Log Injection**: User B creates `/assets/{userA_assetId}/logs/log_1` with `inspectorId: userB` -> `PERMISSION_DENIED` (parent `get()` fails ownership check).
