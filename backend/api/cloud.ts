import { createHash, createHmac, randomBytes } from 'node:crypto';
import { attachDatabasePool } from '@vercel/functions';
import { Pool } from 'pg';
import { z } from 'zod';

const DATABASE_URL = process.env.GAME_API_DATABASE_URL;
const RATE_LIMIT_PEPPER = process.env.GAME_API_RATE_LIMIT_PEPPER;
const pool = DATABASE_URL
  ? new Pool({
      connectionString: DATABASE_URL,
      max: 1,
      idleTimeoutMillis: 5_000,
      connectionTimeoutMillis: 10_000,
      keepAlive: true,
      application_name: 'ece-tycoon-cloud-api',
    })
  : null;

if (pool) {
  attachDatabasePool(pool);
  pool.on('error', (error: Error) => {
    console.error('[ece-tycoon-cloud-api] idle database client error', error.name);
  });
}

const SAVE_SCHEMA_VERSION = 4;
const MAX_SAVE_BYTES = 256 * 1024;
const MAX_REQUEST_BYTES = MAX_SAVE_BYTES + 8 * 1024;
const SESSION_TTL_DAYS = 365;
const MAX_GUEST_CREATIONS_PER_HOUR = 50;
const SESSION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{40,64}$/;

const finite = z.number().finite().nonnegative();
const counter = z.number().int().nonnegative();
const GameSaveSchema = z.object({
  saveVersion: z.literal(SAVE_SCHEMA_VERSION),
  contentVersion: z.string(),
  credits: finite,
  gems: finite,
  patentCredits: finite,
  careerXp: finite,
  careerLevel: z.number().int().min(1),
  totalCareerXpEarned: finite,
  prestigeCount: counter,
  wildcardShards: finite,
  runLifetimeCredits: finite,
  lastSavedAt: finite,
  unlockedFacilityIds: z.array(z.string()),
  activeFacilityId: z.string(),
  upgradeLevels: z.record(z.string(), counter),
  rdLevels: z.record(z.string(), counter),
  engineerIds: z.array(z.string()),
  engineerStars: z.record(z.string(), z.number().int().min(0).max(5)),
  engineerMastery: z.record(z.string(), counter),
  activeTeam: z.record(z.string(), z.string()),
  equipmentIds: z.array(z.string()),
  ownedPerks: z.array(z.string()),
  boostEndsAt: finite,
  speedBoostEndsAt: finite,
  batchProgress: finite,
  totalDispatches: finite,
  boardsInspected: finite,
  totalPlaySeconds: finite,
  tasksClaimed: z.array(z.string()),
  dailyDispatches: finite,
  dailyBoardsInspected: finite,
  dailyPlaySeconds: finite,
  dailyUpgradeCount: finite,
  dailyResearchCount: finite,
  dailyCollectionCount: finite,
  dailyTaskGemsClaimed: z.number().int().min(0).max(10),
  dailyTaskGemRewards: z.record(z.string(), counter),
  dailyGemClaims: z.number().int().min(0).max(3),
  dailyRewardClaimed: counter,
  dailyRewardStreak: counter,
  lastDailyClaimAt: finite,
  dailyEngineerPulls: counter,
  dailyEquipmentPulls: counter,
  dailyPullResetDate: z.string(),
  totalUpgradesPurchased: counter,
  totalResearchPurchased: counter,
  totalFacilityUnlocks: counter,
  patentNodes: z.array(z.string()),
  settings: z.object({
    music: z.number().finite().min(0).max(100),
    sounds: z.number().finite().min(0).max(100),
    mute: z.boolean(),
    haptics: z.boolean(),
    unitPaths: z.boolean(),
  }),
  lastSeenContentVersion: z.string(),
}).passthrough();

async function readBoundedBody(request: Request, maxBytes: number): Promise<string | null> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(body);
}

type JsonRecord = Record<string, unknown>;
type SessionRow = { guestId: string; expiresAt: Date | string };
type SaveRow = {
  saveData: JsonRecord;
  revision: string;
  updatedAt: Date | string;
  schemaVersion: number;
  contentVersion: string;
};

function json(status: number, body: JsonRecord): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    },
  });
}

