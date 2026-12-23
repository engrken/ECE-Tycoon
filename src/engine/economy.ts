import type { GameState } from '../types/game';
import { FACILITIES } from '../data/facilities';
import { ENGINEERS } from '../data/engineers';
import { EQUIPMENT } from '../data/equipment';
import { engineerPower } from './mastery';
import { boardsPerBatch } from './prestige';

const level = (record: Record<string, number>, id: string) => Math.max(0, record[id] || 0);
export const MAX_MASTERY_INCOME_RANKS = 20_000;
export function masteryIncomeMultiplier(ranks: number): number {
  const safeRanks = Number.isFinite(ranks) ? Math.max(0, ranks) : 0;
  return Math.pow(1.01, Math.min(MAX_MASTERY_INCOME_RANKS, safeRanks));
}

export function incomePerMinute(s: GameState, now = Date.now()): number {
  const facilityBase = FACILITIES.filter(f => s.unlockedFacilityIds.includes(f.id)).reduce((sum, f) => sum + f.income, 0);
  const assignedIds = new Set(Object.values(s.activeTeam));
  const engineerBoost = ENGINEERS.filter(e => assignedIds.has(e.id) && s.engineerIds.includes(e.id))
    .reduce((sum, e) => sum + engineerPower(e, s.engineerStars[e.id] || 1, s.engineerMastery[e.id] || 0), 0) * 0.32;
  const gearBoost = EQUIPMENT.filter(e => s.equipmentIds.includes(e.id)).reduce((sum, e) => sum + e.boost, 0);
  const patentBoost = s.patentCredits * 0.10;
  const patentYield = s.patentNodes.includes('base-yield') ? 1.25 : 1;
  const facilityRevenue = 1 + level(s.upgradeLevels, 'facility-revenue') * 0.15;
  const unitRevenue = 1 + level(s.upgradeLevels, 'revenue-unit') * 0.16;
  const componentSourcing = 1 + level(s.rdLevels, 'component-sourcing') * 0.08;
  const qualityRevenue = 1 + level(s.rdLevels, 'iso-qa') * 0.10;
  const masteryRanks = [...Object.values(s.upgradeLevels), ...Object.values(s.rdLevels)]
    .reduce((sum, value) => sum + Math.max(0, value - 60), 0);
  const masteryBoost = masteryIncomeMultiplier(masteryRanks);
  const timed = s.boostEndsAt > now ? 2 : 1;
  const permanent = (s.ownedPerks.includes('double-income') ? 2 : 1)
    * (s.ownedPerks.includes('master-engineers') ? 1.42 : 1);

  return Math.max(1, facilityBase * facilityRevenue * unitRevenue * componentSourcing * qualityRevenue
    * patentYield * (1 + engineerBoost) * (1 + gearBoost) * (1 + patentBoost)
    * timed * permanent * masteryBoost);
}

export function productionSpeedMultiplier(s: GameState): number {
  return 1
    + level(s.upgradeLevels, 'intake') * 0.12
    + level(s.upgradeLevels, 'conveyor') * 0.10
    + level(s.upgradeLevels, 'dispatch-speed') * 0.12
    + level(s.upgradeLevels, 'diagnostic-speed') * 0.14
    + level(s.rdLevels, 'esd-conveyor') * 0.08;
}

export function stationProgressFraction(s: GameState): number {
  return 0.05 + Math.min(0.05, level(s.rdLevels, 'rush-diagnostics') * 0.005);
}

export function researchCost(base: number, growth: number, currentLevel: number, s: GameState): number {
  const rawCost = upgradeCost(base, growth, currentLevel);
  const discount = Math.min(0.5, level(s.rdLevels, 'rd-automation') * 0.05);
  return Math.max(1, Math.floor(rawCost * (1 - discount)));
}

export function batchPayout(s: GameState, batches: number, now = Date.now()): number {
  if (batches <= 0) return 0;
  const lotBonus = 1 + level(s.upgradeLevels, 'lot-bonus') * 0.20;
  const researchYield = 1 + level(s.rdLevels, 'batch-yield') * 0.10;
  const boardYield = boardsPerBatch(s) / 12;
  const perBatch = Math.max(0.25, incomePerMinute(s, now) / 24 * boardYield);
  return perBatch * batches * lotBonus * researchYield;
}

export function upgradeCost(base: number, growth: number, level: number) {
  return Math.floor(base * Math.pow(growth, level));
}
