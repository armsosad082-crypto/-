/**
 * Adversarial Security Rules Verification Specification ("Dirty Dozen" Matrix)
 * Reference specification matching security_spec.md and firestore.rules.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated Create', path: '/assets/test_1', expect: 'PERMISSION_DENIED' },
  { id: 2, name: 'Identity Spoofing on Create', path: '/assets/test_2', expect: 'PERMISSION_DENIED' },
  { id: 3, name: 'Shadow Field on Create', path: '/assets/test_3', expect: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow Field on Update', path: '/assets/test_4', expect: 'PERMISSION_DENIED' },
  { id: 5, name: 'Unverified Email Admin Spoof', path: '/assets/test_5', expect: 'PERMISSION_DENIED' },
  { id: 6, name: 'Unscoped Collection List Scraping', path: '/assets', expect: 'PERMISSION_DENIED' },
  { id: 7, name: 'Invalid Document ID Poisoning', path: '/assets/bad..id', expect: 'PERMISSION_DENIED' },
  { id: 8, name: 'Oversized Specs Payload (Denial of Wallet)', path: '/assets/test_8', expect: 'PERMISSION_DENIED' },
  { id: 9, name: 'Client Timestamp Forgery', path: '/assets/test_9', expect: 'PERMISSION_DENIED' },
  { id: 10, name: 'Immutable ownerId Mutation', path: '/assets/test_10', expect: 'PERMISSION_DENIED' },
  { id: 11, name: 'Terminal Status Bypass (Non-Admin)', path: '/assets/test_11', expect: 'PERMISSION_DENIED' },
  { id: 12, name: 'Orphaned Subcollection Log Injection', path: '/assets/other_user_asset/logs/log_1', expect: 'PERMISSION_DENIED' },
] as const;
