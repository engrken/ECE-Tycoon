import * as SecureStore from 'expo-secure-store';
import type { GameState } from '../../types/game';

const API_BASE_URL = 'https://api.ece-tycoon.sagaportal.online';
const SECURE_STORE_KEY = 'bench-to-fab.cloud-session.v1';
const SESSION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{40,64}$/;

export type CloudSessionInfo = {
  guestId: string;
  expiresAt: string;
};

type StoredCloudSession = CloudSessionInfo & { token: string };

export type CloudSaveSnapshot = {
  save: unknown | null;
  revision: number;
  updatedAt: string | null;
  schemaVersion: number | null;
  contentVersion: string | null;
};

export type CloudSaveWriteResult = { revision: number; updatedAt: string };

type ApiErrorPayload = { error?: string; message?: string };

export class CloudSaveApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code = 'cloud_api_error') {
    super(message);
    this.name = 'CloudSaveApiError';
    this.status = status;
    this.code = code;
  }
}

async function readStoredSession(): Promise<StoredCloudSession | null> {
  const raw = await SecureStore.getItemAsync(SECURE_STORE_KEY);
  if (!raw) return null;

  try {
    const value = JSON.parse(raw) as Partial<StoredCloudSession>;
    if (
      typeof value.token !== 'string' ||
      !SESSION_TOKEN_PATTERN.test(value.token) ||
      typeof value.guestId !== 'string' ||
      typeof value.expiresAt !== 'string' ||
      !Number.isFinite(Date.parse(value.expiresAt))
    ) {
      await SecureStore.deleteItemAsync(SECURE_STORE_KEY);
      return null;
    }
    return value as StoredCloudSession;
  } catch {
    await SecureStore.deleteItemAsync(SECURE_STORE_KEY);
    return null;
  }
}

export async function getStoredCloudSession(): Promise<CloudSessionInfo | null> {
  const session = await readStoredSession();
  return session ? { guestId: session.guestId, expiresAt: session.expiresAt } : null;
}

async function authorizedRequest<T>(
  path: 'session' | 'save',
  method: 'GET' | 'PUT' | 'DELETE',
  body?: unknown,
): Promise<T> {
  const session = await readStoredSession();
  if (!session) throw new CloudSaveApiError('Enable Cloud Save on this device first.', 401, 'session_missing');

  const headers: Record<string, string> = { Authorization: 'Bearer ' + session.token };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(API_BASE_URL + '/api/cloud/' + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const error = (payload && typeof payload === 'object' ? payload : {}) as ApiErrorPayload;
    if (response.status === 401 && error.error === 'session_expired_or_revoked') {
      await SecureStore.deleteItemAsync(SECURE_STORE_KEY);
    }
    const message =
      typeof error.message === 'string'
        ? error.message
        : error.error === 'session_expired_or_revoked'
          ? 'This device cloud session has expired. A new guest session is required.'
          : error.error === 'save_conflict'
            ? 'The cloud copy changed since it was checked. Fetch it again before uploading.'
            : 'Cloud Save is temporarily unavailable. Check your connection and try again.';
    throw new CloudSaveApiError(message, response.status, error.error || 'cloud_api_error');
  }

  return payload as T;
}

export async function createGuestCloudSession(): Promise<CloudSessionInfo> {
  const secureStoreAvailable = await SecureStore.isAvailableAsync();
  if (!secureStoreAvailable) {
    throw new CloudSaveApiError('Secure device storage is not available on this device. Guest Cloud Save was not created.', 503, 'secure_store_unavailable');
  }

  const response = await fetch(API_BASE_URL + '/api/cloud/session', {
    method: 'POST',
    headers: { Accept: 'application/json' },
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || typeof payload !== 'object') {
    const error = (payload && typeof payload === 'object' ? payload : {}) as ApiErrorPayload;
    throw new CloudSaveApiError(
      error.message || 'Could not create a guest cloud session. Try again later.',
      response.status,
      error.error || 'guest_creation_failed',
    );
  }

  const result = payload as { guestId?: string; token?: string; expiresAt?: string };
  if (
    typeof result.guestId !== 'string' ||
    typeof result.token !== 'string' ||
    !SESSION_TOKEN_PATTERN.test(result.token) ||
    typeof result.expiresAt !== 'string' ||
    !Number.isFinite(Date.parse(result.expiresAt))
  ) {
    throw new CloudSaveApiError('The cloud service returned an invalid guest session.', 502, 'invalid_session_response');
  }

  const stored: StoredCloudSession = {
    guestId: result.guestId,
    token: result.token,
    expiresAt: result.expiresAt,
  };

  try {
    await SecureStore.setItemAsync(SECURE_STORE_KEY, JSON.stringify(stored));
  } catch {
    // Do not leave an account the player cannot authenticate to from this device.
    await fetch(API_BASE_URL + '/api/cloud/session', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + stored.token },
    }).catch(() => undefined);
    await SecureStore.deleteItemAsync(SECURE_STORE_KEY).catch(() => undefined);
    throw new CloudSaveApiError(
      'The guest account was created but this device could not store its token securely. A cleanup request was attempted but its completion could not be confirmed; retry only after checking the connection. Any unused account will also qualify for the server's later expiry cleanup.',
      503,
      'secure_store_write_failed',
    );
  }
  return { guestId: stored.guestId, expiresAt: stored.expiresAt };
}

export function fetchGuestCloudSave(): Promise<CloudSaveSnapshot> {
  return authorizedRequest<CloudSaveSnapshot>('save', 'GET');
}

export function uploadGuestCloudSave(
  save: GameState,
  expectedRevision: number,
): Promise<CloudSaveWriteResult> {
  return authorizedRequest<CloudSaveWriteResult>('save', 'PUT', { save, expectedRevision });
}

export async function deleteGuestCloudAccount(): Promise<void> {
  await authorizedRequest<void>('session', 'DELETE');
  await SecureStore.deleteItemAsync(SECURE_STORE_KEY);
}
