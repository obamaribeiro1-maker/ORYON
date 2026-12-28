# ORYON — Security Specification (Firestore)

## 1. Data Invariants
1. A user document (`/users/{userId}`) holds private data (`email`, settings, aggregated stats) and may only be read or written by its verified owner (`request.auth.uid == userId`).
2. A public profile (`/publicProfiles/{userId}`) NEVER contains PII (`email`, phone, address), must declare `isPublic: true` for list queries, and can only be created or updated by its owner.
3. Course progress (`/users/{userId}/progress/{courseKey}`), coin ledger entries (`/users/{userId}/coinLedger/{entryId}`), and blocked users (`/users/{userId}/blocked/{blockedUid}`) are strictly owner-scoped. Coin ledger entries are immutable after creation (no update/delete).
4. Notifications (`/users/{userId}/notifications/{notifId}`) can only be read, updated (`read` toggle), or deleted by `userId`. Cross-user creation is strictly restricted to social event types (`friend_request`, `friend_accepted`, `message`, `encouragement`, `friend_studying`) where `senderId == request.auth.uid`.
5. Friendships (`/friendships/{friendshipId}`) require `requesterId == request.auth.uid` on creation with `status: 'pending'`, distinct `userA != userB`, and sorted deterministic ID (`userA_userB`). Only the recipient (`uid != requesterId`) may transition `pending` to `accepted` or `declined`. Terminal state `declined` cannot be flipped directly to `accepted` via update (must delete and re-request).
6. Conversations (`/conversations/{convId}`) and messages (`/conversations/{convId}/messages/{msgId}`) require the caller to be a participant (`userA` or `userB`) on the parent conversation document (Master Gate). Messages cannot be sent if the recipient has blocked the sender or if the friendship is not `accepted`.
7. Message reports (`/messageReports/{reportId}`) are append-only by the authenticated reporter (`reporterId == request.auth.uid`); no client may read or delete reports.
8. Every write validates `request.auth.token.email_verified == true` and all IDs match `^[a-zA-Z0-9_\\-]+$`. Every string has a strict `.size()` limit and every list has a strict `.size()` bound.

## 2. Dirty Dozen Malicious Payloads
1. **Ghost Field Injection on `/users/{uid}`**: Adding `isAdmin: true` on profile update -> Rejected by `hasOnly(...)`.
2. **Identity Spoofing on `/publicProfiles/{otherUid}`**: User A trying to update User B's `totalXp` -> Rejected by `isOwner(userId)`.
3. **PII Leak Attempt**: Reading `/users/{otherUid}` as an authenticated non-owner -> Rejected by `isOwner(userId)`.
4. **Unscoped List Scraping**: Listing `/friendships` without filtering `userA`/`userB == uid` -> Rejected by `allow list`.
5. **Self-Accepting Friend Request**: Requester attempting `update` from `pending` to `accepted` -> Rejected by `request.auth.uid != existing().requesterId`.
6. **Spoofed Badge Notification**: User A creating a `badge` or `reward` notification in User B's inbox -> Rejected by allowed cross-user notification types.
7. **Immutable Coin Ledger Tampering**: User updating or deleting `/users/{uid}/coinLedger/{id}` -> Rejected (`allow update, delete: if false`).
8. **Blocked User Messaging**: Blocked sender creating a message in `/conversations/{convId}/messages` -> Rejected by `!exists(/users/$(recipientId)/blocked/$(uid))`.
9. **Non-Participant Conversation Snooping**: User C reading `/conversations/{a_b}/messages/{m}` -> Rejected by Master Gate `get(conversation)`.
10. **ID Poisoning Attack**: Writing document with 2KB ID containing slashes/spaces -> Rejected by `isValidId(id)`.
11. **Value Poisoning**: Setting `displayName` to a boolean or 10KB string -> Rejected by `isValidPublicProfile`.
12. **Client Timestamp Spoofing**: Submitting forged `createdAt` on `/messageReports` or `/coinLedger` -> Rejected by `incoming().createdAt == request.time`.
