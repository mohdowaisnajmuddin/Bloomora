/**
 * Security Rules Verification Suite (Dirty Dozen Adversarial Payloads)
 * Designed for @firebase/rules-unit-testing with Firestore Emulator.
 */
export interface DirtyDozenCase {
  id: string;
  description: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    description: 'Unauthenticated read of /users/user123',
    collectionPath: 'users/user123',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Authenticated User A reading /users/userB',
    collectionPath: 'users/userB',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Unverified email user creating /users/userA',
    collectionPath: 'users/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'User A injecting shadow field isAdmin: true into /users/userA',
    collectionPath: 'users/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'User A creating /admins/userA for privilege escalation',
    collectionPath: 'admins/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Spoofed admin email with email_verified: false writing /products/galaxyglow',
    collectionPath: 'products/galaxyglow',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Unauthenticated visitor listing /waitlist collection',
    collectionPath: 'waitlist',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Visitor submitting /waitlist entry with consentAccepted: false',
    collectionPath: 'waitlist/0000000000000000000000000000000000000000000000000000000000000000',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Visitor submitting /waitlist entry where emailHash !== document ID',
    collectionPath: 'waitlist/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Customer attempting to create an order directly in /orders',
    collectionPath: 'orders/order_fake_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Customer attempting unfiltered list query on /orders',
    collectionPath: 'orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Path ID poisoning using oversized document ID on /products',
    collectionPath: `products/${'a'.repeat(512)}`,
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
];
