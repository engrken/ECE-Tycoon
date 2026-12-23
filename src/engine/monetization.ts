export const NO_ADS_PRODUCT_ID = 'no-forced-ads' as const;
export const AD_FREE_DAILY_REWARD_LIMIT = 5;
export const FREE_REWARDED_AD_DAILY_LIMIT = 3;
export const REWARDED_AD_COOLDOWN_MS = 10 * 60 * 1000;

export function canStartRewardedAd(dailyCount: number, lastShownAt: number, now: number): boolean {
  if (!Number.isSafeInteger(dailyCount) || dailyCount < 0 || dailyCount >= FREE_REWARDED_AD_DAILY_LIMIT) return false;
  if (!Number.isFinite(lastShownAt) || lastShownAt < 0 || !Number.isFinite(now) || now < 0) return false;
  if (lastShownAt === 0) return true;
  // A clock moved backwards must never shorten the waiting period.
  return now >= lastShownAt && now - lastShownAt >= REWARDED_AD_COOLDOWN_MS;
}

export function monotonicRewardedAdTimestamp(previousShownAt: number, shownAt: number): number | null {
  if (!Number.isSafeInteger(shownAt) || shownAt <= 0) return null;
  const previous = Number.isSafeInteger(previousShownAt) && previousShownAt >= 0 ? previousShownAt : 0;
  return Math.max(previous, shownAt);
}

export function rewardedAdsRemaining(dailyCount: number): number {
  if (!Number.isSafeInteger(dailyCount) || dailyCount < 0) return FREE_REWARDED_AD_DAILY_LIMIT;
  return Math.max(0, FREE_REWARDED_AD_DAILY_LIMIT - Math.min(FREE_REWARDED_AD_DAILY_LIMIT, dailyCount));
}

export function rewardedAdCooldownRemainingMs(lastShownAt: number, now: number): number {
  if (!Number.isFinite(lastShownAt) || lastShownAt < 0 || !Number.isFinite(now) || now < 0) {
    return REWARDED_AD_COOLDOWN_MS;
  }
  if (lastShownAt === 0) return 0;
  return Math.max(0, REWARDED_AD_COOLDOWN_MS - (now - lastShownAt));
}
// Local save JSON is editable and is never proof of a real purchase.
export function hasAdFreeEntitlement(_ownedPerks: readonly string[]): boolean {
  return false;
}
export function canClaimAdFreeReward(claims: number): boolean {
  return Number.isSafeInteger(claims) && claims >= 0 && claims < AD_FREE_DAILY_REWARD_LIMIT;
}
export function adFreeRewardsRemaining(claims: number): number {
  if (!Number.isSafeInteger(claims) || claims < 0) return AD_FREE_DAILY_REWARD_LIMIT;
  return Math.max(0, AD_FREE_DAILY_REWARD_LIMIT - Math.min(AD_FREE_DAILY_REWARD_LIMIT, claims));
}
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
