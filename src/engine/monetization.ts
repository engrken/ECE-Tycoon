export const NO_ADS_PRODUCT_ID = 'no-forced-ads' as const;
export const AD_FREE_DAILY_REWARD_LIMIT = 5;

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
