import { createHash, createHmac, randomBytes } from 'node:crypto';
import { attachDatabasePool } from '@vercel/functions';
import { Pool } from 'pg';

const DATABASE_URL = process.env.GAME_API_DATABASE_URL;
const RATE_LIMIT_PEPPER = process.env.GAME_API_RATE_LIMIT_PEPPER;
const pool = DATABASE_URL
  ? new Pool({
      connectionString: DATABASE_URL,
      max: 2,
      idleTimeoutMillis: 5_000,
      connectionTimeoutMillis: 10_000,
      keepAlive: true,
      application_name: 'ece-tycoon-cloud-api',
    })
  : null;

if (pool) attachDatabasePool(pool);

const SAVE_SCHEMA_VERSION = 4;
const MAX_SAVE_BYTES = 256 * 1024;
const MAX_REQUEST_BYTES = MAX_SAVE_BYTES + 8 * 1024;
const SESSION_TTL_DAYS = 180;
const SESSION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{40,64}$/;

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

async function findGuestId(db: Pool, request: Request): Promise<string | null> {
  const token = bearerToken(request);
  if (!token) return null;

  const result = await db.query<{ guestId: string }>(
    `SELECT guest_id::text AS "guestId"
       FROM game_cloud.guest_sessions
      WHERE token_hash = $1
        AND revoked_at IS NULL
        AND expires_at > now()
      LIMIT 1`,
    [sha256(token)],
  );

  return result.rows[0]?.guestId ?? null;
}

async function createGuestSession(db: Pool, request: Request): Promise<Response> {
  const clientAddress =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown';
  if (!RATE_LIMIT_PEPPER) return json(503, { error: 'cloud_api_not_configured' });
  const clientHash = addressFingerprint(clientAddress);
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
          OR rate_limit.attempts < 5
     RETURNING attempts`,
    [clientHash],
  );

  if (rate.rows.length === 0) {
    return json(429, { error: 'guest_creation_rate_limited', message: 'Too many guest accounts were requested from this network. Try again later.' });
  }

  const token = randomBytes(32).toString('base64url');
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  const client = await db.connect();

  try {
    await client.query('BEGIN');
    const account = await client.query<{ guestId: string }>(
      'INSERT INTO game_cloud.guest_accounts DEFAULT VALUES RETURNING id::text AS "guestId"',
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
    await db.query(
      `UPDATE game_cloud.guest_sessions
          SET revoked_at = now()
        WHERE token_hash = $1
          AND revoked_at IS NULL`,
      [tokenHash],
    );
    return empty(204);
  }

  const result = await db.query<SessionRow>(
    `SELECT guest_id::text AS "guestId", expires_at AS "expiresAt"
       FROM game_cloud.guest_sessions
      WHERE token_hash = $1
        AND revoked_at IS NULL
        AND expires_at > now()
      LIMIT 1`,
    [tokenHash],
  );

  const session = result.rows[0];
  if (!session) return json(401, { error: 'session_expired_or_revoked' });

  return json(200, {
    guestId: session.guestId,
    expiresAt: asIso(session.expiresAt),
  });
}

function validGameSave(save: unknown): save is JsonRecord {
  if (!isRecord(save)) return false;
  if (save.saveVersion !== SAVE_SCHEMA_VERSION) return false;
  if (typeof save.contentVersion !== 'string' || save.contentVersion.length > 32) return false;
  if (typeof save.lastSeenContentVersion !== 'string' || save.lastSeenContentVersion.length > 32) return false;

  const numericFields = ['credits', 'gems', 'careerXp', 'careerLevel', 'lastSavedAt'];
  for (const field of numericFields) {
    const value = save[field];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return false;
  }
  if (!Number.isInteger(save.careerLevel) || (save.careerLevel as number) < 1) return false;
  if (!Array.isArray(save.unlockedFacilityIds) || !save.unlockedFacilityIds.every((id) => typeof id === 'string')) return false;
  if (typeof save.activeFacilityId !== 'string') return false;

  const recordFields = ['upgradeLevels', 'rdLevels', 'engineerStars', 'engineerMastery', 'activeTeam', 'dailyTaskGemRewards'];
  for (const field of recordFields) {
    if (!isRecord(save[field])) return false;
  }
  const arrayFields = ['engineerIds', 'equipmentIds', 'ownedPerks', 'tasksClaimed', 'patentNodes'];
  for (const field of arrayFields) {
    if (!Array.isArray(save[field]) || !(save[field] as unknown[]).every((item) => typeof item === 'string')) return false;
  }

  if (!isRecord(save.settings)) return false;
  const settings = save.settings;
  if (typeof settings.music !== 'number' || settings.music < 0 || settings.music > 100) return false;
  if (typeof settings.sounds !== 'number' || settings.sounds < 0 || settings.sounds > 100) return false;
  if (typeof settings.mute !== 'boolean' || typeof settings.haptics !== 'boolean' || typeof settings.unitPaths !== 'boolean') return false;

  return true;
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

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return json(413, { error: 'save_too_large', maxBytes: MAX_SAVE_BYTES });
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, 'utf8') > MAX_REQUEST_BYTES) {
    return json(413, { error: 'save_too_large', maxBytes: MAX_SAVE_BYTES });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json(400, { error: 'invalid_json' });
  }

  if (!isRecord(payload) || !validGameSave(payload.save)) {
    return json(400, { error: 'invalid_save', message: 'The uploaded save does not match the current game save format.' });
  }

  const expectedRevision = payload.expectedRevision;
  if (
    typeof expectedRevision !== 'number' ||
    !Number.isSafeInteger(expectedRevision) ||
    expectedRevision < 0
  ) {
    return json(400, { error: 'invalid_revision' });
  }

  const serializedSave = JSON.stringify(payload.save);
  if (Buffer.byteLength(serializedSave, 'utf8') > MAX_SAVE_BYTES) {
    return json(413, { error: 'save_too_large', maxBytes: MAX_SAVE_BYTES });
  }

  const saved = await db.query<{ revision: string; updatedAt: Date | string }>(
    `INSERT INTO game_cloud.game_saves AS current_save
       (guest_id, save_schema_version, content_version, save_data, revision)
     SELECT $1::uuid, $2, $3, $4::jsonb, 1
      WHERE $5 = 0
     ON CONFLICT (guest_id) DO UPDATE
       SET save_schema_version = EXCLUDED.save_schema_version,
           content_version = EXCLUDED.content_version,
           save_data = EXCLUDED.save_data,
           revision = current_save.revision + 1,
           updated_at = now()
       WHERE current_save.revision = $5
     RETURNING revision::text AS revision, updated_at AS "updatedAt"`,
    [guestId, payload.save.saveVersion, payload.save.contentVersion, serializedSave, expectedRevision],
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
      const db = getPool();
      if (!db) return json(503, { error: 'cloud_api_not_configured' });

      const route = new URL(request.url).searchParams.get('route');
      if (route === 'health' && request.method === 'GET') {
        await db.query('SELECT 1');
        return json(200, { ok: true });
      }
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
