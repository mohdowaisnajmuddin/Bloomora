# Bloomora Firestore Security Specification

## 1. Data Invariants
1. **User Isolation**: Customer profiles in `/users/{userId}` contain PII (email, phone, shipping address) and can only be read or written by the verified account owner (`request.auth.uid == userId && email_verified == true`) or a verified administrator.
2. **No Self-Promotion**: Role documents in `/admins/{adminId}` can only be created, updated, or deleted by existing verified administrators or the bootstrapped owner (`mohdowaisnajmuddin@gmail.com` with `email_verified == true`).
3. **Waitlist Privacy & Deduplication**: `/waitlist/{waitlistId}` uses a 64-char lowercase hex SHA-256 hash of the normalized email as `waitlistId` and requires `emailHash == waitlistId`, `consentAccepted == true`, `status == 'subscribed'`, and `createdAt == request.time`. Only verified administrators can read, list, update, or delete waitlist records.
4. **Manual Order Governance**: `/orders/{orderId}` can only be created, modified, or deleted by verified administrators. Verified customers can read/list only orders where `resource.data.customerUid == request.auth.uid`.
5. **Catalog & Store Settings**: `/products/{productId}` and `/storeSettings/{settingId}` contain zero PII and are publicly readable (`get`), while mutations are restricted to verified administrators with strict schema and bounds validation.
6. **Temporal Integrity**: All `createdAt` fields must equal `request.time` on create and remain immutable on update; all `updatedAt` fields must equal `request.time`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/user123` -> `PERMISSION_DENIED`
2. Authenticated User A reading `/users/userB` -> `PERMISSION_DENIED`
3. Unverified email user creating `/users/userA` -> `PERMISSION_DENIED`
4. User A adding shadow field `isAdmin: true` to `/users/userA` -> `PERMISSION_DENIED`
5. User A creating `/admins/userA` to self-promote -> `PERMISSION_DENIED`
6. Spoofed admin token with `email == 'mohdowaisnajmuddin@gmail.com'` and `email_verified == false` writing `/products/galaxyglow` -> `PERMISSION_DENIED`
7. Unauthenticated visitor listing `/waitlist` to scrape emails -> `PERMISSION_DENIED`
8. Visitor submitting `/waitlist/{id}` with `consentAccepted: false` -> `PERMISSION_DENIED`
9. Visitor submitting `/waitlist/{id}` where `emailHash != id` -> `PERMISSION_DENIED`
10. Customer creating fake paid order in `/orders/order1` -> `PERMISSION_DENIED`
11. Customer A listing `/orders` without `customerUid == uid` filter -> `PERMISSION_DENIED`
12. Path ID poisoning (`1.5KB` string in `{productId}`) -> `PERMISSION_DENIED`
