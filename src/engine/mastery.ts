import type { Engineer } from '../types/game';

export function engineerMasteryCost(rank: number): number {
  return 3 + Math.max(0, Math.floor(rank)) * 2;
}

export function engineerPower(engineer: Engineer, stars: number, mastery: number): number {
  const starMultiplier = 1 + Math.max(0, stars - 1) * 0.1;
  const masteryMultiplier = Math.pow(1.01, Math.max(0, mastery));
  return engineer.boost * starMultiplier * masteryMultiplier;
}
