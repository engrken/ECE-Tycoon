import type { GameState } from '../types/game';

export const NO_ADS_PRODUCT_ID = 'no-forced-ads' as const;
export const PLAY_PRODUCT_IDS = {
  noAdsLifetime: 'no_ads_lifetime',
  doubleIncomeLifetime: 'double_income_lifetime',
  masterEngineersLifetime: 'master_engineers_lifetime',
} as const;
export const AD_FREE_DAILY_REWARD_LIMIT = 5;
export const FREE_REWARDED_AD_DAILY_LIMIT = 3;
export const REWARDED_AD_COOLDOWN_MS = 10 * 60 * 1000;

// Only these server-verified lifetime Play products survive a gameplay reset.
const VERIFIED_PURCHASE_ENTITLEMENTS = new Set([
  'no-forced-ads',
  'double-income',
  'master-engineers',
]);

export function sanitizeVerifiedEntitlements(perks: readonly string[]): string[] {
  return [...new Set(perks.filter(perk => VERIFIED_PURCHASE_ENTITLEMENTS.has(perk)))];
}

export function canStartRewardedAd(dailyCount: number, lastShownAt: number, now: number): boolean {
  if (!Number.isSafeInteger(dailyCount) || dailyCount < 0 || dailyCount >= FREE_REWARDED_AD_DAILY_LIMIT) return false;
  if (!Number.isFinite(lastShownAt) || lastShownAt < 0 || !Number.isFinite(now) || now < 0) return false;
  if (lastShownAt === 0) return true;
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
// The backend must confirm Play ownership before an entitlement can become active.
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

/**
 * External saves do not control purchase ownership or monetization usage counters.
 * Preserve only the entitlement and daily policy state already trusted on this device.
 */
export function mergeTrustedMonetizationState(
  imported: GameState,
  local: GameState,
  today = new Date().toDateString()
): GameState {
  const sameLocalDay = local.dailyPullResetDate === today;
  return {
    ...imported,
    ownedPerks: sanitizeVerifiedEntitlements(local.ownedPerks),
    dailyAdFreeClaims: sameLocalDay ? local.dailyAdFreeClaims : 0,
    dailyRewardedAdsShown: sameLocalDay ? local.dailyRewardedAdsShown : 0,
    // Preserve the last shown timestamp across midnight so cooldown is not shortened.
    lastRewardedAdAt: local.lastRewardedAdAt,
    dailyPullResetDate: today,
  };
}

/** Each speed or income claim adds five minutes; a boost holds at most twenty. */
export const BOOST_STEP_MS = 5 * 60_000;
export const BOOST_MAX_MS = 20 * 60_000;
/** A claim is only offered when the whole five minutes still fits. */
export const canExtendBoost = (endsAt: number, now: number) => Math.max(0, endsAt - now) <= BOOST_MAX_MS - BOOST_STEP_MS;
export const extendBoost = (endsAt: number, now: number) => Math.max(now, endsAt) + BOOST_STEP_MS;
