import type { GameState } from '../types/game';

export function batchCapacity(game: Pick<GameState, 'patentNodes'>): number {
  return game.patentNodes.includes('extra-batches') ? 30 : 24;
}

export function boardsPerBatch(game: Pick<GameState, 'patentNodes'>): number {
  return game.patentNodes.includes('extra-batches') ? 15 : 12;
}
