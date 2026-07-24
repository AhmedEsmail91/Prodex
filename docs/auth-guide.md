# Authentication Guide — API Usage & Scenarios

Practical guide for the refactored authentication system: what changed, how to
register, sign in, verify OTPs, and switch roles — with request/response
examples for every scenario.

> For the architectural background (why it was redesigned, what was broken
> before, service layout), see [`auth-architecture.md`](./auth-architecture.md).

---

## 1. What changed (at a glance)

| Area | Before | Now |
|---|---|---|
| Auth providers | Two separate implementations (local vs Firebase), each with its own user creation, OTP and token code | One shared pipeline; providers differ **only** at identity verification |
| Access tokens | Signature-only check; signup's pre-verification token had full API access; logout didn't invalidate anything | `typ`-checked, issuer/audience-checked, and bound to a DB session by SHA-256 hash — logout, role switch and version bumps kill tokens **immediately** |
| Verification | Per-provider flags read from an arbitrary provider row | User-level `email_verified_at` / `phone_verified_at` are the single source of truth |
| Role switching | Updated a DB row only; JWT kept the old role; always crashed (bug) | DB-validated eligibility → session rotated → **new token returned**; permissions follow the active role |
| Factory access | Any factory record (even `pending`/`suspended`) got factory tokens | Full approval workflow enforced: documents submitted → admin approved (`verified`) → only then factory tokens |
| OTP | Plain-text codes, no attempt limit, codes in every API response | Hashed at rest, 5-attempt lockout, 60s resend cooldown, single-use; codes echoed **only outside production** |
| Sign-in | Required your `Role` to equal the requested mode; broke on new devices (bug) | Any owned+eligible role can be activated; `mode` is optional |

### Token cheat-sheet

Two token types are issued (both JWTs, sent as `Authorization: Bearer <token>`):

| | `typ: "verification"` | `typ: "access"` |
|---|---|---|
| Issued when | Registration, or sign-in while email/phone still unverified | Sign-in / OTP completion / role switch |
| Valid on | `/auth/verify-otp`, `/auth/resend-otp` **only** | All protected routes |
| Lifetime | 15 min (`VERIFICATION_JWT_EXPIRATION`) | 7 days (`JWT_EXPIRATION`), revocable server-side |

Access-token claims you can rely on client-side:

```json
{
  "sub": "<user uuid>",          // also duplicated as user_id
  "sid": "<session uuid>",
  "typ": "access",
  "provider": "local | firebase",
  "active_role": "company | factory | admin | user",
  "roles": ["company", "factory"],   // roles the user OWNS (eligibility re-checked on activation)
  "company_id": "<uuid | null>",     // set when active_role = company
  "factory_id": "<uuid | null>",     // set when active_role = factory
  "ver": 0                            // token version (server-side global revocation)
}
```

`active_role: "user"` is a **privilege-less** state: the account is verified but
no business role is currently eligible (typically a factory awaiting approval).
It can access account-level endpoints (submit legal papers, profile) but no
company/factory APIs.

### Recommended headers on every request

```
Content-Type: application/json
x-platform: web | android | ios        (defaults to web)
x-device-id: <stable device id>        (recommended; keeps one session per device)
Accept-Language: en | ar               (message localization)
```

---

## 2. Registration (local)

`POST /api/auth/sign-up`

```json
{
  "f_name": "Omar", "l_name": "Hassan",
  "email": "omar@example.com",
  "phone": "01012345678",
  "password": "Aa123456!",
  "role": "company",                 // or "factory"
  "industry_id": "<industry uuid>",
  "company_size": "10-50",
  "country": "Egypt",
  "coordinates": "30.0444,31.2357"   // optional
}
```

What happens server-side (single transaction): User + Profile + local auth
provider + Company **or** Factory record are created (a factory starts as
`pending`), then OTPs are issued for email and phone.

**Response `201`** — no access token yet; you get a *verification token*:

