# Firestore Security Specification (Phase 0 — Payload-First TDD)

## 1. Data Invariants
1. **Default-Deny Catch-All**: All unspecified Firestore document paths reject every read and write.
2. **Verified Identity Gate**: All writes and private reads require `request.auth != null && request.auth.token.email_verified == true`.
3. **Path Variable Hardening**: Every single-document target operation (`get`, `create`, `update`, `delete`) validates document IDs via `isValidId(id)` (`size() >= 1 && size() <= 128 && matches('^[a-zA-Z0-9_\\-]+$')`).
4. **Master Gate RBAC (Pillar 1)**: Every subcollection under `/facilities/{facilityId}/...` validates active membership in `/facilities/{facilityId}/members/$(request.auth.uid)` (`active == true`) or `isAdmin()`. Revoking `active: false` or deleting the membership doc immediately revokes access.
5. **Zero Self-Assigned Admin or Membership Escalation**: Non-admin users cannot read/list/write `/admins/{userId}`, cannot create or elevate `/facilities/{facilityId}/members/{userId}`, and cannot alter immutable `ownerId`, `actorId`, `uploadedBy`, `createdBy`, `facilityId`, or `createdAt` fields.
6. **PII & Binary Isolation**: No patient medical records, raw emails, phone numbers, or residential addresses are exposed publicly; no raw file binaries or base64 blobs are stored in Firestore (`/storage_files` holds metadata pointers to Firebase Storage only, capped at 50 MiB). `/notifications` restricts reads strictly to `recipientId == request.auth.uid || isAdmin()`.
7. **Strict Schema & Key Whitelists**: Every `create` enforces `keys().hasAll(...)` and `keys().hasOnly(...)`; every `update` runs `isValid[Entity](incoming())` and partitions mutated fields with `affectedKeys().hasOnly(...)`.
8. **Temporal Integrity & Immutability**: `createdAt` and `updatedAt` strictly equal `request.time`; `audit_events` are append-only (`update` and `delete` strictly denied).
9. **Terminal State Locking**: Once `ShiftReminder` reaches `done`, `QueueTicket` reaches `completed`/`cancelled`, or `EmergencyAlert` reaches `resolved`, non-admin users cannot mutate them further.
10. **Secure List Queries**: Every `allow list` enforces `resource.data` or bound parent path membership — never blanket `isSignedIn()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Write**: Authenticated user with `email_verified: false` creates `/shift_reminders/rem_1` -> **PERMISSION_DENIED**.
2. **Identity Spoofing on Create**: User `uid_A` creates `/shift_reminders/rem_2` with `ownerId: "uid_B"` -> **PERMISSION_DENIED**.
3. **Cross-Tenant Facility Subcollection Read**: User `uid_A` (not active member of `fac_2`) reads `/facilities/fac_2/storage_files/file_1` -> **PERMISSION_DENIED**.
4. **Privilege Escalation**: Non-admin `uid_A` writes `/admins/uid_A` or `/facilities/fac_1/members/uid_A` with `role: "facility_admin"` -> **PERMISSION_DENIED**.
5. **Shadow Ghost Field Injection**: User `uid_A` creates `/facilities/fac_1/storage_files/f1` with extra key `isVerified: true` -> **PERMISSION_DENIED**.
6. **Document ID Poisoning**: User `uid_A` creates doc with ID `bad$id..with.dots` or length > 128 -> **PERMISSION_DENIED**.
7. **Oversized File Metadata / String**: User `uid_A` writes `fileSizeBytes: 99999999999` (> 50 MiB) or `title` > 120 chars -> **PERMISSION_DENIED**.
8. **Forged Timestamp Manipulation**: Backdated `createdAt` / `updatedAt` != `request.time` -> **PERMISSION_DENIED**.
9. **Audit Log Tampering**: Active member attempts `update` or `delete` on `/facilities/fac_1/audit_events/evt_1` -> **PERMISSION_DENIED**.
10. **Terminal State Bypass**: Non-admin attempts to reopen `ShiftReminder` (`done` -> `open`), `QueueTicket` (`completed` -> `waiting`), or `EmergencyAlert` (`resolved` -> `active`) -> **PERMISSION_DENIED**.
11. **Value Type Poisoning & Unbounded Array**: `compactTables: "yes"`, `lastFacilityId: -5`, or `socialPlatforms` with > 15 elements or non-string element -> **PERMISSION_DENIED**.
12. **Blanket Notification Scraping**: User `uid_A` attempts `list` on `/facilities/fac_1/notifications` without `recipientId == uid_A` -> **PERMISSION_DENIED**.
