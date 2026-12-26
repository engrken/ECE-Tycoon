import { create } from 'zustand';
import type { GameState } from '../types/game';
import { migrateSave } from '../lib/validation/migrations';
import { loadSave, persistSave, clearSave } from '../lib/adapters/storage';
import { incomePerMinute, researchCost, upgradeCost } from '../engine/economy';
import { runFactory } from '../engine/flow/apply';
import { createFlow } from '../engine/flow/simulate';
import { FLOW_UPGRADES, SIDE_ROOMS, needsRoom } from '../engine/flow/config';
import type { FlowSummary } from '../engine/flow/types';
import { applyCareerXp } from '../engine/progression';
import { FACILITIES, getSectorUnlockStatus } from '../data/facilities';
import { RD_UPGRADES } from '../data/upgrades';
import { ENGINEERS } from '../data/engineers';
import { EQUIPMENT } from '../data/equipment';
import { PATENT_NODES } from '../data/prestige';
import { calculateTapeOut, countElapsedIntervals } from '../engine/prestige';
import { BASE_OFFLINE_CAP_MS, CONTENT_VERSION } from '../lib/config';
import { DAILY_TASKS } from '../data/tasks';
import { ENGINEER_GACHA_RATES, EQUIPMENT_GACHA_RATES, equipmentRarity, pickByRarity, rollRarity, withPatentDropBonus } from '../engine/gacha';
import { engineerMasteryCost, engineerPower } from '../engine/mastery';
import { dailyLoginReward } from '../engine/rewards';
import { activateCountryCampaign } from '../engine/campaigns';
import { AD_FREE_DAILY_REWARD_LIMIT, FREE_REWARDED_AD_DAILY_LIMIT, canClaimAdFreeReward, monotonicRewardedAdTimestamp, sanitizeVerifiedEntitlements } from '../engine/monetization';
import { addWithinSafeRange, clampTickSeconds, canIncreaseProgressionLevel } from '../engine/safeNumbers';

type Store = {
  game: GameState; lastSummary: FlowSummary | null; hydrated: boolean; loadError: string | null;
  init: () => Promise<void>; tick: (now?: number) => void; unlockRoom: (id: string) => boolean; checkpoint: () => Promise<void>;
  resumeFromBackground: () => void; buyUpgrade: (id: string, group: string) => boolean;
  buyRd: (id: string) => boolean; buyPatentNode: (id: string) => boolean; unlockFacility: (id: string) => boolean; selectFacility: (id: string) => void; activateCountry: (countryId: string) => boolean;
  recordRewardedAd: (now: number) => boolean; applyVerifiedEntitlements: (perks: string[]) => Promise<void>;
  claimAdFreeReward: (kind: 'income'|'speed'|'gem'|'engineer'|'equipment'|'offline') => string | null;
  claimTask: (taskId: string) => boolean; assignBest: () => void;
  pullEngineer: (gemCost: number, premium?: boolean) => string;
  pullEquipment: (gemCost: number, premium?: boolean) => string; buyEngineerMastery: (id: string) => boolean;
  applyBoost: (kind: 'income'|'speed') => void; addXp: (xp: number) => void; claimDaily: () => void;
  updateSettings: (patch: Partial<GameState['settings']>) => void; setOfflineClaimed: (multiplier?: number) => void;
  tapeOut: () => number; completeTutorial: () => void; reset: () => Promise<void>; replace: (game: GameState) => void;
};
const initial = migrateSave(null);
const today = () => new Date().toDateString();
const resetDaily = (g: GameState): GameState => g.dailyPullResetDate === today() ? g : {
  ...g, dailyPullResetDate: today(), dailyEngineerPulls: 0, dailyEquipmentPulls: 0,
  dailyGemClaims: 0, dailyAdFreeClaims: 0, dailyRewardedAdsShown: 0, dailyDispatches: 0, dailyBoardsInspected: 0, dailyPlaySeconds: 0,
  dailyUpgradeCount: 0, dailyResearchCount: 0, dailyCollectionCount: 0, dailyTaskGemsClaimed: 0, dailyTaskGemRewards: {}, tasksClaimed: []
};
const addXp = (g: GameState, amount: number): GameState => applyCareerXp(g, amount);
const save = (g: GameState) => { void persistSave(g).catch(() => undefined); };
const offlineCap = (g: GameState) => g.patentNodes.includes('offline-cap') ? 24 * 3600000 : BASE_OFFLINE_CAP_MS;
/** Gaps shorter than this count as continuous play and are credited directly. */
const AWAY_MS = 60_000;

