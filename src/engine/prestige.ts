import type { GameState } from '../types/game';

type BatchProgression = Pick<GameState, 'patentNodes' | 'upgradeLevels' | 'rdLevels'>;

export function batchCapacity(game: BatchProgression): number {
  const workSlots = 24 + Math.max(0, game.upgradeLevels['batch-capacity'] || 0) * 2;
  return Math.ceil(workSlots * (game.patentNodes.includes('extra-batches') ? 1.25 : 1));
}

export function boardsPerBatch(game: BatchProgression): number {
  const capacityLevel = Math.max(0, game.upgradeLevels['batch-capacity'] || 0);
  const inspectionBonus = Math.max(0, game.rdLevels['auto-jigs'] || 0);
  const boards = 12 + capacityLevel + inspectionBonus;
  return Math.ceil(boards * (game.patentNodes.includes('extra-batches') ? 1.25 : 1));
}
