/*
 * The floor plan's line-following course, on a 360 x 560 design grid. Units only ever move
 * along these polylines: a corridor from the entrance, with a branch to each place a unit can be.
 */
import type { FlowUnit } from '../../engine/flow/types';

export type Point = { x: number; y: number };
export const PLAN_W = 360;
export const CORRIDOR = PLAN_W / 2;
/** The cross line at the foot of the corridor that serves the waiting area and final QA. */
export const CROSS = 356;
export const DOOR: Point = { x: CORRIDOR, y: 8 };
export const BENCH_Y = [20, 130, 240];
export const benchLane = (bench: number) => BENCH_Y[bench] + 62;
export const queueLane = (bench: number) => BENCH_Y[bench] + 86;
export const roomLane = (room: number) => BENCH_Y[room] + 74;
export const ROOM_X = 194;
export const LOOP_X = 14;
export const GATE_LANE = 430;
export const GATE_SPINE = 196;
export const WAIT_SPINE = 168;
/** The line at the bus stop, from the bus door back to the last rider. */
export const BUS_LANE = 474;
export const BUS_DOOR_X = 60;
export const WAIT_COLUMNS = 10;
export const waitLane = (row: number) => 390 + row * 15;
/** Queue places shown on the line; the rest are counted in a "+N" badge. */
export const QUEUE_SHOWN = 11;

export const dockPoint = (bench: number, slot: number): Point => ({ x: 56 + slot * 18, y: benchLane(bench) });
export const queuePoint = (bench: number, index: number): Point => ({ x: 26 + Math.min(index, QUEUE_SHOWN - 1) * 14, y: queueLane(bench) });
export const roomPoint = (room: number, slot: number): Point => ({ x: ROOM_X + 24 + slot * 20, y: roomLane(room) });
export const waitPoint = (index: number): Point => ({ x: 24 + (index % WAIT_COLUMNS) * 15, y: waitLane(Math.floor(index / WAIT_COLUMNS)) });
export const busPoint = (index: number): Point => ({ x: BUS_DOOR_X + index * 16, y: BUS_LANE });
export const gatePoint = (slot: number): Point => ({ x: 236 + slot * 20, y: GATE_LANE });

/** A place to stand, with the branch that leads to it from the corridor. */
export type Spot = Point & { branch: Point[]; queueOf?: number; dockOf?: number; hidden?: boolean };

const onCorridor = (y: number): Point => ({ x: CORRIDOR, y });
const branchTo = (to: Point, ...via: Point[]): Spot => ({ ...to, branch: [...via, to] });
export const doorSpot: Spot = { ...DOOR, branch: [DOOR] };

/** Which place each unit has within its current station, room or seating. */
export type Held = Map<number, { key: string; slot: number }>;
const keyOf = (unit: FlowUnit) => unit.stage === 'room' ? `room${unit.room}` : unit.stage;
/** Lines move up as the front leaves; everywhere else a unit keeps the place it took. */
const isLine = (stage: FlowUnit['stage']) => stage === 'bus' || stage[0] === 'q';

