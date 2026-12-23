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

The role currently has table-wide `SELECT`, `INSERT`, `UPDATE`, and `DELETE` grants on all four application tables. The source code does not use all of those operations on every table: it does not directly delete from `guest_sessions` or `game_saves`, and it does not update `guest_accounts`. Table-wide grants are therefore broader than necessary.

### Recommended least-privilege follow-up

After a separate permission-change review, consider revoking only unused table-level DML privileges and preserving the operations the API needs. Do not apply blanket `REVOKE ALL`: inserts with `RETURNING`, cleanup predicates, session lookup, and revision-conflict handling require specific read privileges as well as writes. Re-check the API's SQL statements and role behavior before applying any grant change.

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