```json
{
  "message": "Verification required. ...",
  "verification_required": true,
  "token": "<verification JWT>",
  "pending": { "email": true, "phone": true },
  "otp_sent": { "email": true, "phone": true },
  "user": { "...": "..." },
  "otps": { "email_otp": "123456", "phone_otp": "654321" }   // DEV/TEST ONLY — absent in production
}
```

Duplicate email **or** phone → `409 USER.ALREADY_EXISTS` (also enforced by DB
unique indexes).

---

## 3. OTP verification

`POST /api/auth/verify-otp?type=email` (or `type=phone`)
Header: `Authorization: Bearer <verification token>` — an access token also works.

```json
{ "otp": "123456", "type": "email" }
```

**Partially verified** (e.g. email done, phone pending):

```json
{ "message": "OTP verified successfully", "verified": false, "pending": { "email": false, "phone": true } }
```

**Fully verified** — the shared pipeline completes and returns a real access token:

```json
{
  "message": "OTP verified successfully",
  "verified": true,
  "token": "<access JWT>",
  "active_role": "company",
  "roles": ["company"]
}
```

### OTP rules & errors

| Rule | Value | On violation |
|---|---|---|
| Expiry | 10 min (`OTP_EXPIRE_TIME_MIN`) | `400 OTP.INVALID` |
| Wrong attempts | max 5 per code (`OTP_MAX_ATTEMPTS`) | `429 OTP.TOO_MANY_ATTEMPTS`, code deactivated — even the correct code is rejected afterwards |
| Resend cooldown | 60 s (`OTP_RESEND_COOLDOWN_SEC`), lockout does **not** bypass it | `429 OTP.WAIT_BEFORE_RESEND` |
| Reuse | single-use; one active code per type; new code invalidates the old | `400 OTP.INVALID` |

Resend: `POST /api/auth/resend-otp?type=phone` with the verification (or access)
token. Already-verified type → `400 OTP.EMAIL_ALREADY_VERIFIED` /
`OTP.PHONE_ALREADY_VERIFIED`.

---

## 4. Sign-in (local)

`POST /api/auth/sign-in`

```json
{ "phone": "01012345678", "password": "Aa123456!", "mode": "company" }
```

`mode` is **optional** (`company`, `factory`, `admin`):
- **Provided** → that role's eligibility is validated against the DB; failure is
  a hard error (see §6), no token is issued.
- **Omitted** → the first eligible role is activated (company → factory →
  admin); if none is eligible yet, a privilege-less `user` token is issued.

**Success `200`:**

```json
{ "message": "User logged in successfully", "token": "<access JWT>", "active_role": "company", "roles": ["company"] }
```

**Still unverified** → same `verification_required` response shape as
registration (new verification token + fresh OTPs where the cooldown allows).

**Errors:** wrong phone/password → `401 AUTH.INVALID_CREDENTIALS` (never says
which was wrong) · banned/inactive account → `403 AUTH.ACCOUNT_SUSPENDED`.

Signing in from the same `x-device-id` reuses (rotates) that device's session;
a different device gets its own session.

---

## 5. Sign-in / registration with Firebase

`POST /api/auth/sync-auth/sign-up?mode=company`
Header: `Authorization: Bearer <Firebase ID token>` (from the Firebase SDK)

```json
{ "phone": "01012345678", "country": "Egypt", "role": "company", "industry_id": "<industry uuid>" }
```

Pipeline: Firebase ID token verified → user looked up by **provider UID** first,
then by email (this links a Google/Apple login to an existing local account
automatically) → provider row linked → **same** pipeline as local auth.

Key behaviors:
- Firebase's `email_verified` is honored for the email requirement, but **phone
  OTP is still required by our own rules** — Firebase phone state is not trusted.
- New factory records start `pending`, exactly like local registration.
- A Firebase ID token whose UID doesn't match the already-linked Firebase
  account → `401` (provider spoofing protection).
- Response shape matches §2 when verification is required, §4 when authenticated
  (plus `phone_required: true` if the account still has no phone number).

