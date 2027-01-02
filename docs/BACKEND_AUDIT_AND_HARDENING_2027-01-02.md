# Sattva — Backend Audit & Production Hardening (`2027-01-02`)

**Scope:** `services/api/app`, `services/ai/app`, `services/tts/app`, `services/ingest/app`  
**Status:** 10 Concrete Issues Identified · 6 Resolved in This Pass · 4 Queued for Next Sprint  
**Taxonomy:** `docs/BACKEND_AUDIT_AND_HARDENING_2027-01-02.md` (companion to `01-ARCHITECTURE.md` & `08-ENVIRONMENT-AND-SECRETS.md`)

---

## Executive Summary

| ID | Severity | Category | Status | Location |
| --- | --- | --- | --- | --- |
| `SAT-01` | P0 | Duplicate Code / Shadowing | **Fixed** | `services/api/app/application/user_service.py` |
| `SAT-02` | P0 | Auth / Account Safety | **Fixed** | `services/api/app/presentation/routers/user.py:231` |
| `SAT-03` | P0 | OTP Brute-Force / Timing | **Fixed** | `services/api/app/application/user_service.py` |
| `SAT-04` | P0 | Session / Token Revocation | Open (Backlog) | `services/api/app/core/security.py:79-94` |
| `SAT-05` | P1 | Media Proxy Path Safety | **Fixed** | `services/api/app/presentation/routers/content.py:116` |
| `SAT-06` | P1 | Unauth Mutation Endpoint | Open (Backlog) | `services/ai/app/main.py:139-149` |
| `SAT-07` | P1 | Rate Limiter Memory Leak | **Fixed** | `services/ai/app/main.py:66` |
| `SAT-08` | P1 | OAuth Audience Fail-Open | **Fixed** | `services/api/app/application/user_service.py:115` |
| `SAT-09` | P1 | Guest Merge Data Loss | Partial (`auth_provider == "guest"` guarded) | `services/api/app/application/user_service.py` |
| `SAT-10` | P2 | Multi-Worker Job History / Role Claim | Open (Backlog) | `services/api/app/application/ingestion_service.py` |

---

## Detailed Findings & Remediation

### `SAT-01` · P0 · Duplicate `verify_google_oauth` Method Shadowing
- **Issue:** `verify_google_oauth` was defined twice inside `UserService` (`user_service.py:83-143` and `:206-266`). Python silently shadowed the first definition, creating maintenance drift and risking fixes landing in dead code.
- **Fix Applied:** Removed the duplicate definition so a single authoritative implementation remains.

### `SAT-02` · P0 · Missing Admin Guard on `DELETE /api/v1/me`
- **Issue:** `delete_my_account` did not reject `admin:` JWT subjects before querying `db.get(User, user_id)`.
- **Fix Applied:** Explicitly returns `401/UnauthorizedError` if `user_id.startswith("admin:")`.

### `SAT-03` · P0 · OTP Brute-Force & Non-Constant-Time Comparison
- **Issue:** `_OTP_STORE` tracked `(digest, expires_at, send_count)` with **no failed-attempt counter** (allowing unlimited guesses of 6-digit OTPs) and compared digests with `!=` instead of `hmac.compare_digest`.
- **Fix Applied:** Added `_MAX_OTP_ATTEMPTS = 5` (invalidating the challenge on lockout) and switched to `hmac.compare_digest`.

### `SAT-04` · P0 · Missing Refresh Token Revocation Store (`jti`)
- **Issue:** `create_token_pair()` mints a `jti` on refresh JWTs, but `decode_refresh_token()` never checks a revocation table or Redis deny-list.
- **Recommended Next Step:** Persist refresh token `jti` hashes in PostgreSQL/Redis and rotate/revoke on `/auth/refresh`, logout, and account deletion.

### `SAT-05` · P1 · S3 Media Proxy Path Validation & Buffering
- **Issue:** `GET /api/v1/media/{object_key:path}` accepted raw keys without rejecting `..`, `\`, or `\x00`. It also buffers full objects in RAM via `resp.content`.
- **Fix Applied:** Added strict path-traversal rejection (`400 Bad Request`). Next step: stream S3 bodies via `StreamingResponse` + `client.stream(...)` and restrict allowed key prefixes.

### `SAT-06` · P1 · Unauthenticated Chat Message Rating Mutation
- **Issue:** `POST /api/v1/ask/messages/{message_id}/rate` in `services/ai/app/main.py` accepts anonymous writes to `chat_messages`.
- **Recommended Next Step:** Require a valid Bearer JWT and verify the message's thread belongs to `user_id`.

### `SAT-07` · P1 · Unbounded In-Memory Rate Limit Buckets
- **Issue:** `_ASK_RATE_BUCKETS` in `services/ai/app/main.py` grows indefinitely across unique IPs.
- **Fix Applied:** Added stale-IP bucket pruning when bucket count exceeds `1024`. Next step: migrate rate limiting to Redis for multi-worker deployments.

### `SAT-08` · P1 · Google OAuth Audience Check Skipped When Unset
- **Issue:** `if self.settings.google_client_id and aud != ...` silently skipped audience verification when `google_client_id` was blank, allowing tokens issued for other Google apps.
- **Fix Applied:** Fails closed in `production` when `SATTVA_GOOGLE_CLIENT_ID` is empty.

### `SAT-09` · P1 · Guest Account Upgrade Safety & Orphaned Saves
- **Issue:** `verify_email_otp` matched `device_token` without verifying `auth_provider == "guest"`, and when an email account already existed, guest saves weren't merged.
- **Fix Applied:** Added `User.auth_provider == "guest"` guard on upgrade. Next step: merge guest `Collection` and `SavedItem` records on existing-account login.

### `SAT-10` · P2 · Multi-Worker Job History & Prefix-Based Admin Check
- **Issue:** `uploads/ingestion_jobs.json` has no cross-process lock, and `_require_admin` checks `user_id.startswith("admin:")` instead of a signed `role: "admin"` JWT claim.
- **Recommended Next Step:** Move `ingestion_jobs` into a SQLAlchemy table and include an explicit `role` claim in JWTs.

---

## Verification Checklist
- `services/api`: `pytest -q` (run after edits)
- `services/tts`: `pytest -q` (`4/4` verified prior; unchanged)
- `apps/web`: `npm run build` (`tsc -b && vite build` verified prior; unchanged)
