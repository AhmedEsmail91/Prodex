# Authentication & User Management Architecture

This document records (1) the architecture that existed before the auth refactor, (2) the
problems that were found in it, and (3) the redesigned architecture that replaced it.

---

## 1. Previous architecture (as found)

```
POST /auth/sign-up          -> auth.controller.signup      (local registration, inline logic)
POST /auth/sign-in          -> auth.controller.signin      (local login, inline logic)
POST /auth/sync-auth/sign-up-> firebase.auth.syncAuthUser  (firebase login+registration, inline logic)
POST /auth/sync-auth-user   -> firebase.auth.syncAuthUser  (same controller, NO validation)
POST /auth/verify-otp       -> auth.controller.verifyOTP
POST /auth/resend-otp       -> auth.controller.resend_otp_typed
POST /auth/logout           -> auth.controller.logout
PATCH /auth/switch-mode     -> auth.controller.switch_mode
```

Every flow (local signup, local signin, firebase sync) contained its own copy of:
user lookup/creation, provider linking, OTP generation, OTP sending, JWT signing and
`AccessTokens` session persistence. There was no service layer; the two providers were two
parallel authentication systems that only shared the database models.

### Data model (before)

- `Users` — single `role_id` FK to `Roles`; `email`/`phone` unique **only at the model
  level** (the migration created no unique constraints).
- `UserAuthProviders` — one row per provider (`local`/`firebase`) carrying
  `email_verified`/`phone_verified` flags. The `User` model declared **`hasOne`**
  (`auth_provider`) even though a user can have two provider rows.
- `AccessTokens` — DB session rows (`sid`, `hashed_token`, `active_mode`,
  `active_company_id`, `active_factory_id`, device metadata, `expires_at`, `revoked_at`).
- `Otps` — plain-text 6-digit codes, `type` email/phone, `status` active/inactive, no
  attempts counter.
- `Factories.status` — enum `pending|verified|suspended`; no rejected state, no record of
  document submission or review. `FactoryLegalPapers` table was an unedited scaffold
  (`firstName`, `lastName`, `email` — not even a `factory_id` column).

## 2. Problems found

### Broken functionality (bugs)

