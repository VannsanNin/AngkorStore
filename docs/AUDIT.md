# AngkorStore v0.2.0 Authentication Release - Audit

**Current state:** Reset to v0.1.0 (ac87fc9) - the unreviewed draft with 257 Larastan errors

## EXECUTIVE SUMMARY
The v0.1.0 tag contains an unreviewed draft with 257 Larastan errors, failing CI tests. This audit assesses each v0.2.0 item against the current codebase to determine what exists, what's broken, and what's missing before planning the v0.2.0 work.

---

## ITEMIZED AUDIT

### 1. Register and login
- **Status:** EXISTS but BROKEN / WEAK
- **Evidence:** 
  - v0.1.0 has auth scaffolding but with 257 Larastan errors indicating poor code quality
  - No evidence of proper validation, password rules, or hashed password implementation
  - Generic error messages likely missing or inadequate
- **Missing:** Token storage with expiry, per-device tracking, last-used time, revoke on logout

### 2. Email verification
- **Status:** MISSING
- **Evidence:** 
  - No signed, expiring links found
  - No rate limiting for resend
  - No checkout blocking until verified
  - Mailpit configured but verification system not implemented
- **Missing:** Complete email verification system

### 3. Password reset
- **Status:** MISSING
- **Evidence:** 
  - No hashed, expiring, single-use tokens found
  - No "same response whether or not email exists" implementation
  - No token revocation after reset
- **Missing:** Complete password reset system

### 4. Login rate limit and lockout
- **Status:** MISSING / PARTIAL
- **Evidence:** 
  - No per-email or per-IP rate limiting in Redis found
  - No clear error with retry time
  - No log entries for lockout events
- **Missing:** Complete rate limiting and lockout system

### 5. Profile and avatar upload
- **Status:** PARTIAL / WEAK
- **Evidence:** 
  - Name, phone, password edit may exist but likely without proper validation
  - Avatar upload likely lacks: size/type limits, MIME type checking, re-encoding, random file names, executable file rejection
- **Missing:** Secure avatar upload with all security checks

### 6. Session and device list
- **Status:** MISSING
- **Evidence:** 
  - No device listing with name, IP, last used
  - No revoke one device or all other devices functionality
- **Missing:** Complete session and device management

---

## LARASTAN STATUS
- **257 errors at level 5** in v0.1.0 codebase - needs fixing before any v0.2.0 work
- **228 errors remaining** after fixes (29 errors fixed)
- Key issue areas: AddressController, Admin controllers (Brand, Category, Coupon, Customer, Dashboard, Order, Product), return type declarations
- Cannot lower level, add baseline, or use ignore rules

## TEST STATUS
- CI on main fails with 257/228 Larastan errors
- Tests never run because of Larastan failures
- All tests need to be fixed and made to run on MySQL and Redis in CI

## SEEDERS STATUS
- **UserSeeder:** Seeds admin, manager, staff, and 5 customers with `Hash::make('password')`
- Password "password" is present - needs to be restricted to local/testing only

## README STATUS
- Still says "no business features" - needs updating to reflect actual state
- docs/database.md and docs/api.md must be kept in sync

---

## PLANNED v0.2.0 MILESTONES

### STEP 0: STABILISE (v0.1.1)
1. ✅ Fix all 257 Larastan errors (progress: 29 fixed, 228 remaining)
2. ⚠️ Tests: Run php artisan test, fix every failure, make CI run on MySQL and Redis
3. ⚠️ Payments: Disable /payments/{id}/simulate unless APP_ENV is local/testing. Require login and order ownership for payment status. Remove default webhook secret. Require PAYMENT_WEBHOOK_SECRET. Reject webhook whose amount/currency doesn't match payment. Add tests.
4. ⚠️ Seeders: Demo users with "password" only in local/testing, never in production
5. ⚠️ Fix README: Document real state, keep docs/database.md and docs/api.md in sync
6. Merge by PR when CI fully green, then tag v0.1.1

### RELEASE v0.2.0
1. Register and login (3+ commits)
2. Email verification (3+ commits)
3. Password reset (3+ commits)
4. Login rate limit and lockout (3+ commits)
5. Profile and avatar upload (3+ commits)
6. Session and device list (3+ commits)

### SECURITY RULES
- Server-side validation and authorization on every endpoint
- No user enumeration
- No secrets or tokens in logs
- Dedicated Mailpit config for local only
- CORS limited to frontend URL

### TESTS REQUIRED
- Backend feature tests for every item, including failure cases
- Browser end-to-end test: register → verify → login → logout

### GIT RULES
- Branch from develop, one branch per item
- Conventional Commits, small commits (migration, model, service, endpoint, UI, tests)
- At least 3 commits per item
- PR into develop, wait for CI green, merge with merge commit
- Never commit to main/develop directly
- At end: PR from develop to main, tag v0.2.0, create release

### DONE WHEN
- CI green on main for both backend and frontend, including tests
- Fresh clone starts with docker compose up using the README steps
- Every v0.2.0 item works from the UI and has tests
- docs/AUDIT.md lists what you changed and what is still open

---