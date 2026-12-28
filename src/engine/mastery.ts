import type { Engineer } from '../types/game';

export function engineerPower(engineer: Engineer, stars: number): number {
  return engineer.boost * (1 + Math.max(0, stars - 1) * 0.1);
}
