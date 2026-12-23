import { create } from 'zustand';
import type { GameState } from '../types/game';
import { migrateSave } from '../lib/validation/migrations';
import { loadSave, persistSave, clearSave } from '../lib/adapters/storage';
import { batchPayout, incomePerMinute, productionSpeedMultiplier, researchCost, stationProgressFraction, upgradeCost } from '../engine/economy';
import { xpForNextLevel } from '../engine/progression';
import { FACILITIES, getSectorUnlockStatus } from '../data/facilities';
import { FLOOR_UPGRADES, RD_UPGRADES } from '../data/upgrades';
import { ENGINEERS } from '../data/engineers';
import { EQUIPMENT } from '../data/equipment';
import { PATENT_NODES } from '../data/prestige';
import { batchCapacity, boardsPerBatch, calculateTapeOut, countElapsedIntervals } from '../engine/prestige';
import { BASE_OFFLINE_CAP_MS, CONTENT_VERSION } from '../lib/config';
import { DAILY_TASKS } from '../data/tasks';
import { ENGINEER_GACHA_RATES, EQUIPMENT_GACHA_RATES, equipmentRarity, pickByRarity, rollRarity, withPatentDropBonus } from '../engine/gacha';
import { engineerMasteryCost, engineerPower } from '../engine/mastery';
import { dailyLoginReward } from '../engine/rewards';
import { activateCountryCampaign } from '../engine/campaigns';
import { NO_ADS_PRODUCT_ID, canClaimAdFreeReward, canGrantMockProduct, FREE_REWARDED_AD_DAILY_LIMIT } from '../engine/monetization';

type StationActionResult = { progressPercent: number; completedBatches: number; bonusBoards: number };

function applyBatchCompletions(game: GameState, batches: number, now: number) {
  const chance = Math.min(1, Math.max(0, game.upgradeLevels['instant-fix'] || 0) * 0.02);
  let bonusBoards = 0;
  for (let index = 0; index < batches; index += 1) {
    if (Math.random() < chance) bonusBoards += 1;
  }
  const boards = batches * boardsPerBatch(game) + bonusBoards;
  const payout = batchPayout(game, batches, now);
  return {
    bonusBoards,
    game: {
      ...game,
      credits: game.credits + payout,
      runLifetimeCredits: game.runLifetimeCredits + payout,
      totalDispatches: game.totalDispatches + batches,
      boardsInspected: game.boardsInspected + boards,
      dailyDispatches: game.dailyDispatches + batches,
      dailyBoardsInspected: game.dailyBoardsInspected + boards
    }
  };
}

type Store = {
  game: GameState; hydrated: boolean; offlineCredits: number; offlineElapsedMs: number; loadError: string | null;
  init: () => Promise<void>; tick: (seconds: number) => void; processStation: () => StationActionResult | null; checkpoint: () => Promise<void>;
  resumeFromBackground: () => void; buyUpgrade: (id: string, group: string) => boolean;
  buyRd: (id: string) => boolean; buyPatentNode: (id: string) => boolean; unlockFacility: (id: string) => boolean; selectFacility: (id: string) => void; activateCountry: (countryId: string) => boolean;
  claimGems: (amount: number) => void; claimDailyGems: () => boolean; claimAdFreeReward: () => boolean; recordRewardedAd: (now: number) => boolean; claimTask: (taskId: string) => boolean; assignBest: () => void;
  pullEngineer: (gemCost?: number, freeRewarded?: boolean, premium?: boolean) => string;
  pullEquipment: (gemCost?: number, freeRewarded?: boolean, premium?: boolean) => string; buyEngineerMastery: (id: string) => boolean; buyMockProduct: (id: string) => boolean;
  applyBoost: (kind: 'income'|'speed') => void; addXp: (xp: number) => void; claimDaily: () => void;
  updateSettings: (patch: Partial<GameState['settings']>) => void; setOfflineClaimed: (multiplier?: number) => void;
  tapeOut: () => number; reset: () => Promise<void>; replace: (game: GameState) => void;
};
const initial = migrateSave(null);
const today = () => new Date().toDateString();
const resetDaily = (g: GameState): GameState => g.dailyPullResetDate === today() ? g : {
  ...g, dailyPullResetDate: today(), dailyEngineerPulls: 0, dailyEquipmentPulls: 0,
  dailyGemClaims: 0, dailyAdFreeClaims: 0, dailyRewardedAdsShown: 0, dailyDispatches: 0, dailyBoardsInspected: 0, dailyPlaySeconds: 0,
  dailyUpgradeCount: 0, dailyResearchCount: 0, dailyCollectionCount: 0, dailyTaskGemsClaimed: 0, dailyTaskGemRewards: {}, tasksClaimed: []
};
function addXp(g: GameState, amount: number): GameState {
  let xp = g.careerXp + amount, level = g.careerLevel, gems = g.gems, credits = g.credits;
  while (xp >= xpForNextLevel(level)) { xp -= xpForNextLevel(level); level += 1; gems += 1; credits += 80 * level; }
  return { ...g, careerXp: xp, careerLevel: level, gems, credits, totalCareerXpEarned: g.totalCareerXpEarned + amount };
}
const save = (g: GameState) => { void persistSave(g).catch(() => undefined); };

