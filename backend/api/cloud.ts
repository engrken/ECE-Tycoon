import { createHash, createHmac, createSign, randomBytes } from 'node:crypto';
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
  // The SECURITY DEFINER function owns the bounded maintenance transaction;
  // the API role receives EXECUTE rather than direct DELETE privileges.
  await db.query('SELECT game_cloud.prune_expired_cloud_data()');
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
    const deleted = await db.query<{ deleted: boolean }>(
      'SELECT game_cloud.delete_guest_account_for_token($1) AS deleted',
      [tokenHash],
    );
    return deleted.rows[0]?.deleted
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


const PLAY_PACKAGE_NAME = 'com.benchtofab.ecetycoon';
const PLAY_PRODUCT_ENTITLEMENTS = {
  no_ads_lifetime: 'no-forced-ads',
  double_income_lifetime: 'double-income',
  master_engineers_lifetime: 'master-engineers',
} as const;
type PlayProductId = keyof typeof PLAY_PRODUCT_ENTITLEMENTS;
type PlayProductPurchaseV2 = {
  purchaseStateContext?: { purchaseState?: 'PURCHASE_STATE_UNSPECIFIED' | 'PURCHASED' | 'CANCELLED' | 'PENDING' };
  productLineItem?: Array<{ productId?: string }>;
  acknowledgementState?: 'ACKNOWLEDGEMENT_STATE_UNSPECIFIED' | 'ACKNOWLEDGEMENT_STATE_PENDING' | 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED';
  purchaseCompletionTime?: string;
  orderId?: string;
};
type PlayAccessToken = { token: string; expiresAt: number };
let cachedPlayAccessToken: PlayAccessToken | null = null;

function base64UrlJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
}

async function getPlayAccessToken(): Promise<string> {
  if (cachedPlayAccessToken && cachedPlayAccessToken.expiresAt > Date.now() + 60_000) {
    return cachedPlayAccessToken.token;
  }
  const email = process.env.GAME_PLAY_SERVICE_ACCOUNT_EMAIL;
  const rawPrivateKey = process.env.GAME_PLAY_SERVICE_ACCOUNT_PRIVATE_KEY;
  if (!email || !rawPrivateKey) throw new Error('play_service_account_not_configured');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = base64UrlJson({ alg: 'RS256', typ: 'JWT' }) + '.' + base64UrlJson({
    iss: email,
    scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  });
  const signer = createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const privateKey = rawPrivateKey.replace(/\\n/g, '\n');
  const assertion = unsigned + '.' + signer.sign(privateKey).toString('base64url');
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error('play_oauth_token_failed');
  const payload = await response.json() as { access_token?: string; expires_in?: number };
  if (typeof payload.access_token !== 'string' ||
      typeof payload.expires_in !== 'number' || payload.expires_in < 60) {
    throw new Error('play_oauth_response_invalid');
  }
  cachedPlayAccessToken = {
    token: payload.access_token,
    expiresAt: Date.now() + payload.expires_in * 1000,
  };
  return payload.access_token;
}

