# TRAJECT Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. A `cloudSaves/{userId}` document can only be read, created, updated, or deleted by its verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), with `ownerId == request.auth.uid` immutable after creation.
2. No PII (`email`, `phone`, `address`) is ever persisted in `leaderboardEntries/{userId}` or `cloudSaves/{userId}`.
3. Timestamps (`createdAt`, `updatedAt`) must strictly equal `request.time`; `createdAt` is immutable once created.
4. All numeric progress bounds (`coins`, `credits`, `highestUnlockedLevel` 1..500, `totalStars` 0..4500, `seasonTier` 0..12), enum fields, list sizes, and map sizes are enforced synchronously in validation helpers.
5. `leaderboardEntries` list queries validate non-negative `resource.data.totalStars` and valid `resource.data.highestLevel`, preventing unvalidated document dumps, while mutations strictly bind `ownerId` and `affectedKeys()`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated write to `cloudSaves/uid1`.
2. Verified user `uidA` reading `cloudSaves/uidB`.
3. Spoofed `ownerId`: `uidA` writing `cloudSaves/uidA` with `ownerId: "uidB"`.
4. Shadow/ghost field injection (`isAdmin: true`) into `cloudSaves/uidA` or `leaderboardEntries/uidA`.
5. Unverified email write (`email_verified == false`) to `cloudSaves/uidA` or `leaderboardEntries/uidA`.
6. Client-forged timestamp (`updatedAt: "2020-01-01T00:00:00Z"` instead of `request.time`).
7. Modifying immutable `createdAt` or `ownerId` during an update.
8. Oversized ID poisoning (`> 128` chars or invalid symbols) in `{userId}`.
9. Out-of-bounds score manipulation (`totalStars: 999999`, `highestLevel: 999`).
10. Invalid enum injection (`vipPass: "godmode"`).
11. Unbounded list injection (`ownedGear` array size > 10) or `displayName` > 40 chars.
12. `uidA` overwriting or deleting `leaderboardEntries/uidB`.