export const useGameStore = create<Store>((set, get) => ({
  game: initial, hydrated: false, offlineCredits: 0, offlineElapsedMs: 0, loadError: null,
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
      set({ game: fresh, hydrated: true, offlineCredits: 0, offlineElapsedMs: 0, loadError: null });
      void persistSave(fresh).catch(() => undefined);
      return;
    }
    const g = resetDaily(loaded);
    const cap = g.patentNodes.includes('offline-cap') ? 24 * 3600000 : BASE_OFFLINE_CAP_MS;
    const elapsed = Math.min(cap, Math.max(0, now - g.lastSavedAt));
    const earned = elapsed >= 60000 ? Math.floor(incomePerMinute(g, now) * elapsed / 60000) : 0;
    const resumed = { ...g, lastSavedAt: now };
    set({ game: resumed, offlineCredits: earned, offlineElapsedMs: elapsed, hydrated: true, loadError: null });
    void persistSave(resumed).catch(() => undefined);
  },
  tick: (seconds) => { if (get().loadError) return; set(({ game }) => {
    const g = resetDaily(game), now = Date.now();
    const elapsedSeconds = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    const earned = incomePerMinute(g, now) * elapsedSeconds / 60;
    let next: GameState = {
      ...g, credits: g.credits + earned, runLifetimeCredits: g.runLifetimeCredits + earned,
      totalPlaySeconds: g.totalPlaySeconds + elapsedSeconds,
      campaignPlaySeconds: g.campaignPlaySeconds + elapsedSeconds,
      dailyPlaySeconds: g.dailyPlaySeconds + elapsedSeconds,
      batchProgress: g.batchProgress + elapsedSeconds * (g.speedBoostEndsAt > now ? 2 : 1)
        * (g.ownedPerks.includes('master-engineers') ? 1.195 : 1) * productionSpeedMultiplier(g)
    };
    const capacity = batchCapacity(next);
    if (next.batchProgress >= capacity) {
      const batches = Math.floor(next.batchProgress / capacity);
      const completion = applyBatchCompletions({ ...next, batchProgress: next.batchProgress % capacity }, batches, now);
      next = addXp(completion.game, batches * 18);
    }
    // Automation cadence belongs to the current country's campaign, not player-wide playtime.
    const automationIntervals = next.patentNodes.includes('auto-upgrades')
      ? countElapsedIntervals(g.campaignPlaySeconds, next.campaignPlaySeconds, 15)
      : 0;
    for (let interval = 0; interval < automationIntervals; interval += 1) {
      const candidates = [
        ...Object.values(FLOOR_UPGRADES).flat().map(item => {
          const level = next.upgradeLevels[item.id] || 0;
          return { ...item, kind: 'floor' as const, level, cost: upgradeCost(item.baseCost, item.growth, level) };
        }),
        ...RD_UPGRADES.filter(item => next.unlockedFacilityIds.includes(item.unlock)).map(item => {
          const level = next.rdLevels[item.id] || 0;
          return { ...item, kind: 'rd' as const, level, cost: researchCost(item.baseCost, item.growth, level, next) };
        })
      ].filter(item => (item.level < 60 || next.prestigeCount >= 1) && item.cost <= next.credits)
        .sort((a, b) => a.cost - b.cost);
      const choice = candidates[0];
      if (!choice) break;
      const cost = choice.cost;
      if (choice.kind === 'floor') {
        next = addXp({ ...next, credits: next.credits - cost,
          dailyUpgradeCount: next.dailyUpgradeCount + 1, totalUpgradesPurchased: next.totalUpgradesPurchased + 1,
          upgradeLevels: { ...next.upgradeLevels, [choice.id]: choice.level + 1 } }, 12);
      } else {
        next = addXp({ ...next, credits: next.credits - cost,
          dailyResearchCount: next.dailyResearchCount + 1, totalResearchPurchased: next.totalResearchPurchased + 1,
          rdLevels: { ...next.rdLevels, [choice.id]: choice.level + 1 } }, 25);
      }
    }
    return { game: next };
  }); },
  processStation: () => {
    if (get().loadError) return null;
    const g = get().game, now = Date.now();
    const capacity = batchCapacity(g);
    const progressFraction = stationProgressFraction(g);
    let next: GameState = { ...g, batchProgress: g.batchProgress + capacity * progressFraction };
    let completedBatches = 0, bonusBoards = 0;
    if (next.batchProgress >= capacity) {
      completedBatches = Math.floor(next.batchProgress / capacity);
      const completion = applyBatchCompletions({ ...next, batchProgress: next.batchProgress % capacity }, completedBatches, now);
      next = completion.game;
      bonusBoards = completion.bonusBoards;
      next = addXp(next, completedBatches * 18);
    }
    set({ game: addXp(next, 2) });
    return { progressPercent: progressFraction * 100, completedBatches, bonusBoards };
  },
  checkpoint: async () => { if (get().loadError) return; const g = { ...get().game, lastSavedAt: Date.now() }; set({ game: g }); await persistSave(g); },
  resumeFromBackground: () => {
    if (get().loadError) return;
    const { game, offlineCredits, offlineElapsedMs } = get(), now = Date.now();
    const cap = game.patentNodes.includes('offline-cap') ? 24 * 3600000 : BASE_OFFLINE_CAP_MS;
    const elapsed = Math.min(cap, Math.max(0, now - game.lastSavedAt));
    const earned = elapsed >= 60000 ? Math.floor(incomePerMinute(game, now) * elapsed / 60000) : 0;
    const g = { ...resetDaily(game), lastSavedAt: now }; set({ game: g, offlineCredits: offlineCredits + earned, offlineElapsedMs: offlineElapsedMs + elapsed }); save(g);
  },
  buyUpgrade: (id) => {
    const g = get().game, config = Object.values(FLOOR_UPGRADES).flat().find(x => x.id === id), level = g.upgradeLevels[id] || 0;
    if (!config || (level >= 60 && g.prestigeCount < 1)) return false;
    const cost = upgradeCost(config.baseCost, config.growth, level); if (g.credits < cost) return false;
    set({ game: addXp({ ...g, credits: g.credits - cost, dailyUpgradeCount: g.dailyUpgradeCount + 1,
      totalUpgradesPurchased: g.totalUpgradesPurchased + 1,
      upgradeLevels: { ...g.upgradeLevels, [id]: level + 1 } }, 12) }); return true;
  },
  buyPatentNode: (id) => {
    const g = get().game;
    if (!PATENT_NODES.some(node => node.id === id) || g.patentNodes.includes(id) || g.patentCredits < 1) return false;
    set({ game: { ...g, patentCredits: g.patentCredits - 1, patentNodes: [...g.patentNodes, id] } });
    return true;
  },
  buyRd: (id) => {
    const g = get().game, config = RD_UPGRADES.find(x => x.id === id), level = g.rdLevels[id] || 0;
    if (!config || !g.unlockedFacilityIds.includes(config.unlock) || (level >= 60 && g.prestigeCount < 1)) return false;
    const cost = researchCost(config.baseCost, config.growth, level, g); if (g.credits < cost) return false;
    set({ game: addXp({ ...g, credits: g.credits - cost, dailyResearchCount: g.dailyResearchCount + 1,
      totalResearchPurchased: g.totalResearchPurchased + 1,
      rdLevels: { ...g.rdLevels, [id]: level + 1 } }, 25) }); return true;
  },
  unlockFacility: (id) => {
    const g = get().game, facility = FACILITIES.find(f => f.id === id);
    if (!facility || g.unlockedFacilityIds.includes(id) || g.credits < facility.unlockCost) return false;
    if (!getSectorUnlockStatus(facility.sector, g.unlockedFacilityIds).unlocked) return false;
    set({ game: addXp({ ...g, credits: g.credits - facility.unlockCost, totalFacilityUnlocks: g.totalFacilityUnlocks + 1, unlockedFacilityIds: [...g.unlockedFacilityIds, id] }, 65) }); return true;
  },
  activateCountry: (countryId) => {
    try {
      const next = activateCountryCampaign(get().game, countryId);
      set({ game: next, offlineCredits: 0, offlineElapsedMs: 0 });
      save(next);
      return true;
    } catch {
      return false;
    }
  },
  selectFacility: (id) => set(({ game }) => game.unlockedFacilityIds.includes(id) ? ({ game: { ...game, activeFacilityId: id } }) : ({})),
  claimGems: (amount) => set(({ game }) => ({ game: { ...game, gems: game.gems + Math.max(0, amount) } })),
  claimDailyGems: () => {
    const g = resetDaily(get().game); if (g.dailyGemClaims >= 3) return false;
    set({ game: { ...g, gems: g.gems + 5, dailyGemClaims: g.dailyGemClaims + 1 } }); return true;
  },
  claimAdFreeReward: () => {
    const previous = get().game;
    const g = resetDaily(previous);
    if (!g.ownedPerks.includes(NO_ADS_PRODUCT_ID)) return false;
    if (!canClaimAdFreeReward(g.dailyAdFreeClaims)) {
      if (g !== previous) set({ game: g });
      return false;
    }
    const next = { ...g, dailyAdFreeClaims: g.dailyAdFreeClaims + 1 };
    set({ game: next });
    return true;
  },
  recordRewardedAd: (now) => {
    if (!Number.isSafeInteger(now) || now <= 0) return false;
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
    set({ game: { ...g, dailyRewardedAdsShown: g.dailyRewardedAdsShown + 1, lastRewardedAdAt: now } });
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
    const rewarded = { ...g, gems: g.gems + gemReward, dailyTaskGemsClaimed: g.dailyTaskGemsClaimed + gemReward,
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
  pullEngineer: (cost = 0, free = false, premium = false) => {
    const g = get().game;
    if (g.gems < cost || (free && g.dailyEngineerPulls >= 3)) return 'No pull available';
    const tier = premium ? 'premium' : 'basic';
    const rarity = rollRarity(withPatentDropBonus(ENGINEER_GACHA_RATES[tier], g.patentNodes.includes('drop-rates')));
    const e = pickByRarity(ENGINEERS, rarity, item => item.rarity);
    const stars = g.engineerStars[e.id] || 0;
    const base = { ...g, gems: g.gems - cost, dailyEngineerPulls: g.dailyEngineerPulls + (free ? 1 : 0), dailyCollectionCount: g.dailyCollectionCount + 1 };
    if (stars >= 5) {
      set({ game: { ...base, wildcardShards: base.wildcardShards + 1 } });
      return e.name + ' · +1 WILDCARD SHARD';
    }
    set({ game: addXp({ ...base, engineerIds: [...new Set([...base.engineerIds, e.id])], engineerStars: { ...base.engineerStars, [e.id]: stars + 1 } }, 20) });
    return e.name + ' · ' + (stars + 1) + '/5★';
  },
  buyEngineerMastery: (id) => {
    const g = get().game;
    if (!g.engineerIds.includes(id)) return false;
    const rank = g.engineerMastery[id] || 0;
    const cost = engineerMasteryCost(rank);
    if (g.wildcardShards < cost) return false;
    set({ game: addXp({ ...g, wildcardShards: g.wildcardShards - cost,
      engineerMastery: { ...g.engineerMastery, [id]: rank + 1 } }, 10) });
    return true;
  },
  pullEquipment: (cost = 0, free = false, premium = false) => {
    const g = get().game;
    if (g.gems < cost || (free && g.dailyEquipmentPulls >= 2)) return 'No crate available';
    const tier = premium ? 'premium' : 'basic';
    const rarity = rollRarity(withPatentDropBonus(EQUIPMENT_GACHA_RATES[tier], g.patentNodes.includes('drop-rates')));
    const item = pickByRarity(EQUIPMENT, rarity, equipment => equipmentRarity(equipment.boost));
    const base = { ...g, gems: g.gems - cost, dailyEquipmentPulls: g.dailyEquipmentPulls + (free ? 1 : 0), dailyCollectionCount: g.dailyCollectionCount + 1 };
    if (g.equipmentIds.includes(item.id)) set({ game: { ...base, gems: base.gems + 1 } });
    else set({ game: addXp({ ...base, equipmentIds: [...base.equipmentIds, item.id] }, 20) });
    return item.name;
  },
  buyMockProduct: (id) => {
    const game = get().game;
    if (!canGrantMockProduct(id, game.ownedPerks)) return false;
    const permanent = ['no-forced-ads','double-income','master-engineers'].includes(id);
    let g = { ...game, ownedPerks: permanent ? [...new Set([...game.ownedPerks, id])] : game.ownedPerks };
    if (id === 'master-engineers') {
      const packIds = ['mika','aya','bea','sam'];
      const engineerIds = new Set(g.engineerIds);
      const engineerStars = { ...g.engineerStars };
      let wildcardShards = g.wildcardShards;
      for (const engineerId of packIds) {
        const stars = engineerStars[engineerId] || 0;
        if (stars >= 5) wildcardShards += 1;
        else {
          engineerIds.add(engineerId);
          engineerStars[engineerId] = Math.max(1, stars + 1);
        }
      }
      g = { ...g, engineerIds: [...engineerIds], engineerStars, wildcardShards,
        dailyCollectionCount: g.dailyCollectionCount + packIds.length };
    }
    if (id.startsWith('gems-')) g = { ...g, gems: g.gems + Number(id.slice(5)) };
    if (id.startsWith('coins-')) g = { ...g, credits: g.credits + Number(id.slice(6)) };
    set({ game: g });
    return true;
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
    const streak = previousDay === yesterday ? game.dailyRewardStreak + 1 : 1;
    const reward = dailyLoginReward(incomePerMinute(game, now), streak);
    return { game: { ...game, credits: game.credits + reward.credits, gems: game.gems + reward.gems,
      dailyRewardStreak: streak, dailyRewardClaimed: new Date(now).getDate(), lastDailyClaimAt: now } };
  }),
  updateSettings: (patch) => set(({ game }) => ({ game: { ...game, settings: { ...game.settings, ...patch } } })),
  setOfflineClaimed: (multiplier = 1) => set(({ game, offlineCredits }) => {
    const factor = Math.max(1, Math.min(2, Number.isFinite(multiplier) ? multiplier : 1));
    const reward = Math.floor(offlineCredits * factor);
    return { game: { ...game, credits: game.credits + reward, runLifetimeCredits: game.runLifetimeCredits + reward },
      offlineCredits: 0, offlineElapsedMs: 0 };
  }),
  tapeOut: () => {
    const result = calculateTapeOut(get().game);
    if (!result) return 0;
    set({ game: result.game });
    save(result.game);
    return result.patents;
  },
  reset: async () => {
    // Switch memory first so checkpoints queued while storage is clearing can
    // only capture the fresh game, never the progress the player reset.
    const fresh = { ...migrateSave(null), dailyPullResetDate: today(), lastSavedAt: Date.now() };
    set({ game: fresh, offlineCredits: 0, offlineElapsedMs: 0, hydrated: true, loadError: null });
    await clearSave();
    await persistSave(get().game);
  },
  replace: (game) => set({ game: { ...migrateSave(game), lastSavedAt: Date.now() }, offlineCredits: 0, offlineElapsedMs: 0, loadError: null })
}));
