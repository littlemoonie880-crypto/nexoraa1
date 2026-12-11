/**
 * NEXORA Security Rules Adversarial Test Suite Specification (Phase 0 TDD)
 * Documents the 12 Dirty Dozen assertions enforced by firestore.rules.
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 'DD-01',
    name: 'Self-admin role escalation on /users/{uid}',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Shadow field verified:true injection on /companyProfiles/{uid}',
    collection: 'companyProfiles',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Unverified email spoof matching bootstrap admin email',
    collection: 'industries',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Cross-user PII read on /users/{otherUid}',
    collection: 'users',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Blanket un-scoped list query on /applications',
    collection: 'applications',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Orphan opportunity create without companyProfile',
    collection: 'opportunities',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Student shortcuts own application status to accepted',
    collection: 'applications',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Terminal state mutation on rejected application',
    collection: 'applications',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'ID poisoning exceeding 128 chars or invalid regex',
    collection: 'skills',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Array overflow (>8 tags) on /skills/{id}',
    collection: 'skills',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Forged senderId in conversation message subcollection',
    collection: 'conversations/c1/messages',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Client-supplied backdated timestamp on /opportunities/{id}',
    collection: 'opportunities',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
] as const;
