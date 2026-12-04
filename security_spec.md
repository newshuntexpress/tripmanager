# Security Specification — Saudi Fleet Ledger, Document Backup & Admin Console

## 1. Data Invariants
1. **Strict Ownership & Admin Tier**:
   - Every document under `/users/{userId}/profile/{profileId}`, `/users/{userId}/trips/{tripId}`, `/users/{userId}/tripScans/{tripId}`, and `/users/{userId}/dieselLogs/{dieselId}` belongs to `userId == request.auth.uid` with `request.auth.token.email_verified == true`.
   - Verified Admins (`isAdmin()` — bootstrapped email `munna.yadav1977@gmail.com` with `email_verified == true` OR verified user whose UID exists in `/admins/{uid}`) may inspect, edit, or delete records across all users and manage global site configuration.
2. **No Cross-User Reads or Lists for Regular Users**:
   - Unauthenticated users and non-admin drivers cannot `get`, `list`, `create`, `update`, or `delete` another driver's profile, trips, scanned documents, diesel logs, or `/admins`.
   - Collection-group list rules (`/{path=**}/profile/...`, `/{path=**}/trips/...`, `/{path=**}/dieselLogs/...`) are strictly gated to `isAdmin()`.
3. **Referential & Atomic Integrity**:
   - A `TripScan` document at `/users/{userId}/tripScans/{tripId}` cannot exist without a corresponding `TripRecord` at `/users/{userId}/trips/{tripId}` (checked via `exists` or `existsAfter` for atomic batch creation).
4. **Immutable Ownership & Creation Timestamps**:
   - `ownerId`, `uid`, `id`, `tripId`, and `createdAt` can never be modified on update. `createdAt` and `updatedAt` must equal `request.time`.
5. **Global Website Control Isolation**:
   - `/siteConfig/global` and `/sitePages/{pageId}` allow single-document `get` (strictly keyed to `'global'` or valid page IDs) so public branding, maintenance notices, and CMS page content load for visitors, while all `create`, `update`, and `delete` operations require `isAdmin()` plus schema validation.
6. **Volumetric Limits**:
   - Every string field has strict `.size()` bounds; enum fields (`tripScope`, `paymentStatus`, `paymentMethod`, `status`) are strictly allowlisted; arrays (`hiddenFooterPages`) are bounded (`<= 6`) and allowlisted via `.hasOnly(...)`; all document IDs match `^[a-zA-Z0-9_\-]+$` and `<= 128` chars.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Trip Create**: `request.auth == null` creating `/users/userA/trips/trip1` -> `PERMISSION_DENIED`.
2. **Cross-Tenant Read/List**: non-admin `userB` attempting `get` or `list` on `/users/userA/trips` or collection-group `trips` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: attacker with email `munna.yadav1977@gmail.com` and `email_verified: false` writing `/siteConfig/global` -> `PERMISSION_DENIED`.
4. **Privilege Escalation Self-Admin Write**: regular user writing `/admins/{theirUid}` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: `userA` creating a trip or config with extra field `isAdmin: true` -> `PERMISSION_DENIED` (blocked by `keys().hasOnly(...)`).
6. **ID Poisoning**: `userA` creating `/users/userA/trips/bad$id!with*invalid` or >128 char ID -> `PERMISSION_DENIED`.
7. **Orphaned Scan Write**: `userA` creating `/users/userA/tripScans/nonexistent` without creating `/users/userA/trips/nonexistent` -> `PERMISSION_DENIED`.
8. **Negative Financial Amount**: `userA` writing `tripAmount: -500` or `remainingAmount: -10` -> `PERMISSION_DENIED`.
9. **Oversized String / Resource Poisoning**: writing `bodyText` > 15000 chars or `imageDataUrl` > 750000 chars -> `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: sending a backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Non-Admin SiteConfig / SitePage Mutation**: regular signed-in driver attempting to update `/siteConfig/global` or `/sitePages/about` -> `PERMISSION_DENIED`.
12. **PII Profile Cross-Access / Wrong Profile ID**: `userA` writing `/users/userA/profile/otherId` or non-admin `userB` reading `/users/userA/profile/info` -> `PERMISSION_DENIED`.