The legacy path `POST /api/auth/sync-auth-user` is kept and behaves identically.

---

## 6. Role switching

`PATCH /api/auth/switch-mode` — Header: `Authorization: Bearer <access token>`

```json
{ "mode": "factory" }
```

Every switch re-validates the **current database state** (never the JWT):

| Target | Eligibility checked |
|---|---|
| `company` | Company record exists · not suspended |
| `factory` | Factory record exists · legal documents submitted · admin-approved (`verified`) · not suspended/rejected |
| `admin` | User's role is `admin` |

**Success `200`** — a **new token** is returned and the old one is invalidated
immediately (same session, rotated hash). Store the new token; the old one will
get `401` on its next use:

```json
{ "message": "Role switched successfully", "token": "<new access JWT>", "active_role": "factory" }
```

> ⚠️ **Always replace your stored token with the `token` from the response.**
> After a switch to a *different* role, the previous token is dead — replaying
> it returns `401 AUTH.SESSION_SUPERSEDED` ("This token was replaced by a
> newer sign-in or role switch...") on every subsequent request.

**Switching to the role that is already active is a no-op**: eligibility is
still validated against the DB, but the session is *not* rotated and the same
token is returned — nothing gets invalidated. So calling
`switch-mode {"mode":"company"}` twice in a row with the same token is safe.

Permissions are resolved from the *active role*, so they change with the switch
(the per-role permission cache is refreshed).

**Failure cases** (no token issued, active role unchanged):

| Scenario | Response |
|---|---|
| No company record | `404 COMPANY_RECORD_NOT_FOUND` |
| Company suspended | `403 COMPANY_BLOCKED` |
| No factory record | `404 FACTORY_RECORD_NOT_FOUND` |
| Factory documents not submitted | `403 FACTORY.DOCUMENTS_REQUIRED` |
| Factory pending/rejected review | `403 FACTORY_NOT_APPROVED` |
| Factory suspended | `403 FACTORY_BLOCKED` |
| Unknown role name | `400 ROLE.NOT_FOUND` |

---

## 7. Scenario walk-throughs

### A. Company user: register → verify → use the API

1. `POST /auth/sign-up` (`role: "company"`) → `201`, verification token + OTPs.
2. `POST /auth/verify-otp?type=email` → `verified: false`, phone pending.
3. `POST /auth/verify-otp?type=phone` → `verified: true` + **access token**
   with `active_role: "company"` and `company_id` set.
4. Call business APIs with that token.

### B. Factory owner: full lifecycle (the approval workflow)

1. **Register** with `role: "factory"` and verify OTPs as above. The factory is
   `pending`, so the access token comes back with `active_role: "user"` —
   verified identity, zero business privileges.
2. Trying `switch-mode` → `factory`, or signing in with `mode: "factory"`:
   `403 FACTORY.DOCUMENTS_REQUIRED`.
3. **Submit legal documents** (files uploaded via the Files API first):

   `POST /api/factory/{factory_id}/legal-papers` (owner's token)
   ```json
   { "papers": [ { "file_id": "<file uuid>", "title": "Commercial Register" } ] }
   ```
   → factory now has `documents_submitted_at`; still `pending`.
4. `switch-mode` → `factory` now returns `403 FACTORY_NOT_APPROVED` (docs in,
   review pending).
5. **Admin reviews** (admin token required):

   `PATCH /api/factory/{factory_id}/review`
   ```json
   { "action": "approve" }                                  // or
   { "action": "reject", "reason": "Documents unreadable" } // reason required on reject
   ```
   Rejection stores the reason; re-submitting papers later moves the factory
   back to `pending` for a new review.
6. **After approval**, `PATCH /auth/switch-mode {"mode":"factory"}` succeeds:
   new token with `active_role: "factory"` + `factory_id`; the previous token
   is dead. Factory APIs are now open.

### C. User who owns BOTH company and factory

- Sign-in with `mode` omitted → company activates first (`roles:
  ["company","factory"]` in the claims tells the client both exist).
- Switch back and forth with `switch-mode`; each direction re-checks the DB and
  returns a fresh token. A factory that gets suspended later will fail the next
  switch even though the JWT still lists it in `roles`.

### D. Google/Apple user via Firebase

1. Client signs in with Firebase SDK → gets a Firebase ID token.
2. `POST /auth/sync-auth/sign-up?mode=company` with that token (§5).
3. First time: user is created, email typically already verified by Firebase →
   only **phone OTP** is required. Response: `verification_required: true`
   with `pending: { phone: true }` + verification token.
4. `POST /auth/verify-otp?type=phone` → access token, same as everyone else.
5. If the same email already had a local account, the Firebase login is
   **linked** to it — same user id, both providers usable, no duplicate account.

### E. Logout & token invalidation

- `POST /api/auth/logout` revokes the session; the token fails with `401` on
  the very next request (server-side check, not just JWT expiry).
- Role switch invalidates the pre-switch token the same way.
- Compromised account? Bump `Users.token_version` (or call
  `tokenService.revokeAllSessions(user)` in code) — every outstanding token of
  that user dies at once.

### F. OTP brute-force attempt (what an attacker sees)

1. 4 wrong codes → `400 OTP.INVALID` each time.
2. 5th wrong code → `429 OTP.TOO_MANY_ATTEMPTS`; the code is dead.
3. The *correct* code now → `400 OTP.INVALID` (already invalidated).
4. Immediate resend → `429 OTP.WAIT_BEFORE_RESEND` (cooldown counts locked
   codes too). After 60s a new code can be requested.

---

## 8. Error reference

| HTTP | Key | Meaning |
|---|---|---|
| 401 | `AUTH.INVALID_CREDENTIALS` | Wrong phone/password |
| 401 | `AUTH.UNAUTHORIZED` | Missing/forged/revoked/rotated token, wrong token type |
| 401 | `AUTH.TOKEN_EXPIRED` | JWT past its `exp` |
| 403 | `AUTH.ACCOUNT_SUSPENDED` | User status not `active` |
| 403 | `AUTH.ACCESS_DENIED` | Active role/permissions don't allow the route |
| 409 | `USER.ALREADY_EXISTS` | Email or phone already registered |
| 400/403/404 | *(see §6 table)* | Role-switch eligibility failures |
| 400 | `OTP.INVALID` · 429 `OTP.TOO_MANY_ATTEMPTS` · 429 `OTP.WAIT_BEFORE_RESEND` | OTP failures (§3) |

## 9. Configuration (env)

| Variable | Default | Purpose |
|---|---|---|
| `JWT_SECRET_KEY` | — (required, base64) | HMAC signing key |
| `JWT_EXPIRATION` / `JWT_EXPIRATION_NUM` | `7d` / `7` | Access token & session lifetime |
| `VERIFICATION_JWT_EXPIRATION` | `15m` | Verification token lifetime |
| `OTP_EXPIRE_TIME_MIN` | `10` | OTP validity |
| `OTP_MAX_ATTEMPTS` | `5` | Wrong tries before lockout |
| `OTP_RESEND_COOLDOWN_SEC` | `60` | Minimum gap between codes |
| `PERMISSIONS_CACHE_TTL_SEC` | `3600` | Redis TTL for per-role permission cache |
| `NODE_ENV` | — | `production` stops OTP codes appearing in responses |

## 10. Seeded test accounts (dev)

| Account | Credentials | Notes |
|---|---|---|
| Admin | phone `01096466813` / `Qw123456789@#$` | sign in with `mode: "admin"` |
| Factory owners ×3 | `factory.owner1..3@prodex-demo.com`, phones `01011111111/22222222/33333333` / `Password123!@#` | factories pre-approved (demo seeder) |
| Reviewers ×2 | `reviewer1..2@prodex-demo.com` / `Password123!@#` | company-role users |
