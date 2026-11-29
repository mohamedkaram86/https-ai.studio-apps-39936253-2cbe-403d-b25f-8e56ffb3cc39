# KHATMA Firestore Schema

Firestore is document-oriented (NoSQL); there is no relational SQL schema in the Firebase implementation.

## Collections

### `users/{uid}`
`displayName`, `email`, `phone`, `photoUrl`, `createdAt`, `lastSeenAt`, `preferredLocale`, `timezone`, `notificationEnabled`

### `groups/{groupId}`
`name`, `description`, `ownerId`, `privacy` (`private|public`), `frequency` (`daily|weekly|monthly|custom`), `memberCount`, `status`, `createdAt`, `updatedAt`

### `groupMembers/{groupId_uid}`
`groupId`, `userId`, `role` (`owner|moderator|member`), `status` (`active|left|blocked`), `joinedAt`

### `groupInvites/{inviteId}`
`groupId`, `createdBy`, `tokenHash`, `expiresAt`, `maxUses`, `uses`, `revokedAt`, `createdAt`
Do not store raw long-lived invitation secrets in public documents.

### `khatmaRuns/{runId}`
`groupId`, `title`, `frequency`, `startAt`, `endAt`, `timezone`, `status`, `totalParts` (=30), `completedParts`, `createdBy`, `createdAt`, `completedAt`

Subcollection: `khatmaRuns/{runId}/assignments/{assignmentId}`
`juzNumber` (1..30), `userId`, `status` (`pending|in_progress|completed|reassigned`), `assignedAt`, `completedAt`, `reassignedFrom`, `updatedAt`.
Recommended deterministic document ID: `juz_01` ... `juz_30` to enforce one assignment per juz per run.

Subcollection: `khatmaRuns/{runId}/audit/{eventId}`
`actorId`, `action`, `juzNumber`, `oldUserId`, `newUserId`, `createdAt`

### `quranContentVersions/{versionId}`
`version`, `source`, `reviewedBy`, `checksum`, `publishedAt`, `isActive`
Quran text can be bundled in the app for offline use; do not let clients write it.

### `bookmarks/{bookmarkId}`
`userId`, `surahNumber`, `ayahNumber`, `pageNumber`, `createdAt`, `label`

### `readingSessions/{sessionId}`
`userId`, `surahNumber`, `startAyah`, `endAyah`, `startedAt`, `endedAt`, `source` (`personal|group`)

### `messages/{messageId}`
`groupId`, `senderId`, `text`, `createdAt`, `type`
For scale, prefer `groups/{groupId}/messages/{messageId}`.

### `deviceTokens/{uid}/tokens/{tokenId}`
`token`, `platform`, `updatedAt`

## Relationships
- A user belongs to groups through `groupMembers`.
- A group contains multiple khatma runs.
- Each run has exactly 30 assignment documents.
- Each assignment belongs to exactly one user at a time.
- Bookmarks and reading sessions belong to a user.
- Quran content is read-only and versioned.

## Firestore query/index notes
- Query `groupMembers` by `userId + status`.
- Query runs by `groupId + status + startAt`.
- Query assignments by `userId + status`.
- Deploy `firestore.indexes.json`.

## Security architecture
- Use Firebase Auth UID as the identity key.
- Enable App Check before public release.
- Use Firestore Security Rules for document-level access.
- Put group creation, invite redemption, distribution, reassignment, and completion counters in trusted Cloud Functions for production.
- Never trust client-supplied `ownerId`, `role`, `memberCount`, or `completedParts`.