async function playDeveloperGet(url: string): Promise<Response> {
  return fetch(url, {
    method: 'GET',
    headers: {
      Authorization: 'Bearer ' + await getPlayAccessToken(),
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(12_000),
  });
}

const VerifyPurchaseRequest = z.object({
  productId: z.enum(['no_ads_lifetime', 'double_income_lifetime', 'master_engineers_lifetime']),
  purchaseToken: z.string().min(16).max(4096).regex(/^[\x21-\x7E]+$/),
}).strict();

async function billingStatus(): Promise<Response> {
  if (process.env.GAME_PLAY_BILLING_ENABLED !== 'true' ||
      process.env.GAME_PLAY_PURCHASE_LEDGER_READY !== 'true' ||
      !process.env.GAME_PLAY_SERVICE_ACCOUNT_EMAIL ||
      !process.env.GAME_PLAY_SERVICE_ACCOUNT_PRIVATE_KEY) {
    return json(200, { ready: false, reason: 'billing_not_operator_enabled' });
  }
  try {
    // OAuth readiness only. Opening the Shop must not query or wake Neon.
    await getPlayAccessToken();
    return json(200, { ready: true });
  } catch {
    return json(200, { ready: false, reason: 'play_oauth_unavailable' });
  }
}

async function verifyPlayPurchase(db: Pool, request: Request): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  if (process.env.GAME_PLAY_BILLING_ENABLED !== 'true' ||
      process.env.GAME_PLAY_PURCHASE_LEDGER_READY !== 'true') {
    return json(503, { error: 'billing_not_operator_enabled', verified: false });
  }
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(contentLength) && contentLength > 8 * 1024) {
    return json(413, { error: 'request_too_large' });
  }
  let rawBody: string;
  try {
    const bounded = await readBoundedBody(request, 8 * 1024);
    if (bounded === null) return json(413, { error: 'request_too_large' });
    rawBody = bounded;
  } catch {
    return json(400, { error: 'invalid_request_body' });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json(400, { error: 'invalid_json' });
  }
  const parsed = VerifyPurchaseRequest.safeParse(payload);
  if (!parsed.success) return json(400, { error: 'invalid_purchase_request' });

  const productId = parsed.data.productId as PlayProductId;
  const purchaseToken = parsed.data.purchaseToken;
  const entitlement = PLAY_PRODUCT_ENTITLEMENTS[productId];
  const tokenHash = sha256(purchaseToken);
  const purchaseUrl = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/'
    + encodeURIComponent(PLAY_PACKAGE_NAME)
    + '/purchases/productsv2/tokens/'
    + encodeURIComponent(purchaseToken);

  let purchase: PlayProductPurchaseV2;
  try {
    const response = await playDeveloperGet(purchaseUrl);
    if (response.status === 400 || response.status === 404) {
      return json(400, { error: 'purchase_token_invalid', verified: false });
    }
    if (!response.ok) throw new Error('play_purchase_lookup_failed');
    purchase = await response.json() as PlayProductPurchaseV2;
  } catch {
    return json(503, { error: 'play_verification_unavailable', verified: false });
  }

  const purchaseState = purchase.purchaseStateContext?.purchaseState;
  if (purchaseState !== 'PURCHASED') {
    const storedState = purchaseState === 'PENDING' ? 2 : 1;
    try {
      await db.query(
        'UPDATE game_cloud.play_purchase_tokens SET purchase_state = $2, last_verified_at = now() WHERE purchase_token_hash = $1 AND product_id = $3',
        [tokenHash, storedState, productId],
      );
    } catch {
      return json(503, { error: 'billing_storage_not_ready', verified: false });
    }
    return json(200, {
      verified: false,
      productId,
      purchaseState: purchaseState === 'PENDING'
        ? 'pending'
        : purchaseState === 'CANCELLED' ? 'cancelled' : 'unknown',
      entitlements: [],
    });
  }

  if (!Array.isArray(purchase.productLineItem) ||
      !purchase.productLineItem.some(item => item.productId === productId)) {
    return json(400, { error: 'purchase_product_mismatch', verified: false });
  }
  const purchaseTimeMs = Date.parse(purchase.purchaseCompletionTime || '');
  const acknowledgementState = purchase.acknowledgementState;
  if (!Number.isSafeInteger(purchaseTimeMs) || purchaseTimeMs <= 0 ||
      (acknowledgementState !== 'ACKNOWLEDGEMENT_STATE_PENDING' &&
       acknowledgementState !== 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED')) {
    return json(502, { error: 'play_purchase_response_invalid', verified: false });
  }

  const ackStateCode = acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED' ? 1 : 0;
  const orderId = typeof purchase.orderId === 'string' ? purchase.orderId.slice(0, 200) : null;
  try {
    const saved = await db.query(
      'INSERT INTO game_cloud.play_purchase_tokens (purchase_token_hash, product_id, purchase_state, acknowledgement_state, purchase_time_ms, order_id, last_verified_at) VALUES ($1, $2, 0, $3, $4, $5, now()) ON CONFLICT (purchase_token_hash) DO UPDATE SET purchase_state = EXCLUDED.purchase_state, acknowledgement_state = EXCLUDED.acknowledgement_state, purchase_time_ms = EXCLUDED.purchase_time_ms, order_id = EXCLUDED.order_id, last_verified_at = now() WHERE game_cloud.play_purchase_tokens.product_id = EXCLUDED.product_id RETURNING purchase_token_hash',
      [tokenHash, productId, ackStateCode, purchaseTimeMs, orderId],
    );
    if (saved.rows.length === 0) {
      return json(409, { error: 'purchase_token_product_conflict', verified: false });
    }
  } catch {
    return json(503, { error: 'billing_storage_not_ready', verified: false });
  }

  // The Android client acknowledges only after it stores the verified entitlement.
  return json(200, {
    verified: true,
    productId,
    purchaseState: 'purchased',
    entitlements: [entitlement],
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

      if (route === 'billing/status' && request.method === 'GET') return billingStatus();
      if (route === 'billing/verify' &&
          (process.env.GAME_PLAY_BILLING_ENABLED !== 'true' ||
           process.env.GAME_PLAY_PURCHASE_LEDGER_READY !== 'true')) {
        return json(503, { error: 'billing_not_operator_enabled', verified: false });
      }

      const db = getPool();
      if (!db) return json(503, { error: 'cloud_api_not_configured' });
      if (route === 'session') return sessionRoute(db, request);
      if (route === 'save') return saveRoute(db, request);
      if (route === 'billing/verify') return verifyPlayPurchase(db, request);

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
