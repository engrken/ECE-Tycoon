# Cloud Save API — Read-only Security Review

**Review date:** 23 December 2026  
**Scope:** Source on `cloud-save-foundation`, Vercel function shape/configuration, and read-only Neon schema/role inspection.  
**Status:** Pre-deployment review only; not a runtime penetration test or production release approval.

## Findings addressed in source

- Guest tokens are 256-bit random values; only SHA-256 token hashes are persisted.
- Token lookup requires a non-revoked, unexpired session and refreshes the 365-day inactivity expiry.
- Save uploads are bounded, decoded as strict UTF-8, parsed as JSON, validated server-side, and checked against an expected revision before insert/update.
- Database requests use parameterized SQL.
- Expired/revoked guest data is retained for at least 30 days from the expiry/revocation event before bounded cleanup can remove it.
- The public health route now checks liveness/configuration only. It does not run SQL or wake Neon; authenticated session/save operations test database connectivity.

## Read-only Neon posture observed

The existing `ece-tycoon` project currently has one branch, `main`, and the application schema contains four tables: `guest_accounts`, `guest_sessions`, `game_saves`, and `guest_session_limits`.

The `ece_tycoon_api` role was inspected directly without reading guest payloads. It is a login role, is not a superuser, cannot create databases or roles, does not bypass RLS, has `USAGE` on `game_cloud`, and does not have `CREATE` on that schema.

The role currently has table-wide `SELECT`, `INSERT`, `UPDATE`, and `DELETE` grants on all four application tables. The API needs only selected column-level `SELECT`, `INSERT`, and `UPDATE` access. Its two delete workflows are being moved into fixed-purpose `SECURITY DEFINER` functions so the service role does not need table-level DELETE.

### Recommended least-privilege follow-up

The reviewed operator script revokes broad table DML, restores only column-level privileges needed by the queries, and installs two owner-owned functions: one deletes an account by a currently valid session-token hash; the other performs the bounded hourly retention/rate-limit cleanup. The app role receives EXECUTE but no direct DELETE privilege. The script is not applied and must be tested separately before any production permission change.

No Neon grants, rows, schemas, or branches were modified during this review.

## Remaining verification

- Complete app and backend dependency-backed typechecks, Expo Doctor, and Android JavaScript export through the manual-only GitHub Actions workflow.
- Deploy the API only after explicit approval; then test health/configuration, session creation, token persistence, upload/restore, conflicts, deletion, and expiry against the intended environment.
- Run physical-device QA using a separately approved Android binary. The SecureStore native dependency cannot be fully validated by JavaScript export alone.
- Keep local AsyncStorage authoritative and cloud operations manual.



## Vercel deployment posture observed

- The Vercel project is configured for Node.js `26.x` and the Singapore function region (`sin1`), consistent with the backend package engine and the Neon project region.
- The latest Vercel Production deployment inspected was built from `main` at the baseline commit `a499003`, and failed during container initialization with `NOW_SANDBOX_WORKER_ROOTDIR_NOT_EXIST`: the configured Root Directory `backend` is not present in that main-branch commit.
- This is a source-branch alignment issue, not evidence that `backend/api/cloud.ts` failed compilation. The `backend/` folder is present on PR #1's development branch, but no deployment has been created from that branch.
- The custom domain `api.ece-tycoon.sagaportal.online` is already attached to the Vercel project and reports `verified: true`. A Production deployment remains a separate approval-gated release step.
- No Vercel settings, domains, deployment state, or environment variables were changed during this review.


## Least-privilege grant proposal

The read-only catalog review confirmed all four tables are owned by `neondb_owner`, and `ece_tycoon_api` has no inherited role memberships. The API role currently has table-wide DML privileges across all four tables.

A reviewed-but-unapplied grant script is included at `backend/sql/least-privilege-api-role.sql`. It removes the broad direct grants and grants:
- Accounts: select `id, created_at`, insert `id`, and delete accounts.
- Sessions: select `guest_id, token_hash, revoked_at, expires_at`; insert `guest_id, token_hash, expires_at`; update `last_used_at, expires_at`; DELETE is retained solely for the account `ON DELETE CASCADE`.
- Saves: select only `guest_id, save_schema_version, content_version, save_data, revision, updated_at` (not unused `created_at`); insert the five columns used by the initial save insert; update only the save payload/version/revision/timestamp columns; DELETE is retained solely for the account `ON DELETE CASCADE`.
- Rate limits: select the hash/window/attempt counters; insert the three rate-limit columns; update window/attempt counters; delete stale rate-limit rows.

The script assumes the existing `game_cloud` schema `USAGE` grant remains in place. It preserves DELETE on both referencing tables because PostgreSQL checks child-table DELETE permissions for the account's foreign-key cascades, even though the API does not issue direct DELETE statements against those child tables. It is not called by CI or app runtime and has not been executed. Validate its column-level privilege requirements and cascade behavior on an isolated disposable database before considering a production permission change.


### ACL catalog check

