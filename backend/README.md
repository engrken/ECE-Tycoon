# ECE Tycoon Cloud API

This folder is the Vercel project root for the ECE Tycoon cloud API. The Android app remains an independent Expo project at the repository root.

## Runtime

- Vercel Functions on Node.js 26, with Fluid Compute in Singapore (`sin1`).
- Neon PostgreSQL in Singapore.
- One Vercel Function handles guest sessions, cloud saves, and health checks.
- A module-scoped, single-connection PostgreSQL pool is registered with Vercel's `attachDatabasePool` to minimize per-instance connection use.
- The Production-only Vercel Secret `GAME_API_DATABASE_URL` uses the restricted `ece_tycoon_api` database role. Never copy it into the Android app or an `EXPO_PUBLIC_*` variable.

## Routes

- `GET /api/cloud/health` — liveness/configuration check; reports whether the server-side database URL is configured but deliberately does not connect to Neon. This avoids waking the Free compute for anonymous health polls. Actual database connectivity is verified by authenticated session/save operations.
- `POST /api/cloud/session` — creates an anonymous guest identity and returns a one-time opaque device token.
- `GET /api/cloud/session` — validates the current device token.
- `DELETE /api/cloud/session` — permanently deletes the guest account, all its sessions, and its cloud save. Requires a currently valid, non-revoked session token; expired or revoked tokens receive HTTP 401.
- `GET /api/cloud/save` — retrieves the current guest save, if one exists.
- `PUT /api/cloud/save` — creates or updates a save with an expected revision. A stale revision returns HTTP 409 instead of overwriting a newer copy.

## Security and data rules

- Guest accounts do not require an email address, phone number, or profile.
- Only SHA-256 token hashes are stored in Neon. The raw token is returned once and kept in Expo SecureStore on the device.
- Guest tokens expire after 365 days of inactivity and are renewed whenever a valid cloud-save API operation is used. After a session expires or is revoked, its cloud data remains stored for at least 30 days from that event but is no longer accessible with that token. A bounded cleanup runs at most once per hour when a new guest session is successfully requested, removing at most 50 expired guest accounts and 100 old rate-limit fingerprints per pass. Cleanup is opportunistic and can happen later than the 30-day minimum.
- Guest creation is limited to 50 attempts per hour per network address to accommodate shared school and campus networks. Rejected attempts do not trigger data-cleanup queries. The cleanup uses a reserved maintenance marker in the rate-limit table and an index on `window_started_at`. The API uses Vercel's platform-provided `x-forwarded-for` / `x-real-ip` client-IP headers (Vercel documents that it overwrites `x-forwarded-for` to prevent spoofing). The rate-limit table stores only a keyed HMAC-SHA-256 fingerprint, not the address itself. The HMAC pepper is the Production-only Vercel Secret `GAME_API_RATE_LIMIT_PEPPER`.
- Save upload is limited to 256 KiB. The cloud API validator remains at schema version 4 while the mobile app is v11, so cloud-save upload/restore remains disabled.
- `POST /api/cloud?route=billing/verify` checks a fixed non-consumable token with Google Play ProductPurchaseV2 and records only its SHA-256 token hash. The Android client persists the server-verified entitlement before acknowledging through OpenIAP `finishTransaction`; the backend never acknowledges prematurely.
- The Play service-account email/private key are server-only Vercel secrets. No raw purchase token or service-account key is stored in Neon or logged.
- Fixed product IDs are `no_ads_lifetime`, `double_income_lifetime`, and `master_engineers_lifetime`; they must exist in Play Console first. No consumable products are enabled in this endpoint.
- Database access remains server-side. The app never connects directly to Postgres.
- Cloud save is manual and optional. It never runs in the background and never replaces the local save automatically. Players can permanently delete their guest account and remote save from Settings; this does not affect the local save.
- Restoring a cloud save is confirmed by the player; the existing local save is retained as the local last-known-good recovery copy.

## Verified Google Play purchase endpoint

The source-only billing endpoint uses Google's ProductPurchaseV2 API for the fixed package `com.benchtofab.ecetycoon`. It accepts only PURCHASED state and the exact product line item, records a SHA-256 purchase-token hash, and returns the matching server-defined entitlement. It does not acknowledge purchases; the Android app persists the verified entitlement before OpenIAP `finishTransaction`.

