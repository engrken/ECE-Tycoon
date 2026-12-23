-- ECE Tycoon Cloud API: least-privilege grants for ece_tycoon_api
--
-- Review this file before execution. Run as the table/schema owner or an
-- administrative role, never as ece_tycoon_api. This script changes database
-- privileges. It is intentionally NOT executed by application startup or CI.
--
-- The application role must retain game_cloud USAGE (already provisioned).
-- The table owner remains neondb_owner.

BEGIN;

REVOKE ALL PRIVILEGES ON TABLE
  game_cloud.guest_accounts,
  game_cloud.guest_sessions,
  game_cloud.game_saves,
  game_cloud.guest_session_limits
FROM ece_tycoon_api;

-- Account creation/deletion and the bounded account-cleanup query.
-- INSERT names id explicitly so a column-level INSERT grant is sufficient.
GRANT SELECT (id, created_at)
  ON TABLE game_cloud.guest_accounts TO ece_tycoon_api;
GRANT INSERT (id)
  ON TABLE game_cloud.guest_accounts TO ece_tycoon_api;
GRANT DELETE
  ON TABLE game_cloud.guest_accounts TO ece_tycoon_api;

-- Session lookup and inactivity renewal. Direct API updates only touch
-- last_used_at/expires_at. DELETE is required by the account FK cascade.
GRANT SELECT (guest_id, token_hash, revoked_at, expires_at)
  ON TABLE game_cloud.guest_sessions TO ece_tycoon_api;
GRANT INSERT (guest_id, token_hash, expires_at)
  ON TABLE game_cloud.guest_sessions TO ece_tycoon_api;
GRANT UPDATE (last_used_at, expires_at)
  ON TABLE game_cloud.guest_sessions TO ece_tycoon_api;
GRANT DELETE
  ON TABLE game_cloud.guest_sessions TO ece_tycoon_api;

-- Save reads, revision checks, initial insert, and revision-checked update.
-- DELETE is required by the account FK cascade even though application SQL
-- never issues a direct DELETE against game_saves.
GRANT SELECT (guest_id, save_schema_version, content_version, save_data, revision, updated_at)
  ON TABLE game_cloud.game_saves TO ece_tycoon_api;
GRANT INSERT (guest_id, save_schema_version, content_version, save_data, revision)
  ON TABLE game_cloud.game_saves TO ece_tycoon_api;
GRANT UPDATE (save_schema_version, content_version, save_data, revision, updated_at)
  ON TABLE game_cloud.game_saves TO ece_tycoon_api;
GRANT DELETE
  ON TABLE game_cloud.game_saves TO ece_tycoon_api;

-- Per-network creation rate limiting and the reserved hourly cleanup marker.
GRANT SELECT (client_hash, window_started_at, attempts)
  ON TABLE game_cloud.guest_session_limits TO ece_tycoon_api;
GRANT INSERT (client_hash, window_started_at, attempts)
  ON TABLE game_cloud.guest_session_limits TO ece_tycoon_api;
GRANT UPDATE (window_started_at, attempts)
  ON TABLE game_cloud.guest_session_limits TO ece_tycoon_api;
GRANT DELETE
  ON TABLE game_cloud.guest_session_limits TO ece_tycoon_api;

COMMIT;

-- Read-only verification. Expected broad table privileges:
--   guest_accounts: SELECT=false, INSERT=false, UPDATE=false, DELETE=true
--   guest_sessions: SELECT=false, INSERT=false, UPDATE=false, DELETE=true
--   game_saves: SELECT=false, INSERT=false, UPDATE=false, DELETE=true
--   guest_session_limits: SELECT=false, INSERT=false, UPDATE=false, DELETE=true
-- Column-level grants above provide only the listed operations on selected
-- columns. Confirm them with has_column_privilege() before deploying the API.
