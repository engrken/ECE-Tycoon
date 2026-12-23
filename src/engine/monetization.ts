export const NO_ADS_PRODUCT_ID = 'no-forced-ads' as const;
export const AD_FREE_DAILY_REWARD_LIMIT = 5;
export const MOCK_PERMANENT_PRODUCT_IDS = [
  NO_ADS_PRODUCT_ID,
  'double-income',
  'master-engineers'
] as const;

export function hasAdFreeEntitlement(ownedPerks: readonly string[]): boolean {
  return ownedPerks.includes(NO_ADS_PRODUCT_ID);
}
export function canClaimAdFreeReward(claims: number): boolean {
  return Number.isSafeInteger(claims) && claims >= 0 && claims < AD_FREE_DAILY_REWARD_LIMIT;
}
export function adFreeRewardsRemaining(claims: number): number {
  if (!Number.isSafeInteger(claims) || claims < 0) return AD_FREE_DAILY_REWARD_LIMIT;
  return Math.max(0, AD_FREE_DAILY_REWARD_LIMIT - Math.min(AD_FREE_DAILY_REWARD_LIMIT, claims));
}

/** The allow-list for simulated purchases in the offline TEST build only. */
export function isKnownMockProductId(productId: string): boolean {
  if ((MOCK_PERMANENT_PRODUCT_IDS as readonly string[]).includes(productId)) return true;
  if (productId === 'gems-50' || productId === 'gems-125') return true;
  const creditsMatch = /^coins-([1-9][0-9]*)$/.exec(productId);
  return !!creditsMatch && Number.isSafeInteger(Number(creditsMatch[1]));
}

export function canGrantMockProduct(productId: string, ownedPerks: readonly string[]): boolean {
  if (!isKnownMockProductId(productId)) return false;
  const isPermanent = (MOCK_PERMANENT_PRODUCT_IDS as readonly string[]).includes(productId);
  return !isPermanent || !ownedPerks.includes(productId);
}