/** The single catch-up path for load and resume: simulate once from flow.at, then hold the earnings in the save until claimed. */
function catchUp(game: GameState, now: number) {
  const from = game.flow?.at ?? game.lastSavedAt;
  const elapsedMs = from > 0 ? Math.min(offlineCap(game), Math.max(0, now - from)) : 0;
  const away = elapsedMs >= AWAY_MS;
  const seeded = game.flow || from <= 0 ? game : { ...game, flow: createFlow(from) };
  const result = runFactory(seeded, now, offlineCap(game), !away);
  return { ...result.game, lastSavedAt: now,
    pendingOfflineCredits: addWithinSafeRange(game.pendingOfflineCredits, away ? Math.floor(result.summary.earned) : 0),
    pendingOfflineMs: game.pendingOfflineMs + (away ? elapsedMs : 0) };
}

export const useGameStore = create<Store>((set, get) => ({
  game: initial, lastSummary: null, hydrated: false, loadError: null,
  init: async () => {
    let loaded: GameState | null;
    try { loaded = await loadSave(); }
    catch (error) {
      set({ hydrated: true, loadError: error instanceof Error ? error.message : 'The local save could not be recovered.' });
      return;
    }
    const now = Date.now();
    if (!loaded) {
      const fresh = { ...initial, lastSavedAt: now, dailyPullResetDate: today(), contentVersion: CONTENT_VERSION };
      set({ game: fresh, hydrated: true, loadError: null });
      void persistSave(fresh).catch(() => undefined);
      return;
    }
    const g = resetDaily(loaded);
    const offline = catchUp(g, now);
    set({ game: offline, hydrated: true, loadError: null });
    save(offline);
  },
  tick: (now = Date.now()) => {
    if (get().loadError) return;
    const current = get().game;
    const gap = current.flow ? now - current.flow.at : 0;
    // A suspended tab or app that missed ticks goes through the Welcome Back path instead.
    if (gap >= AWAY_MS) { get().resumeFromBackground(); return; }
    set(({ game }) => {
    const g = resetDaily(game);
    const elapsedSeconds = clampTickSeconds(Math.max(0, gap) / 1000);
    const result = runFactory(g, now, AWAY_MS);
    let next: GameState = {
      ...result.game,
      totalPlaySeconds: addWithinSafeRange(g.totalPlaySeconds, elapsedSeconds),
      campaignPlaySeconds: addWithinSafeRange(g.campaignPlaySeconds, elapsedSeconds),
      dailyPlaySeconds: addWithinSafeRange(g.dailyPlaySeconds, elapsedSeconds)
    };
    // Automation cadence belongs to the current country's campaign, not player-wide playtime.
    const automationIntervals = next.patentNodes.includes('auto-upgrades')
      ? countElapsedIntervals(g.campaignPlaySeconds, next.campaignPlaySeconds, 15)
      : 0;
    for (let interval = 0; interval < automationIntervals; interval += 1) {
      const candidates = [
        ...FLOW_UPGRADES.filter(item => (next.upgradeLevels[item.id] || 0) < item.max || (item.max === 60 && next.prestigeCount >= 1)).map(item => {
          const level = next.upgradeLevels[item.id] || 0;
          return { ...item, kind: 'floor' as const, level, cost: upgradeCost(item.baseCost, item.growth, level) };
        }),
        ...RD_UPGRADES.filter(item => next.unlockedFacilityIds.includes(item.unlock)).map(item => {
          const level = next.rdLevels[item.id] || 0;
          return { ...item, kind: 'rd' as const, level, cost: researchCost(item.baseCost, item.growth, level, next) };
        })
      ].filter(item => canIncreaseProgressionLevel(item.level) && (item.kind === 'floor' || item.level < 60 || next.prestigeCount >= 1) && item.cost <= next.credits)
        .sort((a, b) => a.cost - b.cost);
      const choice = candidates[0];
      if (!choice) break;
      const cost = choice.cost;
      if (choice.kind === 'floor') {
        next = addXp({ ...next, credits: next.credits - cost,
          dailyUpgradeCount: addWithinSafeRange(next.dailyUpgradeCount, 1), totalUpgradesPurchased: addWithinSafeRange(next.totalUpgradesPurchased, 1),
          upgradeLevels: { ...next.upgradeLevels, [choice.id]: choice.level + 1 } }, 12);
      } else {
        next = addXp({ ...next, credits: next.credits - cost,
          dailyResearchCount: addWithinSafeRange(next.dailyResearchCount, 1), totalResearchPurchased: addWithinSafeRange(next.totalResearchPurchased, 1),
          rdLevels: { ...next.rdLevels, [choice.id]: choice.level + 1 } }, 25);
      }
    }
    return { game: next, lastSummary: result.summary };
  }); },
  checkpoint: async () => { if (get().loadError) return; const g = { ...get().game, lastSavedAt: Date.now() }; set({ game: g }); await persistSave(g); },
  resumeFromBackground: () => {
    if (get().loadError) return;
    const offline = catchUp(resetDaily(get().game), Date.now());
    set({ game: offline, lastSummary: null }); save(offline);
  },
  buyUpgrade: (id) => {
    const g = get().game, config = FLOW_UPGRADES.find(x => x.id === id), level = g.upgradeLevels[id] || 0;
    if (!config || needsRoom(id, g.upgradeLevels)) return false;
    // Long-running upgrades keep the existing post-Tape-Out mastery track beyond their maximum.
    const mastery = config.max === 60 && g.prestigeCount >= 1;
    if (!canIncreaseProgressionLevel(level) || (level >= config.max && !mastery)) return false;
    const cost = upgradeCost(config.baseCost, config.growth, level); if (g.credits < cost) return false;
    set({ game: addXp({ ...g, credits: g.credits - cost, dailyUpgradeCount: addWithinSafeRange(g.dailyUpgradeCount, 1),
      totalUpgradesPurchased: addWithinSafeRange(g.totalUpgradesPurchased, 1),
      upgradeLevels: { ...g.upgradeLevels, [id]: level + 1 } }, 12) }); return true;
  },
  unlockRoom: (id) => {
    const g = get().game, room = SIDE_ROOMS.find(x => x.id === id);
    if (!room || (g.upgradeLevels[id] || 0) > 0 || g.credits < room.price) return false;
    set({ game: addXp({ ...g, credits: g.credits - room.price, upgradeLevels: { ...g.upgradeLevels, [id]: 1 } }, 40) });
    save(get().game);
    return true;
  },
  buyPatentNode: (id) => {
    const g = get().game;
    if (!PATENT_NODES.some(node => node.id === id) || g.patentNodes.includes(id) || g.patentCredits < 1) return false;
    set({ game: { ...g, patentCredits: g.patentCredits - 1, patentNodes: [...g.patentNodes, id] } });
    return true;
  },
  buyRd: (id) => {
    const g = get().game, config = RD_UPGRADES.find(x => x.id === id), level = g.rdLevels[id] || 0;
    if (!config || !canIncreaseProgressionLevel(level) || !g.unlockedFacilityIds.includes(config.unlock) || (level >= 60 && g.prestigeCount < 1)) return false;
    const cost = researchCost(config.baseCost, config.growth, level, g); if (g.credits < cost) return false;
    set({ game: addXp({ ...g, credits: g.credits - cost, dailyResearchCount: addWithinSafeRange(g.dailyResearchCount, 1),
      totalResearchPurchased: addWithinSafeRange(g.totalResearchPurchased, 1),
      rdLevels: { ...g.rdLevels, [id]: level + 1 } }, 25) }); return true;
  },
  unlockFacility: (id) => {
    const g = get().game, facility = FACILITIES.find(f => f.id === id);
    if (!facility || g.unlockedFacilityIds.includes(id) || g.credits < facility.unlockCost) return false;
    if (!getSectorUnlockStatus(facility.sector, g.unlockedFacilityIds).unlocked) return false;
    set({ game: addXp({ ...g, credits: g.credits - facility.unlockCost, totalFacilityUnlocks: addWithinSafeRange(g.totalFacilityUnlocks, 1), unlockedFacilityIds: [...g.unlockedFacilityIds, id] }, 65) }); return true;
  },
  activateCountry: (countryId) => {
    try {
      const next = activateCountryCampaign(get().game, countryId);
      set({ game: next });
      save(next);
      return true;
    } catch {
      return false;
    }
  },
  selectFacility: (id) => set(({ game }) => game.unlockedFacilityIds.includes(id) ? ({ game: { ...game, activeFacilityId: id } }) : ({})),
  applyVerifiedEntitlements: async (perks) => {
    const current = get().game;
    const ownedPerks = sanitizeVerifiedEntitlements([...current.ownedPerks, ...perks]);
    if (ownedPerks.length === 0) return;
    const next = { ...current, ownedPerks };
    set({ game: next });
    await persistSave(next);
  },
  claimAdFreeReward: (kind) => {
    const current = get().game;
    const game = resetDaily(current);
    const availableOfflineCredits = get().game.pendingOfflineCredits;
    if (!game.ownedPerks.includes('no-forced-ads') ||
        !canClaimAdFreeReward(game.dailyAdFreeClaims) ||
        (kind === 'offline' && availableOfflineCredits <= 0)) {
      if (game !== current) set({ game });
      return null;
    }

    const now = Date.now();
    let next: GameState = { ...game, dailyAdFreeClaims: addWithinSafeRange(game.dailyAdFreeClaims, 1, AD_FREE_DAILY_REWARD_LIMIT) };
    let message: string;

    if (kind === 'income') {
      next = { ...next, boostEndsAt: Math.max(now, game.boostEndsAt) + 120_000 };
      message = '2-minute double-income boost activated';
    } else if (kind === 'speed') {
      next = { ...next, speedBoostEndsAt: Math.max(now, game.speedBoostEndsAt) + 120_000 };
      message = '2-minute double-speed boost activated';
    } else if (kind === 'gem') {
      next = { ...next, gems: addWithinSafeRange(game.gems, 5) };
      message = '+5 Gems claimed';
    } else if (kind === 'engineer') {
      const rarity = rollRarity(withPatentDropBonus(ENGINEER_GACHA_RATES.basic, game.patentNodes.includes('drop-rates')));
      const engineer = pickByRarity(ENGINEERS, rarity, item => item.rarity);
      const stars = game.engineerStars[engineer.id] || 0;
      const base = {
        ...next,
        dailyEngineerPulls: addWithinSafeRange(game.dailyEngineerPulls, 1),
        dailyCollectionCount: addWithinSafeRange(game.dailyCollectionCount, 1),
      };
      if (stars >= 5) {
        next = { ...base, wildcardShards: addWithinSafeRange(game.wildcardShards, 1) };
        message = engineer.name + ' duplicate converted to +1 Wildcard Shard';
      } else {
        next = addXp({
          ...base,
          engineerIds: [...new Set([...game.engineerIds, engineer.id])],
          engineerStars: { ...game.engineerStars, [engineer.id]: stars + 1 },
        }, 20);
        message = engineer.name + ' recruited · ' + (stars + 1) + '/5 stars';
      }
    } else if (kind === 'equipment') {
      const rarity = rollRarity(withPatentDropBonus(EQUIPMENT_GACHA_RATES.basic, game.patentNodes.includes('drop-rates')));
      const equipment = pickByRarity(EQUIPMENT, rarity, item => equipmentRarity(item.boost));
      const duplicate = game.equipmentIds.includes(equipment.id);
      const base = {
        ...next,
        dailyEquipmentPulls: addWithinSafeRange(game.dailyEquipmentPulls, 1),
        dailyCollectionCount: addWithinSafeRange(game.dailyCollectionCount, 1),
        gems: duplicate ? addWithinSafeRange(game.gems, 1) : game.gems,
        equipmentIds: duplicate ? game.equipmentIds : [...game.equipmentIds, equipment.id],
      };
      next = duplicate ? base : addXp(base, 20);
      message = duplicate ? equipment.name + ' duplicate · +1 Gem' : equipment.name + ' added to equipment';
    } else {
      const doubledCredits = Math.min(Number.MAX_SAFE_INTEGER, Math.floor(availableOfflineCredits) * 2);
      next = {
        ...next,
        credits: addWithinSafeRange(game.credits, doubledCredits),
        runLifetimeCredits: addWithinSafeRange(game.runLifetimeCredits, doubledCredits),
        lastSavedAt: now,
        pendingOfflineCredits: 0,
        pendingOfflineMs: 0,
      };
      set({ game: next });
      save(next);
      return 'Doubled offline earnings claimed · +' + doubledCredits + ' Credits';
    }

    set({ game: next });
    save(next);
    return message;
  },
  recordRewardedAd: (now) => {
    const timestamp = monotonicRewardedAdTimestamp(get().game.lastRewardedAdAt, now);
    if (timestamp === null) return false;
    const previous = get().game;
    const g = resetDaily(previous);
    // Eligibility is checked before opening the placement. Once the adapter
    // reports an actual impression, count it even if the device clock changes
    // while the ad is loading or the player later cancels.
    if (!Number.isSafeInteger(g.dailyRewardedAdsShown) || g.dailyRewardedAdsShown < 0
      || g.dailyRewardedAdsShown >= FREE_REWARDED_AD_DAILY_LIMIT) {
      if (g !== previous) set({ game: g });
      return false;
    }
    set({ game: { ...g, dailyRewardedAdsShown: g.dailyRewardedAdsShown + 1, lastRewardedAdAt: timestamp } });
    return true;
  },
  claimTask: (taskId) => {
    const g = resetDaily(get().game);
    const task = DAILY_TASKS.find(item => item.id === taskId);
    if (!task || g.tasksClaimed.includes(taskId)) return false;
    const current = taskId === 'dispatch' ? g.dailyDispatches
      : taskId === 'inspect' ? g.dailyBoardsInspected
      : taskId === 'play' ? Math.floor(g.dailyPlaySeconds / 60)
      : taskId === 'upgrade' ? g.dailyUpgradeCount
      : taskId === 'research' ? g.dailyResearchCount
      : g.dailyCollectionCount;
    if (current < task.target) return false;
    const gemReward = Math.min(task.reward, Math.max(0, 10 - g.dailyTaskGemsClaimed));
    const rewarded = { ...g, gems: addWithinSafeRange(g.gems, gemReward), dailyTaskGemsClaimed: addWithinSafeRange(g.dailyTaskGemsClaimed, gemReward, 10),
      dailyTaskGemRewards: { ...g.dailyTaskGemRewards, [taskId]: gemReward }, tasksClaimed: [...g.tasksClaimed, taskId] };
    set({ game: addXp(rewarded, 25) });
    return true;
  },
  assignBest: () => set(({ game }) => {
    const team: Record<string,string> = {};
    for (const role of ['Lead','Diagnostics','Supply','QA']) {
      const best = ENGINEERS.filter(e => e.role === role && game.engineerIds.includes(e.id)).sort((a,b) => engineerPower(b, game.engineerStars[b.id] || 1, game.engineerMastery[b.id] || 0) - engineerPower(a, game.engineerStars[a.id] || 1, game.engineerMastery[a.id] || 0))[0];
      if (best) team[role] = best.id;
    }
    return { game: { ...game, activeTeam: team } };
  }),
  pullEngineer: (cost, premium = false) => {
    const g = get().game;
    if (cost !== (premium ? 25 : 6) || !Number.isSafeInteger(cost) || g.gems < cost) return 'No pull available';
    const tier = premium ? 'premium' : 'basic';
    const rarity = rollRarity(withPatentDropBonus(ENGINEER_GACHA_RATES[tier], g.patentNodes.includes('drop-rates')));
    const e = pickByRarity(ENGINEERS, rarity, item => item.rarity);
    const stars = g.engineerStars[e.id] || 0;
    const base = { ...g, gems: g.gems - cost, dailyCollectionCount: addWithinSafeRange(g.dailyCollectionCount, 1) };
    if (stars >= 5) {
      set({ game: { ...base, wildcardShards: addWithinSafeRange(base.wildcardShards, 1) } });
      return e.name + ' · +1 WILDCARD SHARD';
    }
    set({ game: addXp({ ...base, engineerIds: [...new Set([...base.engineerIds, e.id])], engineerStars: { ...base.engineerStars, [e.id]: stars + 1 } }, 20) });
    return e.name + ' · ' + (stars + 1) + '/5★';
  },
  buyEngineerMastery: (id) => {
    const g = get().game;
    if (!g.engineerIds.includes(id)) return false;
    const rank = g.engineerMastery[id] || 0;
    if (!canIncreaseProgressionLevel(rank)) return false;
    const cost = engineerMasteryCost(rank);
    if (g.wildcardShards < cost) return false;
    set({ game: addXp({ ...g, wildcardShards: g.wildcardShards - cost,
      engineerMastery: { ...g.engineerMastery, [id]: rank + 1 } }, 10) });
    return true;
  },
  pullEquipment: (cost, premium = false) => {
    const g = get().game;
    if (cost !== (premium ? 10 : 3) || !Number.isSafeInteger(cost) || g.gems < cost) return 'No crate available';
    const tier = premium ? 'premium' : 'basic';
    const rarity = rollRarity(withPatentDropBonus(EQUIPMENT_GACHA_RATES[tier], g.patentNodes.includes('drop-rates')));
    const item = pickByRarity(EQUIPMENT, rarity, equipment => equipmentRarity(equipment.boost));
    const base = { ...g, gems: g.gems - cost, dailyCollectionCount: addWithinSafeRange(g.dailyCollectionCount, 1) };
    if (g.equipmentIds.includes(item.id)) set({ game: { ...base, gems: addWithinSafeRange(base.gems, 1) } });
    else set({ game: addXp({ ...base, equipmentIds: [...base.equipmentIds, item.id] }, 20) });
    return item.name;
  },
  applyBoost: (kind) => set(({ game }) => ({ game: kind === 'income' ?
    { ...game, boostEndsAt: Math.max(Date.now(), game.boostEndsAt) + 120000 } :
    { ...game, speedBoostEndsAt: Math.max(Date.now(), game.speedBoostEndsAt) + 120000 } })),
  addXp: (amount) => set(({ game }) => ({ game: addXp(game, amount) })),
  claimDaily: () => set(({ game }) => {
    const now = Date.now(); if (game.lastDailyClaimAt && new Date(game.lastDailyClaimAt).toDateString() === new Date(now).toDateString()) return { game };
    const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
    const yesterday = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000).toDateString();
    const previousDay = game.lastDailyClaimAt ? new Date(game.lastDailyClaimAt).toDateString() : '';
    const streak = previousDay === yesterday ? addWithinSafeRange(game.dailyRewardStreak, 1) : 1;
    const reward = dailyLoginReward(incomePerMinute(game, now), streak);
    return { game: { ...game, credits: addWithinSafeRange(game.credits, reward.credits), gems: addWithinSafeRange(game.gems, reward.gems),
      dailyRewardStreak: streak, dailyRewardClaimed: new Date(now).getDate(), lastDailyClaimAt: now } };
  }),
  updateSettings: (patch) => set(({ game }) => ({ game: { ...game, settings: { ...game.settings, ...patch } } })),
  setOfflineClaimed: (multiplier = 1) => {
    const g = get().game;
    const factor = Math.max(1, Math.min(2, Number.isFinite(multiplier) ? multiplier : 1));
    const reward = Math.floor(g.pendingOfflineCredits * factor);
    const next = { ...g, credits: addWithinSafeRange(g.credits, reward), runLifetimeCredits: addWithinSafeRange(g.runLifetimeCredits, reward),
      pendingOfflineCredits: 0, pendingOfflineMs: 0 };
    set({ game: next });
    save(next);
  },
  completeTutorial: () => {
    const current = get().game;
    if (current.tutorialCompleted) return;
    const next = { ...current, tutorialCompleted: true };
    set({ game: next });
    save(next);
  },
  tapeOut: () => {
    const result = calculateTapeOut(get().game);
    if (!result) return 0;
    set({ game: result.game });
    save(result.game);
    return result.patents;
  },
  reset: async () => {
    // Reset gameplay progression without revoking lifetime products verified by Google Play.
    const ownedPerks = sanitizeVerifiedEntitlements(get().game.ownedPerks);
    // Switch memory first so checkpoints queued while storage is clearing can
    // only capture the fresh game, never the progress the player reset.
    const fresh = { ...migrateSave(null), ownedPerks, dailyPullResetDate: today(), lastSavedAt: Date.now() };
    set({ game: fresh, hydrated: true, loadError: null });
    await clearSave();
    await persistSave(get().game);
  },
  replace: (game) => set({ game: { ...migrateSave(game), lastSavedAt: Date.now() }, loadError: null })
}));

// Spending, rewards and choices are saved at once. A tick or checkpoint may never come if the app is killed.
const SAVED_ACTIONS = ['buyUpgrade', 'buyRd', 'buyPatentNode', 'unlockFacility', 'selectFacility', 'buyEngineerMastery', 'pullEngineer',
  'pullEquipment', 'assignBest', 'claimTask', 'claimDaily', 'applyBoost', 'updateSettings', 'replace'] as const;
const savedAfter = <A extends unknown[], R>(action: (...args: A) => R) => (...args: A): R => {
  const before = useGameStore.getState().game;
  const result = action(...args);
  const { game, loadError } = useGameStore.getState();
  if (game !== before && !loadError) save(game);
  return result;
};
const actions = useGameStore.getState();
useGameStore.setState(Object.fromEntries(SAVED_ACTIONS.map(name =>
  [name, savedAfter(actions[name] as (...args: unknown[]) => unknown)])) as Partial<Store>);
