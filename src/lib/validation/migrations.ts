import { SAVE_SCHEMA_VERSION, CONTENT_VERSION } from '../config';
import { FLOOR_UPGRADES, RD_UPGRADES } from '../../data/upgrades';
import { ENGINEERS } from '../../data/engineers';
import { DAILY_TASKS } from '../../data/tasks';
import { COUNTRY_CAMPAIGNS, INITIAL_COUNTRY_ID } from '../../data/countries';
import type { CountryCampaignProgress, FacilityState, GameState } from '../../types/game';
import type { FlowState } from '../../engine/flow/types';
import { isFlowState } from '../../engine/flow/validate';
import { FLOW_UPGRADES } from '../../engine/flow/config';
import { facilityScale, upgradeCost } from '../../engine/economy';
import { AD_FREE_DAILY_REWARD_LIMIT, FREE_REWARDED_AD_DAILY_LIMIT } from '../../engine/monetization';
import { batchCapacity } from '../../engine/prestige';
import { MAX_CAREER_LEVEL, xpForNextLevel } from '../../engine/progression';
import { MAX_SAVE_PROGRESSION_LEVEL } from '../../engine/safeNumbers';

const aliases: Record<string, string> = { garage: 'garage-bench', 'base-bench': 'garage-bench' };
const defaults: GameState = {
  saveVersion: SAVE_SCHEMA_VERSION, contentVersion: CONTENT_VERSION, activeCountryId: INITIAL_COUNTRY_ID, countryCampaigns: {}, credits: 420, gems: 3, patentCredits: 0,
  careerXp: 0, careerLevel: 1, totalCareerXpEarned: 0, prestigeCount: 0, wildcardShards: 0, runLifetimeCredits: 420,
  lastSavedAt: 0, pendingOfflineCredits: 0, pendingOfflineMs: 0, unlockedFacilityIds: ['garage-bench'], activeFacilityId: 'garage-bench',
  upgradeLevels: {}, rdLevels: {}, engineerIds: [], engineerStars: {}, engineerMastery: {}, activeTeam: {}, equipmentIds: [], ownedPerks: [],
  boostEndsAt: 0, speedBoostEndsAt: 0, batchProgress: 0, totalDispatches: 0, boardsInspected: 0,
  totalPlaySeconds: 0, campaignPlaySeconds: 0, tasksClaimed: [], dailyDispatches: 0, dailyBoardsInspected: 0, dailyPlaySeconds: 0,
  dailyUpgradeCount: 0, dailyResearchCount: 0, dailyCollectionCount: 0, dailyTaskGemsClaimed: 0, dailyTaskGemRewards: {}, dailyGemClaims: 0, dailyAdFreeClaims: 0, dailyRewardedAdsShown: 0, lastRewardedAdAt: 0,
  dailyRewardClaimed: 0, dailyRewardStreak: 0, lastDailyClaimAt: 0, dailyEngineerPulls: 0,
  dailyEquipmentPulls: 0, dailyPullResetDate: '', totalUpgradesPurchased: 0,
  totalResearchPurchased: 0, totalFacilityUnlocks: 0,
  facilityStates: {}, patentNodes: [], settings: { music: 55, sounds: 75, mute: false, haptics: true, unitPaths: true },
  lastSeenContentVersion: '', tutorialCompleted: false
};
const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const asNonNegativeIntRecord = (value: unknown, maximum = MAX_SAVE_PROGRESSION_LEVEL): Record<string, number> => {
  const result: Record<string, number> = {};
  for (const [key, item] of Object.entries(asRecord(value))) {
    if (typeof item === 'number' && Number.isSafeInteger(item) && item >= 0) {
      result[key] = Math.min(item, maximum);
    }
  }
  return result;
};
function normalizeFacilityStates(value: unknown): Record<string, FacilityState> {
  const result: Record<string, FacilityState> = {};
  for (const [id, item] of Object.entries(asRecord(value))) {
    const record = asRecord(item);
    result[id] = { upgradeLevels: asNonNegativeIntRecord(record.upgradeLevels), flow: normalizeFlow(record.flow) };
  }
  return result;
}
/** A damaged factory snapshot restarts the line; it never blocks loading a player's progress. */
function normalizeFlow(value: unknown): FlowState | undefined {
  return isFlowState(value) ? value : undefined;
}
function normalizeCountryCampaign(value: unknown): CountryCampaignProgress | null {
  const record = asRecord(value);
  const numeric = ['credits', 'patentCredits', 'runLifetimeCredits', 'boostEndsAt', 'speedBoostEndsAt', 'batchProgress', 'campaignPlaySeconds'];
  if (numeric.some(key => typeof record[key] !== 'number' || !Number.isFinite(record[key]) || (record[key] as number) < 0)) return null;
  if (typeof record.prestigeCount !== 'number' || !Number.isSafeInteger(record.prestigeCount) || record.prestigeCount < 0) return null;
  if (typeof record.activeFacilityId !== 'string' || !Array.isArray(record.unlockedFacilityIds)) return null;
  const unlockedFacilityIds = [...new Set(record.unlockedFacilityIds
    .filter((id): id is string => typeof id === 'string')
    .map(id => aliases[id] || id))];
  if (!unlockedFacilityIds.includes('garage-bench')) unlockedFacilityIds.unshift('garage-bench');
  const requestedActiveFacilityId = aliases[record.activeFacilityId] || record.activeFacilityId;
  const activeFacilityId = unlockedFacilityIds.includes(requestedActiveFacilityId)
    ? requestedActiveFacilityId : unlockedFacilityIds[0] || 'garage-bench';
  const normalized: CountryCampaignProgress = {
    credits: record.credits as number,
    patentCredits: record.patentCredits as number,
    prestigeCount: record.prestigeCount,
    runLifetimeCredits: record.runLifetimeCredits as number,
    unlockedFacilityIds,
    activeFacilityId,
    upgradeLevels: asNonNegativeIntRecord(record.upgradeLevels),
    rdLevels: asNonNegativeIntRecord(record.rdLevels),
    facilityStates: normalizeFacilityStates(record.facilityStates),
    boostEndsAt: record.boostEndsAt as number,
    speedBoostEndsAt: record.speedBoostEndsAt as number,
    batchProgress: record.batchProgress as number,
    campaignPlaySeconds: record.campaignPlaySeconds as number,
    patentNodes: Array.isArray(record.patentNodes)
      ? [...new Set(record.patentNodes.filter((node): node is string => typeof node === 'string'))]
      : [],
    flow: normalizeFlow(record.flow)
  };
  if (normalized.batchProgress >= batchCapacity(normalized)) return null;
  return normalized;
}
const sumLevels = (value: unknown) => Object.values(asRecord(value)).reduce<number>(
  (total, level) => total + (typeof level === 'number' && Number.isFinite(level) && level > 0 ? Math.floor(level) : 0), 0
);
function migrateV0ToV1(source: Record<string, unknown>): Record<string, unknown> {
  const migrated = { ...defaults, ...source, saveVersion: 1 };
  const oldFacility = String(migrated.activeFacilityId || 'garage-bench');
  migrated.activeFacilityId = aliases[oldFacility] || oldFacility;
  if (Array.isArray(migrated.unlockedFacilityIds)) {
    migrated.unlockedFacilityIds = [...new Set(migrated.unlockedFacilityIds.map(id => aliases[String(id)] || String(id)))];
  }
  return migrated;
}
function migrateV1ToV2(source: Record<string, unknown>): Record<string, unknown> {
  const unlocked = Array.isArray(source.unlockedFacilityIds) ? source.unlockedFacilityIds : ['garage-bench'];
  return {
    ...source,
    totalUpgradesPurchased: Math.max(typeof source.totalUpgradesPurchased === 'number' ? source.totalUpgradesPurchased : 0, sumLevels(source.upgradeLevels)),
    totalResearchPurchased: Math.max(typeof source.totalResearchPurchased === 'number' ? source.totalResearchPurchased : 0, sumLevels(source.rdLevels)),
    totalFacilityUnlocks: Math.max(typeof source.totalFacilityUnlocks === 'number' ? source.totalFacilityUnlocks : 0, Math.max(0, unlocked.length - 1)),
    saveVersion: 2
  };
}
function migrateV2ToV3(source: Record<string, unknown>): Record<string, unknown> {
  return { ...source, engineerMastery: asRecord(source.engineerMastery), saveVersion: 3 };
}
function migrateV3ToV4(source: Record<string, unknown>): Record<string, unknown> {
  const claimedTasks = Array.isArray(source.tasksClaimed) ? source.tasksClaimed.map(String) : [];
  const legacyRewards = Object.fromEntries(DAILY_TASKS.filter(task => claimedTasks.includes(task.id)).map(task => [task.id, task.reward]));
  const legacyTotal = Math.min(10, Object.values(legacyRewards).reduce((sum, value) => sum + value, 0));
  const total = typeof source.dailyTaskGemsClaimed === 'number' && Number.isInteger(source.dailyTaskGemsClaimed)
    ? Math.max(0, Math.min(10, source.dailyTaskGemsClaimed)) : legacyTotal;
  const existingRewards = asNonNegativeIntRecord(source.dailyTaskGemRewards);
  return { ...source, dailyTaskGemsClaimed: total,
    dailyTaskGemRewards: Object.keys(existingRewards).length ? existingRewards : legacyRewards,
    saveVersion: 4 };
}
function migrateV4ToV5(source: Record<string, unknown>): Record<string, unknown> {
  const activeCountryId = typeof source.activeCountryId === 'string' && /^[a-z0-9-]{2,64}$/.test(source.activeCountryId)
    ? source.activeCountryId : 'philippines';
  return { ...source, activeCountryId, saveVersion: 5 };
}
function migrateV5ToV6(source: Record<string, unknown>): Record<string, unknown> {
  return { ...source, countryCampaigns: asRecord(source.countryCampaigns), saveVersion: 6 };
}
function migrateV6ToV7(source: Record<string, unknown>): Record<string, unknown> {
  const requestedCountry = typeof source.activeCountryId === 'string' ? source.activeCountryId : INITIAL_COUNTRY_ID;
  const activeCountryId = COUNTRY_CAMPAIGNS.some(country => country.id === requestedCountry && country.status === 'active')
    ? requestedCountry : INITIAL_COUNTRY_ID;
  const legacyPatentNodes = Array.isArray(source.patentNodes)
    ? [...new Set(source.patentNodes.filter((node): node is string => typeof node === 'string'))]
    : [];
  const campaigns: Record<string, unknown> = {};
  for (const [countryId, value] of Object.entries(asRecord(source.countryCampaigns))) {
    if (!/^[a-z0-9-]{2,64}$/.test(countryId)) continue;
    campaigns[countryId] = {
      ...asRecord(value),
      patentNodes: countryId === activeCountryId ? legacyPatentNodes : []
    };
  }
  return { ...source, activeCountryId, countryCampaigns: campaigns, patentNodes: legacyPatentNodes, saveVersion: 7 };
}