/** `held` is updated in place and carries each unit's place from one update to the next. */
export function spots(units: FlowUnit[], held: Held = new Map()): Map<number, Spot> {
  const taken: Record<string, Set<number>> = {};
  const next: Held = new Map();
  for (const unit of units) {
    const key = keyOf(unit), before = held.get(unit.id);
    if (!isLine(unit.stage) && before?.key === key) {
      (taken[key] ||= new Set()).add(before.slot);
      next.set(unit.id, before);
    }
  }
  for (const unit of units) {
    if (next.has(unit.id)) continue;
    const key = keyOf(unit), used = (taken[key] ||= new Set());
    let slot = 0;
    while (used.has(slot)) slot += 1;
    used.add(slot);
    next.set(unit.id, { key, slot });
  }
  held.clear();
  next.forEach((place, id) => held.set(id, place));

  const result = new Map<number, Spot>();
  for (const unit of units) {
    const index = next.get(unit.id)!.slot;
    const bench = Number(unit.stage[1]);
    let spot: Spot;
    if (unit.stage === 'q0' || unit.stage === 'q1' || unit.stage === 'q2') {
      const at = queuePoint(bench, index);
      spot = { ...branchTo(at, onCorridor(at.y)), queueOf: bench, hidden: index >= QUEUE_SHOWN };
    } else if (unit.stage === 's0' || unit.stage === 's1' || unit.stage === 's2') {
      const at = dockPoint(bench, index);
      spot = { ...branchTo(at, onCorridor(at.y)), dockOf: bench };
    } else if (unit.stage === 'room') {
      const at = roomPoint(unit.room, index);
      spot = branchTo(at, onCorridor(at.y));
    } else if (unit.stage === 'wait') {
      const at = waitPoint(index);
      spot = branchTo(at, onCorridor(CROSS), { x: WAIT_SPINE, y: CROSS }, { x: WAIT_SPINE, y: at.y });
    } else {
      const at = unit.stage === 'bus' ? busPoint(index) : gatePoint(index);
      spot = branchTo(at, onCorridor(CROSS), { x: GATE_SPINE, y: CROSS }, { x: GATE_SPINE, y: at.y });
    }
    result.set(unit.id, spot);
  }
  return result;
}

const same = (a: Point, b: Point) => Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01;

/** Removes repeats and there-and-back detours, so shared stretches of line are walked once. */
function tidy(points: Point[]): Point[] {
  const out: Point[] = [];
  for (const point of points) {
    if (out.length && same(out[out.length - 1], point)) continue;
    while (out.length >= 2) {
      const a = out[out.length - 2], b = out[out.length - 1];
      const straight = (Math.abs(a.x - b.x) < 0.01 && Math.abs(b.x - point.x) < 0.01)
        || (Math.abs(a.y - b.y) < 0.01 && Math.abs(b.y - point.y) < 0.01);
      if (!straight) break;
      out.pop();
    }
    if (!out.length || !same(out[out.length - 1], point)) out.push(point);
  }
  return out;
}

/** The way along the track from one spot to another. */
export function route(from: Spot, to: Spot): Point[] {
  // Shuffling along one lane.
  if (from.y === to.y) return tidy([from, to]);
  // From a queue to its own bench: round the loop at the far end.
  if (from.queueOf !== undefined && from.queueOf === to.dockOf)
    return tidy([from, { x: LOOP_X, y: from.y }, { x: LOOP_X, y: to.y }, to]);
  return tidy([...[...from.branch].reverse(), ...to.branch]);
}

const distance = (a: Point, b: Point) => Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
export const lengthOf = (path: Point[]) => path.slice(1).reduce((sum, point, i) => sum + distance(path[i], point), 0);

/** Splits a path after `length`, returning the part walked and the part still ahead. */
export function split(path: Point[], length: number): [Point[], Point[]] {
  let left = length;
  for (let i = 0; i < path.length - 1; i += 1) {
    const a = path[i], b = path[i + 1], segment = distance(a, b);
    if (left < segment) {
      const part = left / segment;
      const mid = { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
      return [[...path.slice(0, i + 1), mid], [mid, ...path.slice(i + 1)]];
    }
    left -= segment;
  }
  return [path, path.slice(-1)];
}
export const joinPaths = (first: Point[], second: Point[]) => tidy([...first, ...second]);

/*
 * Each facility has its own building: the rows of the plan (three bench rows, then the foot of
 * the building) are each mirrored or not. The corridor is the axis, so the line stays joined up.
 */
export const rowOf = (y: number) => y < BENCH_Y[1] ? 0 : y < BENCH_Y[2] ? 1 : y < CROSS - 6 ? 2 : 3;
export const isMirrored = (layout: number, y: number) => ((layout >> rowOf(y)) & 1) === 1;
export const placePoint = (layout: number, p: Point): Point => isMirrored(layout, p.y) ? { x: PLAN_W - p.x, y: p.y } : p;
export const placeX = (layout: number, x: number, y: number, width: number) => isMirrored(layout, y) ? PLAN_W - x - width : x;