function empty(status: number, extraHeaders: Record<string, string> = {}): Response {
  return new Response(null, {
    status,
    headers: {
      'Cache-Control': 'no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...extraHeaders,
    },
  });
}

function getPool(): Pool | null {
  return pool;
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function addressFingerprint(value: string): string {
  if (!RATE_LIMIT_PEPPER) throw new Error('rate_limit_pepper_missing');
  return createHmac('sha256', RATE_LIMIT_PEPPER).update(value, 'utf8').digest('hex');
}

function bearerToken(request: Request): string | null {
  const header = request.headers.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return SESSION_TOKEN_PATTERN.test(token) ? token : null;
}

function asIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

async function findGuestSession(db: Pool, token: string): Promise<SessionRow | null> {
  const result = await db.query<SessionRow>(
    `UPDATE game_cloud.guest_sessions
        SET last_used_at = now(),
            expires_at = now() + ($2::int * interval '1 day')
      WHERE token_hash = $1
        AND revoked_at IS NULL
        AND expires_at > now()
      RETURNING guest_id::text AS "guestId", expires_at AS "expiresAt"`,
    [sha256(token), SESSION_TTL_DAYS],
  );

  return result.rows[0] ?? null;
}

async function findGuestId(db: Pool, request: Request): Promise<string | null> {
  const token = bearerToken(request);
  if (!token) return null;
  const session = await findGuestSession(db, token);
  return session?.guestId ?? null;
}

async function pruneExpiredCloudData(db: Pool): Promise<void> {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    // The reserved marker claims a global maintenance slot at most once per hour.
    const maintenance = await client.query<{ clientHash: string }>(
      `INSERT INTO game_cloud.guest_session_limits AS maintenance_slot
         (client_hash, window_started_at, attempts)
       VALUES ($1, now(), 1)
       ON CONFLICT (client_hash) DO UPDATE
         SET window_started_at = now(), attempts = 1
       WHERE maintenance_slot.window_started_at <= now() - interval '1 hour'
       RETURNING client_hash AS "clientHash"`,
      ['ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'],
    );

    if (maintenance.rows.length === 0) {
      await client.query('ROLLBACK');
      return;
    }

    // Retain inaccessible guest data for at least 30 days after expiry or revocation.
    await client.query(
      `DELETE FROM game_cloud.guest_accounts AS account
        WHERE account.id IN (
          SELECT candidate.id
            FROM game_cloud.guest_accounts AS candidate
           WHERE NOT EXISTS (
             SELECT 1
               FROM game_cloud.guest_sessions AS session
              WHERE session.guest_id = candidate.id
                AND COALESCE(session.revoked_at, session.expires_at) > now() - interval '30 days'
           )
           ORDER BY candidate.created_at ASC
           LIMIT 50
        )`,
    );

    // Rate-limit fingerprints are no longer useful after the one-hour window.
    await client.query(
      `DELETE FROM game_cloud.guest_session_limits AS rate_limit
        WHERE rate_limit.client_hash IN (
          SELECT stale.client_hash
            FROM game_cloud.guest_session_limits AS stale
           WHERE stale.window_started_at < now() - interval '48 hours'
           ORDER BY stale.window_started_at ASC
           LIMIT 100
        )`,
    );

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

async function createGuestSession(db: Pool, request: Request): Promise<Response> {
  const clientAddress =
    request.headers.get('x-forwarded-for')?.trim() ||
    request.headers.get('x-real-ip')?.trim();
  if (!clientAddress) {
    return json(503, { error: 'client_address_unavailable', message: 'The service could not identify the network for guest-session rate limiting.' });
  }
  if (!RATE_LIMIT_PEPPER) return json(503, { error: 'cloud_api_not_configured' });
  const clientHash = addressFingerprint(clientAddress.split(',')[0].trim());
  const rate = await db.query<{ attempts: number }>(
    `INSERT INTO game_cloud.guest_session_limits AS rate_limit
       (client_hash, window_started_at, attempts)
     VALUES ($1, now(), 1)
     ON CONFLICT (client_hash) DO UPDATE
       SET window_started_at = CASE
             WHEN rate_limit.window_started_at <= now() - interval '1 hour'
             THEN now()
             ELSE rate_limit.window_started_at
           END,
           attempts = CASE
             WHEN rate_limit.window_started_at <= now() - interval '1 hour'
             THEN 1
             ELSE rate_limit.attempts + 1
           END
       WHERE rate_limit.window_started_at <= now() - interval '1 hour'
          OR rate_limit.attempts < $2
     RETURNING attempts`,
    [clientHash, MAX_GUEST_CREATIONS_PER_HOUR],
  );

  if (rate.rows.length === 0) {
    return json(429, { error: 'guest_creation_rate_limited', message: 'Too many guest accounts were requested from this network. Try again later.' });
  }

  try {
    await pruneExpiredCloudData(db);
  } catch (cleanupError) {
    console.error('[ece-tycoon-cloud-api] cleanup failed', cleanupError instanceof Error ? cleanupError.name : 'unknown_error');
  }
  const token = randomBytes(32).toString('base64url');
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  const client = await db.connect();

  try {
    await client.query('BEGIN');
    const account = await client.query<{ guestId: string }>(
      'INSERT INTO game_cloud.guest_accounts (id) VALUES (DEFAULT) RETURNING id::text AS "guestId"',
    );
    const guestId = account.rows[0].guestId;

    await client.query(
      `INSERT INTO game_cloud.guest_sessions (guest_id, token_hash, expires_at)
       VALUES ($1::uuid, $2, $3::timestamptz)`,
      [guestId, tokenHash, expiresAt.toISOString()],
    );
    await client.query('COMMIT');

    return json(201, {
      guestId,
      token,
      expiresAt: expiresAt.toISOString(),
      tokenStorage: 'device_secure_store',
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

async function sessionRoute(db: Pool, request: Request): Promise<Response> {
  if (request.method === 'POST') return createGuestSession(db, request);

  if (request.method !== 'GET' && request.method !== 'DELETE') {
    return json(405, { error: 'method_not_allowed' });
  }

  const token = bearerToken(request);
  if (!token) return json(401, { error: 'session_required' });
  const tokenHash = sha256(token);

  if (request.method === 'DELETE') {
    const deleted = await db.query<{ id: string }>(
      `DELETE FROM game_cloud.guest_accounts
        WHERE id = (
          SELECT guest_id
            FROM game_cloud.guest_sessions
           WHERE token_hash = $1
             AND revoked_at IS NULL
             AND expires_at > now()
           LIMIT 1
        )
        RETURNING id::text AS id`,
      [tokenHash],
    );
    return deleted.rows.length
      ? empty(204)
      : json(401, { error: 'session_expired_or_revoked' });
  }

  const session = await findGuestSession(db, token);
  if (!session) return json(401, { error: 'session_expired_or_revoked' });

  return json(200, {
    guestId: session.guestId,
    expiresAt: asIso(session.expiresAt),
  });
}


async function saveRoute(db: Pool, request: Request): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'PUT') {
    return json(405, { error: 'method_not_allowed' });
  }

  const guestId = await findGuestId(db, request);
  if (!guestId) return json(401, { error: 'session_expired_or_revoked' });

  if (request.method === 'GET') {
    const result = await db.query<SaveRow>(
      `SELECT save_data AS "saveData",
              revision::text AS revision,
              updated_at AS "updatedAt",
              save_schema_version AS "schemaVersion",
              content_version AS "contentVersion"
         FROM game_cloud.game_saves
        WHERE guest_id = $1::uuid
        LIMIT 1`,
      [guestId],
    );

    const saved = result.rows[0];
    if (!saved) {
      return json(200, { save: null, revision: 0, updatedAt: null, schemaVersion: null, contentVersion: null });
    }

    return json(200, {
      save: saved.saveData,
      revision: Number(saved.revision),
      updatedAt: asIso(saved.updatedAt),
      schemaVersion: saved.schemaVersion,
      contentVersion: saved.contentVersion,
    });
  }

  const contentLengthHeader = request.headers.get('content-length');
  const declaredLength = contentLengthHeader === null ? null : Number(contentLengthHeader);
  if (declaredLength !== null && Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BYTES) {
    return json(413, { error: 'save_too_large', maxBytes: MAX_SAVE_BYTES });
  }

  let rawBody: string;
  try {
    const boundedBody = await readBoundedBody(request, MAX_REQUEST_BYTES);
    if (boundedBody === null) return json(413, { error: 'save_too_large', maxBytes: MAX_SAVE_BYTES });
    rawBody = boundedBody;
  } catch {
    return json(400, { error: 'invalid_request_body' });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json(400, { error: 'invalid_json' });
  }

  if (!isRecord(payload)) {
    return json(400, { error: 'invalid_save', message: 'The uploaded save does not match the current game save format.' });
  }
  const parsedSave = GameSaveSchema.safeParse(payload.save);
  if (!parsedSave.success) {
    return json(400, { error: 'invalid_save', message: 'The uploaded save does not match the current game save format.' });
  }
  const save = parsedSave.data;

  const expectedRevision = payload.expectedRevision;
  if (
    typeof expectedRevision !== 'number' ||
    !Number.isSafeInteger(expectedRevision) ||
    expectedRevision < 0
  ) {
    return json(400, { error: 'invalid_revision' });
  }

  const serializedSave = JSON.stringify(save);
  if (Buffer.byteLength(serializedSave, 'utf8') > MAX_SAVE_BYTES) {
    return json(413, { error: 'save_too_large', maxBytes: MAX_SAVE_BYTES });
  }

  const saved = expectedRevision === 0
    ? await db.query<{ revision: string; updatedAt: Date | string }>(
        `INSERT INTO game_cloud.game_saves
           (guest_id, save_schema_version, content_version, save_data, revision)
         VALUES ($1::uuid, $2, $3, $4::jsonb, 1)
         ON CONFLICT (guest_id) DO NOTHING
         RETURNING revision::text AS revision, updated_at AS "updatedAt"`,
        [guestId, save.saveVersion, save.contentVersion, serializedSave],
      )
    : await db.query<{ revision: string; updatedAt: Date | string }>(
        `UPDATE game_cloud.game_saves
            SET save_schema_version = $2,
                content_version = $3,
                save_data = $4::jsonb,
                revision = revision + 1,
                updated_at = now()
          WHERE guest_id = $1::uuid
            AND revision = $5
          RETURNING revision::text AS revision, updated_at AS "updatedAt"`,
        [guestId, save.saveVersion, save.contentVersion, serializedSave, expectedRevision],
      );

  if (saved.rows.length === 0) {
    const current = await db.query<{ revision: string; updatedAt: Date | string }>(
      `SELECT revision::text AS revision, updated_at AS "updatedAt"
         FROM game_cloud.game_saves
        WHERE guest_id = $1::uuid
        LIMIT 1`,
      [guestId],
    );
    return json(409, {
      error: 'save_conflict',
      revision: current.rows[0] ? Number(current.rows[0].revision) : 0,
      updatedAt: current.rows[0] ? asIso(current.rows[0].updatedAt) : null,
    });
  }

  return json(200, {
    revision: Number(saved.rows[0].revision),
    updatedAt: asIso(saved.rows[0].updatedAt),
  });
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return empty(204, { Allow: 'GET, POST, PUT, DELETE, OPTIONS' });
    }

    try {
      const route = new URL(request.url).searchParams.get('route');
      if (route === 'health' && request.method === 'GET') {
        // Liveness/configuration only: do not wake Neon for anonymous health polls.
        const databaseConfigured = Boolean(getPool());
        return databaseConfigured
          ? json(200, { ok: true, databaseConfigured: true })
          : json(503, { ok: false, databaseConfigured: false });
      }

      const db = getPool();
      if (!db) return json(503, { error: 'cloud_api_not_configured' });
      if (route === 'session') return sessionRoute(db, request);
      if (route === 'save') return saveRoute(db, request);

      return json(404, { error: 'route_not_found' });
    } catch (error) {
      console.error(
        '[ece-tycoon-cloud-api] request failed',
        error instanceof Error ? error.name : 'unknown_error',
      );
      return json(500, { error: 'internal_server_error' });
    }
  },
};