function migrateV7ToV8(source: Record<string, unknown>): Record<string, unknown> {
  const seconds = (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
  const campaigns: Record<string, unknown> = {};
  for (const [countryId, value] of Object.entries(asRecord(source.countryCampaigns))) {
    if (!/^[a-z0-9-]{2,64}$/.test(countryId)) continue;
    const record = asRecord(value);
    // Schema v7 stored only player-wide playtime; do not copy it into any country's timer.
    campaigns[countryId] = { ...record, campaignPlaySeconds: seconds(record.campaignPlaySeconds) };
  }
  return {
    ...source,
    campaignPlaySeconds: seconds(source.campaignPlaySeconds),
    countryCampaigns: campaigns,
    saveVersion: 8
  };
}

function migrateV8ToV9(source: Record<string, unknown>): Record<string, unknown> {
  const rawClaims = source.dailyAdFreeClaims;
  const dailyAdFreeClaims = typeof rawClaims === 'number' && Number.isSafeInteger(rawClaims) && rawClaims >= 0
    ? Math.min(AD_FREE_DAILY_REWARD_LIMIT, rawClaims)
    : 0;
  return { ...source, dailyAdFreeClaims, saveVersion: 9 };
}
function migrateV9ToV10(source: Record<string, unknown>): Record<string, unknown> {
  const rawCount = source.dailyRewardedAdsShown;
  const dailyRewardedAdsShown = typeof rawCount === 'number' && Number.isSafeInteger(rawCount) && rawCount >= 0
    ? Math.min(FREE_REWARDED_AD_DAILY_LIMIT, rawCount)
    : 0;
  const rawTimestamp = source.lastRewardedAdAt;
  const lastRewardedAdAt = typeof rawTimestamp === 'number' && Number.isFinite(rawTimestamp) && rawTimestamp >= 0
    ? rawTimestamp
    : 0;
  return { ...source, dailyRewardedAdsShown, lastRewardedAdAt, saveVersion: 10 };
}

function migrateV10ToV11(source: Record<string, unknown>): Record<string, unknown> {
  return {
    ...source,
    // These were locally simulated purchases/rewards, not verified store transactions.
    ownedPerks: [],
    dailyAdFreeClaims: 0,
    dailyRewardedAdsShown: 0,
    lastRewardedAdAt: 0,
    dailyGemClaims: 0,
    dailyEngineerPulls: 0,
    dailyEquipmentPulls: 0,
    saveVersion: 11
  };
}
function migrateV11ToV12(source: Record<string, unknown>): Record<string, unknown> {
  // Existing players have already passed the first-run flow; do not interrupt
  // their established saves with a mandatory tutorial after updating.
  return { ...source, tutorialCompleted: true, saveVersion: 12 };
}

// The shared batch bar is retired. Its partial progress is dropped, never converted into a reward.
function migrateV12ToV13(source: Record<string, unknown>): Record<string, unknown> {
  const campaigns: Record<string, unknown> = {};
  for (const [countryId, value] of Object.entries(asRecord(source.countryCampaigns))) {
    campaigns[countryId] = { ...asRecord(value), batchProgress: 0, flow: undefined };
  }
  return { ...source, countryCampaigns: campaigns, batchProgress: 0, flow: undefined, saveVersion: 13 };
}

/**
 * v14 removes mastery and lowers upgrade limits. Levels past a new limit are refunded at the
 * price paid for them, and shards (including those spent on engineer mastery) become Gems.
 */
function refundOverLimit(record: Record<string, unknown>): Record<string, unknown> {
  let refund = 0;
  const trim = (value: unknown, items: { id: string; baseCost: number; growth: number; max: number }[]) => {
    const levels = asNonNegativeIntRecord(value);
    for (const item of items) {
      const owned = levels[item.id] || 0;
      for (let level = item.max; level < owned && refund < Number.MAX_SAFE_INTEGER; level += 1) {
        refund += upgradeCost(item.baseCost, item.growth, level);
      }
      if (owned > item.max) levels[item.id] = item.max;
    }
    return levels;
  };
  const upgradeLevels = trim(record.upgradeLevels, FLOW_UPGRADES);
  const rdLevels = trim(record.rdLevels, RD_UPGRADES);
  const credits = typeof record.credits === 'number' ? record.credits : 0;
  return { ...record, upgradeLevels, rdLevels, facilityStates: {},
    credits: refund ? Math.min(Number.MAX_SAFE_INTEGER, credits + refund) : record.credits };
}
/** Earnings an older version was still holding for the player are added to the balance once. */
function payHeldOffline(source: Record<string, unknown>) {
  const held = Math.floor(Number(source.pendingOfflineCredits)) || 0;
  const add = (value: unknown) => Math.min(Number.MAX_SAFE_INTEGER, (Number(value) || 0) + Math.max(0, held));
  return held > 0 ? { credits: add(source.credits), runLifetimeCredits: add(source.runLifetimeCredits), pendingOfflineCredits: 0, pendingOfflineMs: 0 } : {};
}

function migrateV13ToV14(source: Record<string, unknown>): Record<string, unknown> {
  const spent = Object.values(asNonNegativeIntRecord(source.engineerMastery))
    .reduce((sum, rank) => sum + rank * (rank + 2), 0); // 3 + 5 + 7 ... shards
  const shards = typeof source.wildcardShards === 'number' && source.wildcardShards > 0 ? source.wildcardShards : 0;
  const gems = typeof source.gems === 'number' ? source.gems : defaults.gems;
  const campaigns: Record<string, unknown> = {};
  for (const [countryId, value] of Object.entries(asRecord(source.countryCampaigns))) {
    campaigns[countryId] = refundOverLimit(asRecord(value));
  }
  const refunded = refundOverLimit({ ...source, credits: source.credits ?? defaults.credits });
  return { ...refunded, countryCampaigns: campaigns,
    gems: Math.min(Number.MAX_SAFE_INTEGER, gems + shards + spent), wildcardShards: 0, engineerMastery: {},
    ...payHeldOffline(refunded), saveVersion: 14 };
}

/** v15 retires three front-area upgrades. Whatever was paid for their levels is returned. */
const RETIRED_UPGRADES = [
  { id: 'revenue-unit', baseCost: 65, growth: 1.19 },
  { id: 'facility-revenue', baseCost: 60, growth: 1.19 },
  { id: 'instant-fix', baseCost: 100, growth: 1.22 }
];

function migrateV14ToV15(source: Record<string, unknown>, paidUnscaled: boolean): Record<string, unknown> {
  const refundRecord = (record: Record<string, unknown>): Record<string, unknown> => {
    let refund = 0;
    // Version 14 charged a quarter of the list price, scaled by the facility.
    const strip = (value: unknown, facilityId: unknown) => {
      const levels = asNonNegativeIntRecord(value);
      const rate = paidUnscaled ? 1 : 0.25 * facilityScale(typeof facilityId === 'string' ? facilityId : 'garage-bench');
      for (const item of RETIRED_UPGRADES) {
        for (let level = 0; level < (levels[item.id] || 0) && refund < Number.MAX_SAFE_INTEGER; level += 1) {
          refund += upgradeCost(item.baseCost * rate, item.growth, level);
        }
        delete levels[item.id];
      }
      return levels;
    };
    const facilityStates = Object.fromEntries(Object.entries(asRecord(record.facilityStates)).map(([id, state]) =>
      [id, { ...asRecord(state), upgradeLevels: strip(asRecord(state).upgradeLevels, id) }]));
    const upgradeLevels = strip(record.upgradeLevels, record.activeFacilityId);
    const credits = typeof record.credits === 'number' ? record.credits : 0;
    return { ...record, upgradeLevels, facilityStates,
      credits: refund ? Math.min(Number.MAX_SAFE_INTEGER, credits + refund) : record.credits };
  };
  const countryCampaigns = Object.fromEntries(Object.entries(asRecord(source.countryCampaigns))
    .map(([id, value]) => [id, refundRecord(asRecord(value))]));
  return { ...refundRecord(source), countryCampaigns, saveVersion: 15 };
}

export function migrateSave(raw: unknown): GameState {
  const isFreshSave = raw == null;
  const old = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? raw as Partial<GameState> & Record<string, unknown> : {};
  if (old.saveVersion !== undefined && (typeof old.saveVersion !== 'number' || !Number.isInteger(old.saveVersion) || old.saveVersion < 0)) {
    throw new Error('Invalid save schema version');
  }
  const sourceVersion = typeof old.saveVersion === 'number' ? old.saveVersion : 0;
  if (sourceVersion > SAVE_SCHEMA_VERSION) throw new Error('This save was created by a newer game version. Update the game before loading it.');
  let migrated: Record<string, unknown> = { ...old };
  for (let version = sourceVersion; version < SAVE_SCHEMA_VERSION; version += 1) {
    if (version === 0) migrated = migrateV0ToV1(migrated);
    else if (version === 1) migrated = migrateV1ToV2(migrated);
    else if (version === 2) migrated = migrateV2ToV3(migrated);
    else if (version === 3) migrated = migrateV3ToV4(migrated);
    else if (version === 4) migrated = migrateV4ToV5(migrated);
    else if (version === 5) migrated = migrateV5ToV6(migrated);
    else if (version === 6) migrated = migrateV6ToV7(migrated);
    else if (version === 7) migrated = migrateV7ToV8(migrated);
    else if (version === 8) migrated = migrateV8ToV9(migrated);
    else if (version === 9) migrated = migrateV9ToV10(migrated);
    else if (version === 10) migrated = migrateV10ToV11(migrated);
    else if (version === 11) migrated = migrateV11ToV12(migrated);
    else if (version === 12) migrated = migrateV12ToV13(migrated);
    else if (version === 13 && !isFreshSave) migrated = migrateV13ToV14(migrated);
    else if (version === 14 && !isFreshSave) migrated = migrateV14ToV15(migrated, sourceVersion < 14);
  }
  const floorIds = Object.values(FLOOR_UPGRADES).flat().map(item => item.id);
  const rdIds = RD_UPGRADES.map(item => item.id);
  const engineerIds = ENGINEERS.map(item => item.id);
  const current = { ...defaults, ...migrated } as GameState;
  current.saveVersion = SAVE_SCHEMA_VERSION;
  current.contentVersion = CONTENT_VERSION;
  for (const key of ['pendingOfflineCredits', 'pendingOfflineMs'] as const) {
    if (!Number.isFinite(current[key]) || current[key] < 0) current[key] = 0;
  }
  current.tutorialCompleted = isFreshSave ? false
    : typeof old.tutorialCompleted === 'boolean' ? old.tutorialCompleted : true;
  if (typeof current.activeCountryId !== 'string' || !COUNTRY_CAMPAIGNS.some(country => country.id === current.activeCountryId && country.status === 'active')) current.activeCountryId = INITIAL_COUNTRY_ID;
  current.upgradeLevels = { ...Object.fromEntries(floorIds.map(id => [id, 0])), ...asNonNegativeIntRecord(current.upgradeLevels) };
  current.rdLevels = { ...Object.fromEntries(rdIds.map(id => [id, 0])), ...asNonNegativeIntRecord(current.rdLevels) };
  current.engineerStars = { ...Object.fromEntries(engineerIds.map(id => [id, 0])), ...asNonNegativeIntRecord(current.engineerStars, 5) };
  current.engineerMastery = { ...Object.fromEntries(engineerIds.map(id => [id, 0])), ...asNonNegativeIntRecord(current.engineerMastery) };
  current.dailyTaskGemRewards = asNonNegativeIntRecord(current.dailyTaskGemRewards, 10);
  current.patentNodes = Array.isArray(current.patentNodes)
    ? [...new Set(current.patentNodes.filter((node): node is string => typeof node === 'string'))]
    : [];
  if (!Number.isSafeInteger(current.careerLevel) || current.careerLevel < 1 || current.careerLevel > MAX_CAREER_LEVEL) {
    throw new Error('Invalid career level in save data.');
  }
  if (!Number.isFinite(current.careerXp) || current.careerXp < 0 || current.careerXp >= xpForNextLevel(current.careerLevel)) {
    throw new Error('Invalid career XP progress in save data.');
  }
  if (!Number.isFinite(current.batchProgress) || current.batchProgress < 0 || current.batchProgress >= batchCapacity(current)) {
    throw new Error('Invalid batch progress in save data.');
  }
  if (!Array.isArray(current.unlockedFacilityIds)) throw new Error('Invalid unlocked facility list');
  current.unlockedFacilityIds = [...new Set(current.unlockedFacilityIds.map(id => aliases[String(id)] || String(id)))];
  if (!current.unlockedFacilityIds.includes('garage-bench')) current.unlockedFacilityIds.unshift('garage-bench');
  if (!current.unlockedFacilityIds.includes(current.activeFacilityId)) current.activeFacilityId = current.unlockedFacilityIds[0] || 'garage-bench';
  current.facilityStates = normalizeFacilityStates(current.facilityStates);
  const preservedCampaigns: Record<string, CountryCampaignProgress> = {};
  for (const [countryId, value] of Object.entries(asRecord(current.countryCampaigns))) {
    if (!/^[a-z0-9-]{2,64}$/.test(countryId)) continue;
    const progress = normalizeCountryCampaign(value);
    if (progress) preservedCampaigns[countryId] = progress;
  }
  preservedCampaigns[current.activeCountryId] = {
    credits: current.credits,
    patentCredits: current.patentCredits,
    prestigeCount: current.prestigeCount,
    runLifetimeCredits: current.runLifetimeCredits,
    unlockedFacilityIds: [...current.unlockedFacilityIds],
    activeFacilityId: current.activeFacilityId,
    upgradeLevels: { ...current.upgradeLevels },
    rdLevels: { ...current.rdLevels },
    facilityStates: current.facilityStates,
    boostEndsAt: current.boostEndsAt,
    speedBoostEndsAt: current.speedBoostEndsAt,
    batchProgress: current.batchProgress,
    campaignPlaySeconds: current.campaignPlaySeconds,
    patentNodes: [...current.patentNodes],
    flow: current.flow
  };
  current.countryCampaigns = preservedCampaigns;
  current.flow = normalizeFlow(current.flow);
  current.countryCampaigns[current.activeCountryId].flow = current.flow;
  current.settings = { ...defaults.settings, ...(current.settings || {}) };
  return current;
}


/**
 * External save files and cloud payloads are editable data, not proof of Google Play
 * ownership or trusted monetization usage. Strip all such values and merge only the
 * entitlements and daily policy state already trusted on this device.
 */
export function migrateImportedSave(raw: unknown): GameState {
  const imported = migrateSave(raw);
  imported.ownedPerks = [];
  imported.pendingOfflineCredits = 0;
  imported.pendingOfflineMs = 0;
  // External saves cannot decide whether the player has consumed today's No Ads claims,
  // set the rewarded-ad impression cap, or move the cooldown clock.
  imported.dailyAdFreeClaims = 0;
  imported.dailyRewardedAdsShown = 0;
  imported.lastRewardedAdAt = 0;
  imported.dailyPullResetDate = new Date().toDateString();
  return imported;
}