| # | Bug | Effect |
|---|-----|--------|
| 1 | `signin` wrote session fields `session_id`/`token_hash`, but the model columns are `sid`/`hashed_token` (both `NOT NULL`) | First login from any new device threw a DB error → login 500s; on reused sessions the stored hash was never updated |
| 2 | `signin` read `session?.session_id` (always `undefined`) | A new `sid` was minted on every login, orphaning the session row it then tried to update |
| 3 | `switch_mode` accessed `user.role.id` without including `role` | Role switch always crashed with 500 |
| 4 | `switch_mode` had no validation and never issued a new token | Arbitrary `mode` strings hit the enum column; the JWT kept the old mode/company/factory claims, so authorization (which reads the token) never actually switched |
| 5 | `Auth.allowedTo` compared permissions against the **raw JSON string** from Redis (`"[\"users:read\"]".includes('user')`) | Permission checks passed on substring matches — both false positives and formats that never match |
| 6 | `Auth.authUser` read `req.auth.userId` — a claim no token ever contained | Middleware always returned 401; effectively dead |
| 7 | Signin tokens used `sub`, signup tokens used `user_id`; `verifyOTP`/`resend_otp`/`logout`/`allowedTo` all read `req.auth.user_id` | Whole endpoint groups worked with one token type and crashed (or 404'd) with the other |
| 8 | `verifiedUserData.js` used `jwt` without importing it; `checkAccessToken.js` was 2 lines long; `apiKey.js` used ESM syntax in a CJS project | Three dead/broken middleware files |
| 9 | `firebase.auth` created `UserProfiles` with `chat_preference`, `signup` with `chat_preferences` (model has `chat_preference`) | Silently dropped attributes |
| 10 | `en/errors.json`, `en/validation.json` (and `ar/` equivalents) were 0-byte files declared as i18next namespaces; dozens of message keys used by controllers (`AUTH.MODE_SWITCHED`, `OTP.RESEND_SUCCESS`, …) didn't exist in any namespace | i18next JSON parse failures and untranslated keys returned to clients |

### Security vulnerabilities

| # | Vulnerability | Detail |
|---|--------------|--------|
| S1 | **Token-type confusion / privilege escalation** — `Auth.Authenticate` verified only the JWT signature. It never checked `typ`, so signup's `otp_verification` token (issued *before any verification*) was accepted by every protected route | An unverified, just-registered account had full API access for the token's lifetime |
| S2 | **Logout didn't invalidate tokens** — sessions had `revoked_at`, but `Authenticate` never consulted the `AccessTokens` table | A "logged out" (or stolen-and-revoked) JWT kept working until its `exp` (7 days) |
| S3 | **Useless token hashing** — the stored `hashed_token` was `bcrypt(fullJwt)`; bcrypt truncates input at 72 bytes, i.e. it hashed only the constant JWT header + start of payload — and the hash was never compared anyway | No session/token binding at all |
| S4 | **No issuer/audience verification** on `jwt.verify` | Tokens minted for other purposes/audiences validated fine |
| S5 | **No DB uniqueness on `Users.email`/`phone`** + check-then-insert pattern | Duplicate accounts under concurrency; firebase + local flows could each create their own user for the same person |
| S6 | **OTPs returned in HTTP responses** (signup, resend, firebase sync) and stored in **plain text**, generated with `Math.random()` on the resend path, with **no attempt limit** | OTP theft from logs/clients; 6-digit codes brute-forceable within their 10-minute window |
| S7 | **Factory approval not enforced** — `switch_mode` and `signin` only checked that a Factory row *exists*; `pending`/`suspended` factories received factory tokens and full factory permissions | The manual review workflow was decorative |
| S8 | **Permission cache never invalidated** (72 h TTL) and keyed only by user | Role/permission changes and mode switches did not take effect for up to 3 days |
| S9 | Public `POST /factory` created **pre-verified users** (`email_verified: true, phone_verified: true`) with no authentication | Anyone could mass-create verified accounts |
| S10 | JWT expiry (7 d) vs session-row expiry (15 min signin / 7 d signup) disagreed | Whichever check existed would be wrong for one flow |

### Architectural issues

- Two complete, divergent auth pipelines (local vs firebase) — every fix had to be made twice.
- `mode` (company/factory) conflated with `role_id` permissions: switching mode never changed
  the permission set, and `signin` *required* `Role.name_en === mode`, so a user with role
  `company` could never authenticate into a factory they own.
- Verification flags lived per-provider while the business rules ("is this person's phone
  verified?") are per-user; with `hasOne` the flags read came from an arbitrary provider row.
- No refresh/rotation/version concept: no way to invalidate all of a user's tokens.

---

## 3. Redesigned architecture

### Principles

1. **Providers differ only at identity verification.** Local password check and Firebase ID
   token check are the *only* provider-specific steps; both call the same
   `completeAuthentication()` pipeline afterwards.
2. **One source of truth per fact.** User-level verification lives on `Users`
   (`email_verified_at`, `phone_verified_at`); provider rows keep only provider-level info.
   Session state lives in `AccessTokens`; authorization state lives in the JWT claims and is
   re-validated against the DB at switch time.
3. **Tokens are sessions.** Every JWT maps to an `AccessTokens` row by `sid`; the middleware
   checks signature **and** session (revocation, expiry, SHA-256 token hash, user status,
   token version). Revoking the row (logout) or bumping `Users.token_version` (global
   revocation) kills tokens immediately.
4. **Roles are a registry.** `roles.service.js` maps role name → eligibility check against
   the current DB state. Adding a role (admin, supplier, …) means adding one entry.

### Service layer (`src/modules/Auth/services/`)

- **`token.service.js`** — sign/verify JWTs (issuer + audience enforced, `typ` enforced),
  issue/rotate/revoke `AccessTokens` sessions, SHA-256 token binding, token-version checks.
  Claims: `sub`/`user_id`, `sid`, `typ`, `provider`, `active_role` (+ legacy `mode`),
  `roles`, `company_id`, `factory_id`, `role_id`, `ver`.
- **`otp.service.js`** — single OTP implementation: `crypto.randomInt` codes, SHA-256-hashed
  at rest, 10-min expiry, max 5 verify attempts, 60-s resend cooldown, one active code per
  (user, type), previous codes invalidated, consumed on success. Codes are only echoed in
  the API response outside production (`NODE_ENV !== 'production'`).
- **`roles.service.js`** — role registry + eligibility:
  - `company`: Company row exists and is not `suspended`.
  - `factory`: Factory row exists, documents submitted (`documents_submitted_at`), status
    `verified`, not suspended/rejected/pending.
  - `admin`: user's `Role.name_en === 'admin'`.
  Used by sign-in, firebase sync **and** switch-role — every activation re-reads the DB.
- **`auth.service.js`** — the shared pipeline `completeAuthentication()`: load user +
  providers + company/factory → check account status → compute outstanding verification →
  either issue OTPs + a `verification`-typ token, or validate the requested role's
  eligibility and issue an access token via `token.service`. Also hosts
  `registerLocalUser()` and `syncFirebaseUser()` (find-or-create + provider linking), both
  of which end in `completeAuthentication()`.

### Flows

- **Local sign-up** → create User/Profile/Provider/(Company|pending Factory) in one
  transaction → shared pipeline → verification token + OTPs. No access token before
  verification.
- **Local sign-in** → password check → shared pipeline (verification enforced, role
  eligibility enforced) → access token.
- **Firebase sync** → Firebase ID token verification → find-or-create by provider UID, then
  email → link provider → shared pipeline (phone OTP still required by our rules even if
  Firebase verified the email) → verification or access token.
- **Verify OTP** → accepts `verification` or `access` tokens → marks user-level
  `*_verified_at` + provider flags → when fully verified, returns a real access token.
- **Switch role** (`PATCH /auth/switch-mode`) → DB eligibility check via the registry →
  rotates the *same* session (new token hash) → returns a **new token**; the old token dies
  immediately (hash mismatch). Permission cache for the session is refreshed.
- **Logout** → revokes the session row; middleware rejects the JWT from then on.

### Authorization

`Auth.Authenticate` = signature + issuer/audience + `typ === 'access'` + session row valid
(not revoked/expired, hash match) + user active + token version match. It attaches
`req.auth` with both new (`active_role`, `roles`, `provider`) and legacy
(`user_id`, `sub`, `mode`, `company_id`, `factory_id`, `role_id`) claims so existing
controllers keep working.

`Auth.allowedTo` / `allowedToAnd` resolve the permission set of the **active role** (Redis
cache `user:{id}:role:{role}:permissions`, 1-h TTL, JSON-parsed, refreshed on switch).
`Auth.requireActiveRole('factory')` gates role-specific routers.

### Factory approval workflow

`Factories` gains `documents_submitted_at`, `reviewed_at`, `rejection_reason` and a
`rejected` status. Existing `verified` factories are backfilled with
`documents_submitted_at = createdAt` so no working account loses access.

- `POST /factory/:id/legal-papers` (owner, authenticated) records `FactoryLegalPapers`
  rows (now with real `factory_id`/`file_id`/`title` columns) and stamps
  `documents_submitted_at`.
- `PATCH /factory/:id/review` (admin only) approves (`verified`) or rejects (`rejected`,
  with reason), stamping `reviewed_at`.
- Factory tokens are only issued (sign-in, sync, switch) when the factory is `verified`
  with documents submitted — pending/rejected/suspended factories get a business error and
  no factory claims.

### Schema changes

Because the project is still pre-production (all databases are disposable), the auth
schema changes are consolidated directly into the original create-table migrations
instead of appended as separate ALTER migrations — recreate the database with
`db:migrate` + `db:seed:all` to pick them up:

- `create-user`: `email_verified_at`, `phone_verified_at`, `token_version`, partial
  unique indexes on `email`/`phone` (`WHERE "deletedAt" IS NULL`).
- `create-otp`: `attempts`.
- `create-factory`: `rejected` enum value + `documents_submitted_at`, `reviewed_at`,
  `rejection_reason`.
- `create-factory-legal-papers`: real columns (`factory_id`, `file_id`, `title`)
  replacing the scaffold fields.
- `create-access-tokens`: indexes on `(sid)` and `(user_id, revoked_at)`.

From the first real deployment onward the migration history must be treated as
append-only: any later schema change gets a NEW migration file.

### Known follow-ups (out of scope here)

- Password change / reset endpoints (were already commented out) still need to be built on
  top of `token_version` (bump on password change).
- `POST /factory` (admin-created factories with emailed initial passwords) now creates
  *unverified* users; the emailed-credentials flow should move behind admin auth + a forced
  password reset.
- Refresh tokens: current design uses a single 7-day access token bound to a revocable
  server-side session, which gives revocation without a refresh flow; short-lived access +
  refresh rotation can be layered onto `token.service` later.