A follow-up read-only query of `pg_attribute.attacl` confirmed that the current API role has no independent per-column ACL entries; the current effective column access comes from its table-level `arwd` grants. The proposed `REVOKE ALL PRIVILEGES ON TABLE` therefore removes the observed grants before the new column-scoped grants are added. The revised script grants SELECT on only the six save columns actually read by the API; `game_saves.created_at` is not needed by the handlers.


## Vercel environment and domain readiness (metadata only)

A non-decrypting Vercel metadata check confirmed both server-only Production variables are configured: `GAME_API_DATABASE_URL` and `GAME_API_RATE_LIMIT_PEPPER`. Their values were not decrypted or read. The custom API domain `api.ece-tycoon.sagaportal.online` is attached to the project and verified.

The project still has a separate Root Directory blocker on `main`: the latest Production deployment was built from `a499003`, where the configured `backend/` root directory does not exist. PR #1 introduces that directory. No project settings, variables, domains, or deployments were changed during this check.


## Privileged database routines — reviewed, not installed

The API code now calls `game_cloud.delete_guest_account_for_token(text)` and `game_cloud.prune_expired_cloud_data()` rather than issuing DELETE statements directly. The companion SQL script creates these as `SECURITY DEFINER` functions with a fixed search path, fully qualified table references, execution revoked from `PUBLIC`, and EXECUTE granted only to `ece_tycoon_api`.

The delete function accepts only the SHA-256 hash of the presented token and deletes the account only when that token hash maps to a non-revoked, unexpired session. The cleanup function preserves the global one-hour maintenance marker, minimum 30-day retention since expiry/revocation, 50-account batch cap, and 100-row rate-limit fingerprint cleanup cap.

These routines are not present in Neon yet. Before deploying the updated API, an operator must review and apply the SQL as `neondb_owner`, after testing the function bodies on a disposable PostgreSQL database. No Neon function, grant, row, schema, or branch was changed in this work.


## Residual risk — database row isolation

A read-only PostgreSQL catalog inspection confirmed that row-level security is disabled (`relrowsecurity = false`, `relforcerowsecurity = false`) on all four `game_cloud` tables. The `ece_tycoon_api` role does not have `BYPASSRLS`, but that does not provide protection while RLS is disabled.

The API currently derives `guestId` from a validated opaque token and uses parameterized SQL with that ID for save reads, writes, and conflict checks. This is application-enforced isolation, not database-enforced per-guest isolation. The proposed narrow grants still permit the service role to read save rows and session metadata across guest accounts if the API credential is compromised or a future query omits the guest predicate.

Before broad public release, consider moving guest-scoped reads/writes and session validation behind fixed-purpose `SECURITY DEFINER` functions that accept a token hash and enforce the guest relationship internally. That is a broader change than the current delete/cleanup functions. Alternatively, a reviewed RLS design must derive tenant identity from a trusted, non-user-spoofable context; a caller-settable custom GUC alone is not a security boundary. This item remains open and is not covered by the current grant script.

No RLS settings, policies, tables, rows, grants, or functions were changed during this inspection.


## Mobile save schema compatibility blocker

The mobile application save schema has advanced to v11. The current cloud API's save payload validation and backend documentation still reflect an older cloud payload shape/schema version. Guest Cloud Save remains disabled in the mobile app. Do not enable or deploy it until the API validation/migration contract is reconciled with v11 and database-enforced per-guest isolation has been implemented and reviewed.


## Verified Play purchase endpoint — source only

A source-only `POST /api/cloud?route=billing/verify` route uses a server-only Play service-account JWT to query Google Play for the fixed package `com.benchtofab.ecetycoon`. It accepts only three fixed non-consumable IDs and PURCHASED state, persists only a SHA-256 token hash, rejects token/SKU conflicts, and acknowledges non-consumables before returning the server-mapped entitlement. The companion SQL table/grant migration is review-only and has not been applied. The route cannot verify purchases until the SQL and credentials/products exist. No live purchase was verified as part of this change.

Refund/voided-purchase reconciliation (including Google Play Voided Purchases API and RTDN) remains a release blocker. The route rechecks state only when the client submits a token for verification.


## Google Play ProductPurchaseV2 verification route

The billing verifier uses Google's current ProductPurchaseV2 endpoint at `purchases/productsv2/tokens/{token}`. It validates the purchase state and exact product line item, stores only the token SHA-256 hash, and returns an entitlement only for PURCHASED. A separate readiness endpoint obtains a real OAuth access token and checks that the token table exists. The Android app acknowledges only after it has saved the verified entitlement. The SQL remains review-only and unapplied; no purchases were tested.


## Billing readiness and Neon budget

The public billing readiness route is guarded by two explicit server-only flags, `GAME_PLAY_BILLING_ENABLED` and `GAME_PLAY_PURCHASE_LEDGER_READY`, both defaulting to false. It checks OAuth credentials only and does not query Neon. Actual purchase verification remains disabled until the operator has applied the purchase-ledger SQL and enabled the flags. The purchase endpoint touches Neon only for an actual token-verification request.
