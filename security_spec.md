# ZoneStream Firestore Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`episode_alerts`, `bookmarks`, `ai_sessions`, `ai_sessions/{sessionId}/messages`) belongs strictly to the verified Firebase Auth user whose `request.auth.uid == userId`.
2. Users cannot self-assign `isPremium: true`, inflate `level` / `exp`, or inject shadow fields on `/users/{userId}`.
3. Subcollection documents (`episode_alerts`, `bookmarks`, `ai_sessions`) cannot be created or accessed unless the parent `/users/{userId}` document exists and its `uid == request.auth.uid` (Master Gate).
4. `AiChatMessage` documents under `/users/{userId}/ai_sessions/{sessionId}/messages/{messageId}` require both parent session existence (`exists(/databases/$(database)/documents/users/$(userId)/ai_sessions/$(sessionId))`) and owner match (`get(...).data.uid == request.auth.uid`).
5. All `createdAt` and `updatedAt` timestamps must equal `request.time` on creation/update and `createdAt` is immutable after creation.
6. All document IDs (`userId`, `alertId`, `bookmarkId`, `sessionId`, `messageId`) must match `^[a-zA-Z0-9_\-]+$` and stay within `<= 128` chars on single-document operations.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Privilege Escalation on Create (`/users/{uid}`)**: `{ uid, email, name, level: 99, exp: 999999, isPremium: true }`
2. **Shadow Field Injection (`/users/{uid}`)**: `{ uid, email, name, level: 1, exp: 0, isPremium: false, role: "founder" }`
3. **Cross-User PII Read (`GET /users/{otherUid}`)**: Authenticated user A reads user B's profile containing email.
4. **Unverified Email Write**: Token with `email_verified: false` attempts to create `/users/{uid}`.
5. **Identity Spoofing on Bookmark (`/users/{uid}/bookmarks/{id}`)**: `{ uid: "victim_uid", mediaId: "a", mediaType: "anime", title: "X", poster: "", createdAt: serverTimestamp(), updatedAt: serverTimestamp() }`
6. **ID Poisoning**: Document ID containing 200+ junk characters or path traversal characters (`../admin`).
7. **Timestamp Forgery on AI Session**: Client supplies `createdAt: Timestamp.fromDate(new Date('2020-01-01'))` instead of `request.time`.
8. **Orphaned AI Message Write**: Creating `/users/{uid}/ai_sessions/nonexistent/messages/m1` when parent session does not exist.
9. **Unauthorized Persona / Model Injection**: Creating an `AiChatSession` with `model: "unauthorized-model"` or `persona: "system-admin"`.
10. **Denial-of-Wallet Oversized Content**: Writing an `AiChatMessage` with `content` > 16,000 characters.
11. **Immutable Field Tampering on Update**: Updating `AiChatSession` to mutate `createdAt` or `uid`.
12. **Blanket Collection Scrape (`LIST /users`)**: Attempting to list `/users` collection or list another user's subcollection without matching `uid == request.auth.uid`.
