import type { GameState } from '../types/game';
import { FACILITIES } from '../data/facilities';
import { ENGINEERS } from '../data/engineers';
import { EQUIPMENT } from '../data/equipment';
import { engineerPower } from './mastery';
export function incomePerMinute(s: GameState, now = Date.now()): number {
  const facilityBase = FACILITIES.filter(f => s.unlockedFacilityIds.includes(f.id)).reduce((sum, f) => sum + f.income, 0);
  const levels = Object.values(s.upgradeLevels).reduce((a,b) => a + b, 0);
  const rdLevels = Object.values(s.rdLevels).reduce((a,b) => a + b, 0);
  const assignedIds = new Set(Object.values(s.activeTeam));
  const engineerBoost = ENGINEERS.filter(e => assignedIds.has(e.id) && s.engineerIds.includes(e.id)).reduce((sum, e) => sum + engineerPower(e, s.engineerStars[e.id] || 1, s.engineerMastery[e.id] || 0), 0) * 0.32;
  const gearBoost = EQUIPMENT.filter(e => s.equipmentIds.includes(e.id)).reduce((sum, e) => sum + e.boost, 0);
  const patentBoost = s.patentCredits * 0.10;
  const patentYield = s.patentNodes.includes('base-yield') ? 1.25 : 1;
  const masteryRanks = [...Object.values(s.upgradeLevels), ...Object.values(s.rdLevels)].reduce((sum, level) => sum + Math.max(0, level - 60), 0);
  const masteryBoost = Math.pow(1.01, masteryRanks);
  const timed = s.boostEndsAt > now ? 2 : 1;
  const permanent = (s.ownedPerks.includes('double-income') ? 2 : 1) * (s.ownedPerks.includes('master-engineers') ? 1.42 : 1);
  return Math.max(1, facilityBase * patentYield * (1 + levels * .035) * (1 + rdLevels * .055) * (1 + engineerBoost) * (1 + gearBoost) * (1 + patentBoost) * timed * permanent * masteryBoost);
}
export function upgradeCost(base: number, growth: number, level: number) { return Math.floor(base * Math.pow(growth, level)); }
