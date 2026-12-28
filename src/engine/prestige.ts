import type { GameState } from '../types/game';
import { PRESTIGE_THRESHOLD } from '../data/prestige';

type BatchProgression = Pick<GameState, 'patentNodes' | 'upgradeLevels' | 'rdLevels'>;

export function batchCapacity(game: BatchProgression): number {
  const workSlots = 24 + Math.max(0, game.upgradeLevels['batch-capacity'] || 0) * 2;
  return Math.ceil(workSlots * (game.patentNodes.includes('extra-batches') ? 1.25 : 1));
}

export function countElapsedIntervals(previousSeconds: number, nextSeconds: number, intervalSeconds = 15): number {
  if (!Number.isFinite(previousSeconds) || !Number.isFinite(nextSeconds)
    || !Number.isFinite(intervalSeconds) || intervalSeconds <= 0) return 0;
  const previous = Math.max(0, previousSeconds);
  const next = Math.max(previous, nextSeconds);
  return Math.max(0, Math.floor(next / intervalSeconds) - Math.floor(previous / intervalSeconds));
}

export function boardsPerBatch(game: BatchProgression): number {
  const capacityLevel = Math.max(0, game.upgradeLevels['batch-capacity'] || 0);
  const inspectionBonus = Math.max(0, game.rdLevels['auto-jigs'] || 0);
  const boards = 12 + capacityLevel + inspectionBonus;
  return Math.ceil(boards * (game.patentNodes.includes('extra-batches') ? 1.25 : 1));
}

export type TapeOutCalculation = { patents: number; game: GameState };

/** Calculate a national Tape-Out reset without mutating the caller's game state. */
export function calculateTapeOut(game: GameState, now = Date.now()): TapeOutCalculation | null {
  const threshold = PRESTIGE_THRESHOLD * Math.pow(2.5, game.prestigeCount);
  if (!Number.isFinite(game.runLifetimeCredits) || !Number.isFinite(threshold)
    || game.runLifetimeCredits < threshold) return null;

  const patents = Math.max(1, Math.floor(Math.pow(game.runLifetimeCredits / threshold, 0.4)));
  const startingCredits = (game.patentNodes.includes('faster-start') ? 2500 : 500) + patents * 50;
  return {
    patents,
    game: {
      ...game,
      credits: startingCredits,
      patentCredits: game.patentCredits + patents,
      prestigeCount: game.prestigeCount + 1,
      runLifetimeCredits: 0,
      unlockedFacilityIds: ['garage-bench'],
      activeFacilityId: 'garage-bench',
      upgradeLevels: {},
      facilityStates: {},
      rdLevels: {},
      batchProgress: 0,
      flow: undefined,
      lastSavedAt: now
    }
  };
}
