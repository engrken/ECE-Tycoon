import type { GameState } from '../types/game';
import { FACILITIES } from '../data/facilities';
import { ENGINEERS } from '../data/engineers';
import { EQUIPMENT } from '../data/equipment';
import { engineerPower } from './mastery';
import { boardsPerBatch } from './prestige';
import { isFacilityMaxed } from './flow/config';

const level = (record: Record<string, number>, id: string) => Math.max(0, record[id] || 0);
/** Each finished facility raises earnings everywhere. */
export const MAXED_FACILITY_BONUS = 0.1;
export const facilityScale = (id: string) => Math.max(1, (FACILITIES.find(f => f.id === id)?.income || 12) / 12);
export const maxedFacilities = (s: GameState): string[] => s.unlockedFacilityIds.filter(id =>
  isFacilityMaxed(id === s.activeFacilityId ? s.upgradeLevels : s.facilityStates?.[id]?.upgradeLevels || {}));

export function incomePerMinute(s: GameState, now = Date.now()): number {
  // Only the floor being run earns its own rate. Opening a facility adds nothing by itself.
  const facilityBase = (FACILITIES.find(f => f.id === s.activeFacilityId) || FACILITIES[0]).income;
  const completionBonus = 1 + maxedFacilities(s).length * MAXED_FACILITY_BONUS;
  const assignedIds = new Set(Object.values(s.activeTeam));
  const engineerBoost = ENGINEERS.filter(e => assignedIds.has(e.id) && s.engineerIds.includes(e.id))
    .reduce((sum, e) => sum + engineerPower(e, s.engineerStars[e.id] || 1), 0) * 0.32;
  const gearBoost = EQUIPMENT.filter(e => s.equipmentIds.includes(e.id)).reduce((sum, e) => sum + e.boost, 0);
  const patentBoost = s.patentCredits * 0.10;
  const patentYield = s.patentNodes.includes('base-yield') ? 1.25 : 1;
  const facilityRevenue = 1 + level(s.upgradeLevels, 'facility-revenue') * 0.15;
  const unitRevenue = 1 + level(s.upgradeLevels, 'revenue-unit') * 0.16;
  const componentSourcing = 1 + level(s.rdLevels, 'component-sourcing') * 0.08;
  const qualityRevenue = 1 + level(s.rdLevels, 'iso-qa') * 0.10;
  const timed = s.boostEndsAt > now ? 2 : 1;
  const permanentPurchaseMultiplier = (s.ownedPerks.includes('double-income') ? 2 : 1)
    * (s.ownedPerks.includes('master-engineers') ? 1.42 : 1);
  return Math.max(1, facilityBase * facilityRevenue * unitRevenue * componentSourcing * qualityRevenue
    * patentYield * (1 + engineerBoost) * (1 + gearBoost) * (1 + patentBoost)
    * timed * permanentPurchaseMultiplier * completionBonus);
}

export function productionSpeedMultiplier(s: GameState): number {
  const masterEngineersMultiplier = s.ownedPerks.includes('master-engineers') ? 1.195 : 1;
  return (1
    + level(s.upgradeLevels, 'intake') * 0.12
    + level(s.upgradeLevels, 'conveyor') * 0.10
    + level(s.upgradeLevels, 'dispatch-speed') * 0.12
    + level(s.upgradeLevels, 'diagnostic-speed') * 0.14
    + level(s.rdLevels, 'esd-conveyor') * 0.08) * masterEngineersMultiplier;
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