The route remains fail-closed until Play Console products exist, the service account has Developer API permission, both server-only credentials are configured, the review-only table in `sql/verified-play-purchases.sql` has been applied, and the two operator-only gates `GAME_PLAY_BILLING_ENABLED` and `GAME_PLAY_PURCHASE_LEDGER_READY` are explicitly true. The status endpoint validates OAuth and the operator gates without querying Neon, so opening Shop does not wake the database. Only an actual purchase-verification request touches the purchase ledger.

The Android native purchase and restoration flows are present in source, but a new native APK, Play product setup, backend deployment, refund/voided-purchase/RTDN reconciliation, and physical-device acceptance remain outstanding. No consumable products or balances are currently enabled.

## Local type check

```sh
npm install
npm run typecheck
```

The Vercel project root directory must be `backend`. Production deployment is a separate reviewed step and is not part of this source change.


## Database permission hardening (review only)

The current `ece_tycoon_api` role was inspected read-only and found to have table-wide `SELECT`, `INSERT`, `UPDATE`, and `DELETE` grants on all four `game_cloud` tables. The account owner is `neondb_owner`; the API role is a non-superuser login with no role memberships and no `CREATE` privilege on `game_cloud`. A read-only `pg_attribute.attacl` inspection found no separate column ACL entries; the existing access is table-level.

A narrower grant script is provided at [`sql/least-privilege-api-role.sql`](./sql/least-privilege-api-role.sql). It retains only the column access and table operations used by the API, including DELETE on the two dependent tables solely to support account foreign-key cascades. It is an operator-reviewed database permission change: **do not run it automatically**, from app startup, or in GitHub Actions. Review its SQL and verify the expected privileges on the target database before applying it with the owner/admin role. The app's `GAME_API_DATABASE_URL` credential must remain restricted to `ece_tycoon_api`.

The account insert explicitly names its generated `id` column so it can use a column-level `INSERT` grant. No database privileges are changed by committing this file.


## Database permission hardening (review only)

The existing API role was inspected read-only and found to have broad table-level grants. The operator script at [`sql/least-privilege-api-role.sql`](./sql/least-privilege-api-role.sql) replaces those with column-level `SELECT`, `INSERT`, and `UPDATE` access. The app role receives no table-level `DELETE`.

Instead, the script creates two `SECURITY DEFINER` functions owned by `neondb_owner`: `delete_guest_account_for_token(text)` deletes only the guest account belonging to a currently valid token, while `prune_expired_cloud_data()` preserves the hourly maintenance marker and its existing 30-day/50-account/100-fingerprint cleanup bounds. `PUBLIC` execution is revoked; `ece_tycoon_api` receives `EXECUTE` only. Both functions use a fixed safe search path and fully qualified table names.

**Operator step only:** review and apply this SQL as `neondb_owner` only after testing against a separate disposable PostgreSQL database. It is not run from CI, application startup, or Vercel deployment. Once applied, deploy the matching API code; the application now calls these functions rather than issuing direct DELETE statements. No grants, functions, rows, or schema objects were changed by committing this source.


### Remaining row-isolation limitation

The live schema currently has RLS disabled on all four `game_cloud` tables. The API scopes queries to a guest ID derived from a valid device token and uses parameterized SQL, but the database does not yet enforce per-guest row isolation. This is documented in `SECURITY_REVIEW.md` as a follow-up before broad public release; the delete/cleanup functions in the operator script do not resolve cross-guest SELECT access.


## Google Play purchase verification — ProductPurchaseV2

- `GET /api/cloud?route=billing/status` reports readiness only when the two server-side operator gates and Play service-account OAuth are ready. It deliberately does not query Neon; table readiness is asserted by the operator after reviewing and applying the SQL.
- `POST /api/cloud?route=billing/verify` queries Google's current ProductPurchaseV2 endpoint for the fixed package and purchase token, accepts only PURCHASED state with the exact product line item, and records only a SHA-256 token hash.
- The fixed product IDs are `no_ads_lifetime`, `double_income_lifetime`, and `master_engineers_lifetime`. They must exist in Play Console before purchases can be verified. No consumable products are enabled.
- The Android client stores the verified entitlement before acknowledging through OpenIAP `finishTransaction`; the backend does not acknowledge prematurely.
- The SQL table remains review-only and unapplied. The endpoint is not live until the Play product catalog, server-only credentials, table, and backend deployment are in place.
