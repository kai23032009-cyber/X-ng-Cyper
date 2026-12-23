# Security Specification — Xưởng Số

## 1. Data Invariants
1. **Product Catalog (`/products/{productId}`)**: Publicly readable catalog with zero PII. Only verified administrators can create, edit, or delete products. Verified signed-in buyers may strictly decrement `stock` during checkout (`0 <= newStock < oldStock`, delta `<= 99`, only `stock` and `updatedAt` affected).
2. **Customer Orders (`/orders/{orderId}`)**: Contains customer PII (`customerName`, `customerPhone`, `customerEmail`, `shippingAddress`). Strictly readable/listable only by the owning user (`resource.data.userId == request.auth.uid`) or verified administrators. Customer creation forces `status == 'pending'`, `paymentStatus == 'pending'`, `totalAmount == subtotal + shippingFee`, `createdAt == request.time`, `orderDate == request.time`, and `userId == request.auth.uid`.
3. **Terminal State & Status Integrity**: Non-admin order owners may only transition `status` from `'pending'` to `'cancelled'`. Orders in `'completed'` or `'cancelled'` states are locked for non-admins. Only admins may change `paymentStatus` or advance fulfillment status.
4. **Admin RBAC (`/admins/{adminId}`)**: Read-only from client SDK (`allow write: if false`). Admin status requires `request.auth.token.email_verified == true` and either matching bootstrapped email `kai23032009@gmail.com` or existence of `/admins/$(request.auth.uid)`.
5. **Seed Sentinel (`/storeMeta/{metaId}`)**: Strictly admin-only read/write to prevent repeated or unauthorized demo seeding.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on Product Create**: `{ ...validProduct, isVerified: true }` -> Rejected by `hasOnly(...)`.
2. **Self-Assigned Payment Paid on Order Create**: `{ ...validOrder, paymentStatus: 'paid' }` by customer -> Rejected by `incoming().paymentStatus == 'pending'`.
3. **Identity Spoofing on Order Create**: `{ ...validOrder, userId: 'victim_uid' }` -> Rejected by `incoming().userId == request.auth.uid`.
4. **Unverified Admin Email Spoof**: Request with `email: 'kai23032009@gmail.com', email_verified: false` -> Rejected by `isVerifiedUser()`.
5. **Blanket Order List Scraping**: Non-admin query `collection(db, 'orders')` without `where('userId', '==', uid)` -> Rejected by `allow list`.
6. **Negative Price / Stock Tampering**: Customer updating `products` with `{ stock: 9999 }` or `{ stock: -5 }` -> Rejected by `stock < existing().stock && stock >= 0`.
7. **Price Tampering on Checkout**: Customer updating `products` with `{ price: 1000, updatedAt: now }` -> Rejected by `affectedKeys().hasOnly(['stock', 'updatedAt'])`.
8. **Total Mismatch on Order Create**: `{ ...validOrder, subtotal: 500000, shippingFee: 30000, totalAmount: 1000 }` -> Rejected by `totalAmount == subtotal + shippingFee`.
9. **ID Poisoning**: Document path `/products/` with 1500-char ID or invalid characters -> Rejected by `isValidId()`.
10. **Owner Re-opening Cancelled Order**: Customer updating `cancelled` order to `status: 'completed'` -> Rejected by `existing().status == 'pending' && incoming().status == 'cancelled'`.
11. **Backdated Customer Order**: Non-admin creating order with `orderDate` 30 days in past -> Rejected by `incoming().orderDate == request.time`.
12. **Client Admin Escalation**: User writing `/admins/{theirUid}` with `{ role: 'admin' }` -> Rejected by `allow write: if false`.
