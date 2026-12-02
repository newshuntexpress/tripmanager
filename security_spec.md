# Security Specification — Saudi Fleet Ledger & Document Backup

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}/profile/{profileId}`, `/users/{userId}/trips/{tripId}`, `/users/{userId}/tripScans/{tripId}`, and `/users/{userId}/dieselLogs/{dieselId}` belongs exclusively to `userId == request.auth.uid` with a verified email (`request.auth.token.email_verified == true`).
2. **No Cross-User Reads or Lists**: Unauthenticated users and other authenticated users cannot `get`, `list`, `create`, `update`, or `delete` another driver's profile, trips, scanned documents, or diesel logs.
3. **Referential & Atomic Integrity**: A `TripScan` document at `/users/{userId}/tripScans/{tripId}` cannot exist without a corresponding `TripRecord` at `/users/{userId}/trips/{tripId}` (checked via `exists` or `existsAfter` for atomic batch creation).
4. **Immutable Ownership & Creation Timestamps**: `ownerId`, `uid`, `id`, `tripId`, and `createdAt` can never be modified on update. `createdAt` and `updatedAt` must equal `request.time`.
5. **Financial Consistency & Handover Integrity**: `tripAmount`, `amountReceived`, `remainingAmount`, `mokhalphaAmount`, and diesel amounts/liters must be non-negative numbers (`>= 0`). `paymentStatus` must be strictly `'paid'` or `'unpaid'`, and diesel `status` must be strictly `'pending'` or `'settled'`. Once a trip is settled (`paymentStatus == 'paid'`) or a diesel entry is settled (`status == 'settled'`), updates to core amounts are blocked unless explicitly reopened via an allowed action. Drivers may independently toggle `deliveryNoteHandedOver` and `handoverDate` (to record delivery note submission to Transport Dept for payment receiving) via an explicit action-gated update branch.
6. **Volumetric Limits**: Every string field has strict `.size()` bounds (`date` strictly 10-char `YYYY-MM-DD`; optional `offLoadingDate` and `handoverDate` either empty or 10-char `YYYY-MM-DD`; `stationOrRoute` 1–120 chars); `imageDataUrl` is capped at `750000` bytes to protect against resource exhaustion. All document IDs match `^[a-zA-Z0-9_\-]+$` and `<= 128` chars.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Trip Create**: `request.auth == null` creating `/users/userA/trips/trip1` -> `PERMISSION_DENIED`.
2. **Cross-Tenant Read/List**: `userB` attempting `get` or `list` on `/users/userA/trips` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: `userA` with `email_verified: false` creating a trip -> `PERMISSION_DENIED`.
4. **Identity Spoofing (ownerId mismatch)**: `userA` writing a trip with `ownerId: "userB"` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: `userA` creating a trip with extra field `isAdmin: true` -> `PERMISSION_DENIED` (blocked by `keys().hasOnly(...)`).
6. **ID Poisoning**: `userA` creating `/users/userA/trips/bad$id!with*invalid` or >128 char ID -> `PERMISSION_DENIED`.
7. **Orphaned Scan Write**: `userA` creating `/users/userA/tripScans/nonexistent` without creating `/users/userA/trips/nonexistent` -> `PERMISSION_DENIED`.
8. **Negative Financial Amount**: `userA` writing `tripAmount: -500` or `remainingAmount: -10` -> `PERMISSION_DENIED`.
9. **Oversized String / Resource Poisoning**: `userA` writing `mokhalphaDetails` with >500 chars or `imageDataUrl` > 600000 chars -> `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: `userA` sending a backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Immutable Field Mutation**: `userA` updating `createdAt` or `ownerId` on an existing trip -> `PERMISSION_DENIED`.
12. **PII Profile Cross-Access / Wrong Profile ID**: `userA` writing `/users/userA/profile/otherId` (only `'info'` allowed) or `userB` reading `/users/userA/profile/info` -> `PERMISSION_DENIED`.
