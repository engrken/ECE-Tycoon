import type { FlowState } from './types';

const STAGES = ['q0', 's0', 'q1', 's1', 'q2', 's2', 'room', 'wait', 'gate', 'bus'];
const amount = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER;
const whole = (value: unknown, min: number, max: number) => Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;

/** Dependency-free check shared by migration and the save schema. */
export function isFlowState(value: unknown): value is FlowState {
  const flow = value as FlowState | null | undefined;
  if (!flow || typeof flow !== 'object') return false;
  if (!amount(flow.at) || !whole(flow.nextId, 1, Number.MAX_SAFE_INTEGER) || !whole(flow.rng, 1, 4294967295)
    || !amount(flow.spawnClock) || !whole(flow.truckLoad, 0, 40) || !amount(flow.truckAway)
    || !Array.isArray(flow.units) || flow.units.length > 300) return false;
  const ids = new Set<number>();
  return flow.units.every(unit => {
    if (!unit || !whole(unit.id, 1, Number.MAX_SAFE_INTEGER) || ids.has(unit.id)) return false;
    ids.add(unit.id);
    return STAGES.includes(unit.stage) && amount(unit.travel) && amount(unit.work)
      && whole(unit.room, 0, 2) && typeof unit.visited === 'boolean';
  });
}
