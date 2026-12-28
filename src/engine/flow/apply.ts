import type { GameState } from '../../types/game';
import { applyCareerXp } from '../progression';
import { addWithinSafeRange } from '../safeNumbers';
import { advanceFlow, createFlow } from './simulate';
import type { FlowSummary } from './types';

export const XP_PER_DEPARTURE = 18;

/**
 * Runs the factory up to `now`. With `bank` false (an absence) the line still moves, but
 * Credits wait for the Welcome Back claim and no XP or task counts are granted, as before.
 */
export function runFactory(game: GameState, now: number, capMs: number, bank = true): { game: GameState; summary: FlowSummary } {
  const current = game.flow || createFlow(now, (now % 4294967295) + 1);
  const { flow, summary } = advanceFlow(game, current, now, capMs);
  if (!bank) return { game: { ...game, flow }, summary };
  const credits = summary.earned;
  const next: GameState = {
    ...game,
    flow,
    credits: addWithinSafeRange(game.credits, credits),
    runLifetimeCredits: addWithinSafeRange(game.runLifetimeCredits, credits),
    totalDispatches: addWithinSafeRange(game.totalDispatches, summary.departures),
    dailyDispatches: addWithinSafeRange(game.dailyDispatches, summary.departures),
    boardsInspected: addWithinSafeRange(game.boardsInspected, summary.inspected),
    dailyBoardsInspected: addWithinSafeRange(game.dailyBoardsInspected, summary.inspected)
  };
  return { game: summary.departures ? applyCareerXp(next, summary.departures * XP_PER_DEPARTURE) : next, summary };
}
