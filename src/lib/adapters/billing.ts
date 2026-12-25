import type { Purchase } from 'expo-iap';
import { PLAY_PRODUCT_IDS } from '../../engine/monetization';

const BILLING_API_BASE = 'https://api.ece-tycoon.sagaportal.online/api/cloud';
const PRODUCT_ENTITLEMENTS: Record<string, string> = {
  [PLAY_PRODUCT_IDS.noAdsLifetime]: 'no-forced-ads',
  [PLAY_PRODUCT_IDS.doubleIncomeLifetime]: 'double-income',
  [PLAY_PRODUCT_IDS.masterEngineersLifetime]: 'master-engineers',
};

export type VerifiedPurchaseResult = {
  verified: boolean;
  purchaseState: 'purchased' | 'pending' | 'cancelled' | 'unknown';
  productId: string;
  entitlements: string[];
};

export async function checkGooglePlayBillingReady(): Promise<boolean> {
  try {
    const response = await fetch(BILLING_API_BASE + '?route=billing/status', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return false;
    const payload = await response.json() as { ready?: boolean };
    return payload.ready === true;
  } catch {
    return false;
  }
}

export async function verifyGooglePlayPurchase(purchase: Purchase): Promise<VerifiedPurchaseResult> {
  const expectedEntitlement = PRODUCT_ENTITLEMENTS[purchase.productId];
  if (purchase.store !== 'google' || !expectedEntitlement) {
    throw new Error('This purchase does not match a supported Google Play product.');
  }
  const purchaseToken = purchase.purchaseToken;
  if (typeof purchaseToken !== 'string' || purchaseToken.length < 16 || purchaseToken.length > 4096) {
    throw new Error('Google Play did not provide a valid purchase token.');
  }
  const response = await fetch(BILLING_API_BASE + '?route=billing/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ productId: purchase.productId, purchaseToken }),
  });
  if (!response.ok) {
    throw new Error(response.status === 503
      ? 'Purchase verification is temporarily unavailable. The transaction has not been completed.'
      : 'Google Play could not verify this purchase.');
  }
  const payload = await response.json() as {
    verified?: boolean;
    productId?: string;
    purchaseState?: string;
    entitlements?: unknown;
  };
  const purchaseState = payload.purchaseState === 'purchased' ? 'purchased'
    : payload.purchaseState === 'pending' ? 'pending'
    : payload.purchaseState === 'cancelled' ? 'cancelled' : 'unknown';
  if (payload.productId !== purchase.productId) {
    throw new Error('The verified product does not match the selected store item.');
  }
  if (payload.verified !== true) {
    return { verified: false, purchaseState, productId: purchase.productId, entitlements: [] };
  }
  const entitlements = Array.isArray(payload.entitlements)
    ? payload.entitlements.filter((value): value is string => value === expectedEntitlement)
    : [];
  if (entitlements.length !== 1) {
    throw new Error('The server response did not contain the expected product entitlement.');
  }
  return { verified: true, purchaseState: 'purchased', productId: purchase.productId, entitlements };
}
