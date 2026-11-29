# KHATMA Security Specification (Phase 0)

## 1. Data Invariants
1. A user's private PII (`email`), Mushaf bookmarks, and reading position in `/users/{userId}/private/settings` may ONLY be read or written by `{userId}` with verified email.
2. Every `KhatmaGroup` in `/groups/{groupId}` MUST have `founderId == request.auth.uid` on creation, `totalParts == 30`, `completedParts` in `0..30`, and `memberIds.size() >= 1 && memberIds.size() <= 30`.
3. Non-founders CANNOT join a `private` group directly without founder action; only `public` groups allow self-join into `/groups/{groupId}/members/{request.auth.uid}`.
4. Every `JuzAssignment` in `/groups/{groupId}/assignments/{assignmentId}` belongs to an existing parent `groups/{groupId}` document, has `juz` in `1..30`, and can only be updated by the group founder or an existing group member (when assigned to them or unclaimed).
5. `GroupNotification` records validate `senderId == request.auth.uid`, parent group existence, `founderId` matching the parent group's `founderId`, and bounded `visibleToUids` (`1..30`).
6. All `createdAt` / `updatedAt` timestamps MUST equal `request.time` (server timestamp).

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read/write** on `/users/uid1/private/settings` -> DENIED.
2. **Cross-user PII read** (`uid2` reading `/users/uid1/private/settings`) -> DENIED.
3. **Unverified email write** (`email_verified: false` creating `/groups/g1`) -> DENIED.
4. **Founder spoofing** (`uid2` creating `/groups/g1` with `founderId: "uid1"`) -> DENIED.
5. **Shadow/ghost field injection** (`isVerified: true` added to group create payload) -> DENIED by `hasOnly`.
6. **Client timestamp forgery** (`createdAt: new Date(0)` instead of `serverTimestamp()`) -> DENIED by `request.time`.
7. **ID poisoning** (document ID `../../../evil` or >128 chars) -> DENIED by `isValidId`.
8. **Private group bypass** (`uid2` creating `/groups/privateGrp/members/uid2`) -> DENIED when `privacy == 'private'`.
9. **Self-escalation to founder** (`uid2` creating `/groups/publicGrp/members/uid2` with `role: 'founder'`) -> DENIED.
10. **FounderId mutation on update** (member trying to overwrite `founderId` on `/groups/g1`) -> DENIED.
11. **Oversized array / Denial of Wallet** (`bookmarks` array > 100 or `memberIds` > 30 or string > maxLength) -> DENIED.
12. **Blanket list query scraping** (listing `/groups` without `public` or membership filter, or listing `/groups/g1/notifications` without `request.auth.uid in resource.data.visibleToUids`) -> DENIED.
