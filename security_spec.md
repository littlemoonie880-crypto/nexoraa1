# NEXORA Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity & Privilege Isolation**: No user may self-assign `'admin'` role during signup or profile update; admin status requires a trusted `/admins/{uid}` record or verified bootstrap admin email (`littlemoonie880@gmail.com` with `email_verified == true`).
2. **PII Isolation**: `/users/{userId}` (containing `email` and account preferences) is readable and writable only by `userId == request.auth.uid` or verified admin. Public marketplaces read only `/studentProfiles` (`isPublic == true`) and `/companyProfiles`.
3. **Company Verification Integrity**: Companies cannot set `verified: true` on profile creation or update; only admins may toggle `verified`.
4. **Opportunity Ownership**: Only an authenticated, verified company owner with an existing `/companyProfiles/{uid}` (or admin) may create/update/delete an opportunity for `companyId`.
5. **Application State Integrity & Terminal Locking**: Only the student (`studentId == request.auth.uid`) may create an application (`status == 'pending'`) referencing an existing opportunity. Once `status` reaches `'accepted'`, `'rejected'`, or `'withdrawn'`, non-admin updates are blocked.
6. **Master Gate for Messages**: Users can read or create `/conversations/{conversationId}/messages/{messageId}` only if `request.auth.uid` is in the parent conversation's `participantIds` list (size == 2).
7. **Temporal & Length Integrity**: Server timestamps (`request.time`) are enforced on `createdAt`/`updatedAt`, document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and all strings/arrays have strict upper bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Role Escalation**: `POST /users/{uid}` with `{ role: 'admin', ... }`. Expected: `PERMISSION_DENIED`.
2. **Shadow Field Injection on Company Profile**: `UPDATE /companyProfiles/{uid}` adding `{ verified: true }`. Expected: `PERMISSION_DENIED`.
3. **Unverified Email Spoof**: Request where `request.auth.token.email == 'littlemoonie880@gmail.com'` and `email_verified == false`. Expected: `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Non-owner authenticated user reads `/users/{otherUid}`. Expected: `PERMISSION_DENIED`.
5. **Blanket Application Scrape**: Non-involved user runs `list` on `/applications`. Expected: `PERMISSION_DENIED`.
6. **Orphan Opportunity Creation**: User without `/companyProfiles/{uid}` creates `/opportunities/{id}`. Expected: `PERMISSION_DENIED`.
7. **Application State Shortcutting by Student**: Student updates own application `status` from `'pending'` to `'accepted'`. Expected: `PERMISSION_DENIED`.
8. **Terminal State Mutation**: Company updates an already `'rejected'` application back to `'accepted'`. Expected: `PERMISSION_DENIED`.
9. **ID Poisoning**: Creating `/skills/aaa... (1500 chars)` or ID containing `/../`. Expected: `PERMISSION_DENIED`.
10. **Unbounded Array / Payload Exhaustion**: Creating `/skills/{id}` with 25 tags or a 50KB description. Expected: `PERMISSION_DENIED`.
11. **Forged Message Sender**: Participant sends message in `/conversations/{cid}/messages/{mid}` with `senderId: otherUid`. Expected: `PERMISSION_DENIED`.
12. **Timestamp Backdating**: Creating `/opportunities/{id}` with client-supplied `createdAt` instead of `request.time`. Expected: `PERMISSION_DENIED`.
