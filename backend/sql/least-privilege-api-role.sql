-- ECE Tycoon Cloud API: least-privilege grants and privileged DB routines
--
-- REVIEW ONLY. Run as neondb_owner, the owner of the game_cloud tables/schema.
-- Do not run as ece_tycoon_api. This script changes database privileges and
-- creates SECURITY DEFINER functions. It is not invoked by application startup
-- or CI and has NOT been executed against Neon.
--
-- The existing game_cloud USAGE grant for ece_tycoon_api is preserved.

BEGIN;

-- Remove the existing table-wide DML grants first.
REVOKE ALL PRIVILEGES ON TABLE
  game_cloud.guest_accounts,
  game_cloud.guest_sessions,
  game_cloud.game_saves,
  game_cloud.guest_session_limits
FROM ece_tycoon_api;

-- Only the API's actual column access is restored below.
GRANT SELECT (id)
  ON TABLE game_cloud.guest_accounts TO ece_tycoon_api;
GRANT INSERT (id)
  ON TABLE game_cloud.guest_accounts TO ece_tycoon_api;

GRANT SELECT (guest_id, token_hash, revoked_at, expires_at)
  ON TABLE game_cloud.guest_sessions TO ece_tycoon_api;
GRANT INSERT (guest_id, token_hash, expires_at)
  ON TABLE game_cloud.guest_sessions TO ece_tycoon_api;
GRANT UPDATE (last_used_at, expires_at)
  ON TABLE game_cloud.guest_sessions TO ece_tycoon_api;

GRANT SELECT (guest_id, save_schema_version, content_version, save_data, revision, updated_at)
  ON TABLE game_cloud.game_saves TO ece_tycoon_api;
GRANT INSERT (guest_id, save_schema_version, content_version, save_data, revision)
  ON TABLE game_cloud.game_saves TO ece_tycoon_api;
GRANT UPDATE (save_schema_version, content_version, save_data, revision, updated_at)
  ON TABLE game_cloud.game_saves TO ece_tycoon_api;

GRANT SELECT (client_hash, window_started_at, attempts)
  ON TABLE game_cloud.guest_session_limits TO ece_tycoon_api;
GRANT INSERT (client_hash, window_started_at, attempts)
  ON TABLE game_cloud.guest_session_limits TO ece_tycoon_api;
GRANT UPDATE (window_started_at, attempts)
  ON TABLE game_cloud.guest_session_limits TO ece_tycoon_api;

-- Account deletion is constrained to a currently valid session token.
-- The function runs as neondb_owner so the API role does not need DELETE on
-- guest_accounts, guest_sessions, or game_saves.
CREATE OR REPLACE FUNCTION game_cloud.delete_guest_account_for_token(p_token_hash text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = pg_catalog, game_cloud, pg_temp
AS $function$
  WITH deleted_account AS (
    DELETE FROM game_cloud.guest_accounts AS account
     WHERE account.id = (
       SELECT session.guest_id
         FROM game_cloud.guest_sessions AS session
        WHERE session.token_hash = p_token_hash::character(64)
          AND session.revoked_at IS NULL
          AND session.expires_at > pg_catalog.now()
        LIMIT 1
     )
     RETURNING account.id
  )
  SELECT EXISTS (SELECT 1 FROM deleted_account);
$function$;

-- Preserve the existing at-most-hourly maintenance slot and bounded cleanup.
-- The function owner can delete rows; the API role receives EXECUTE only.
CREATE OR REPLACE FUNCTION game_cloud.prune_expired_cloud_data()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, game_cloud, pg_temp
AS $function$
DECLARE
  maintenance_marker character(64);
BEGIN
  INSERT INTO game_cloud.guest_session_limits AS maintenance_slot
    (client_hash, window_started_at, attempts)
  VALUES (
    'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
    pg_catalog.now(),
    1
  )
  ON CONFLICT (client_hash) DO UPDATE
    SET window_started_at = pg_catalog.now(),
        attempts = 1
  WHERE maintenance_slot.window_started_at <= pg_catalog.now() - interval '1 hour'
  RETURNING client_hash INTO maintenance_marker;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  -- Retain inaccessible guest data at least 30 days from expiry or revocation.
  DELETE FROM game_cloud.guest_accounts AS account
   WHERE account.id IN (
     SELECT candidate.id
       FROM game_cloud.guest_accounts AS candidate
      WHERE NOT EXISTS (
        SELECT 1
          FROM game_cloud.guest_sessions AS session
         WHERE session.guest_id = candidate.id
           AND COALESCE(session.revoked_at, session.expires_at) >
               pg_catalog.now() - interval '30 days'
      )
      ORDER BY candidate.created_at ASC
      LIMIT 50
   );

  -- Rate-limit fingerprints are no longer useful after the one-hour window.
  DELETE FROM game_cloud.guest_session_limits AS rate_limit
   WHERE rate_limit.client_hash IN (
     SELECT stale.client_hash
       FROM game_cloud.guest_session_limits AS stale
      WHERE stale.window_started_at < pg_catalog.now() - interval '48 hours'
      ORDER BY stale.window_started_at ASC
      LIMIT 100
   );
END;
$function$;

-- SECURITY DEFINER functions are executable by PUBLIC by default. Restrict
-- them to the service role explicitly.
REVOKE ALL ON FUNCTION game_cloud.delete_guest_account_for_token(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION game_cloud.prune_expired_cloud_data() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION game_cloud.delete_guest_account_for_token(text) TO ece_tycoon_api;
GRANT EXECUTE ON FUNCTION game_cloud.prune_expired_cloud_data() TO ece_tycoon_api;

COMMIT;

-- Read-only verification (run after this script as a monitoring/admin role):
-- has_schema_privilege('ece_tycoon_api','game_cloud','USAGE') should be true.
-- has_schema_privilege('ece_tycoon_api','game_cloud','CREATE') should be false.
-- has_table_privilege(..., 'SELECT'|'INSERT'|'UPDATE'|'DELETE') should be
-- false for all four tables; column-level privileges above provide data access.
-- has_function_privilege('ece_tycoon_api',
--   'game_cloud.delete_guest_account_for_token(text)', 'EXECUTE') should be true.
-- has_function_privilege('ece_tycoon_api',
--   'game_cloud.prune_expired_cloud_data()', 'EXECUTE') should be true.
