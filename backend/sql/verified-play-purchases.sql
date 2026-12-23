-- REVIEW ONLY. Do not apply without explicit production-database approval.
-- Run as the Neon schema owner after reviewing the target schema and role.
-- Stores no raw Google Play purchase tokens; only a SHA-256 digest is retained.

CREATE TABLE IF NOT EXISTS game_cloud.play_purchase_tokens (
  purchase_token_hash text PRIMARY KEY
    CHECK (purchase_token_hash ~ '^[0-9a-f]{64}$'),
  product_id text NOT NULL
    CHECK (product_id IN ('no_ads_lifetime', 'double_income_lifetime', 'master_engineers_lifetime')),
  purchase_state smallint NOT NULL
    CHECK (purchase_state IN (0, 1, 2)),
  acknowledgement_state smallint NOT NULL
    CHECK (acknowledgement_state IN (0, 1)),
  purchase_time_ms bigint NOT NULL CHECK (purchase_time_ms > 0),
  order_id text,
  last_verified_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS play_purchase_tokens_state_verified_idx
  ON game_cloud.play_purchase_tokens (purchase_state, last_verified_at);

REVOKE ALL ON TABLE game_cloud.play_purchase_tokens FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE ON TABLE game_cloud.play_purchase_tokens TO ece_tycoon_api;
