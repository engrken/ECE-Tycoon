import type { GameState } from '../../types/game';
import { addWithinSafeRange } from '../safeNumbers';
import { BUS_LINE, deriveStats, QUEUE_LIMIT, STATION_PAY, type FlowStats } from './config';
import type { FlowState, FlowSummary, FlowUnit, PayoutSource, UnitStage } from './types';

export const STEP_SECONDS = 0.25;
/** Longest span simulated unit by unit; longer absences are extended from the measured rate. */
export const EXACT_SECONDS = 3600;
const SAMPLE_SECONDS = 600;

export function createFlow(at: number, seed = 1): FlowState {
  return { at, nextId: 1, rng: (seed >>> 0) || 1, spawnClock: 0, units: [], truckLoad: 0, truckAway: 0 };
}

export function emptySummary(): FlowSummary {
  return { earned: 0, payouts: {}, spawned: 0, inspected: 0, departures: 0 };
}

/** Seeded xorshift so web, Android and tests make identical choices. */
function random(flow: FlowState): number {
  let x = flow.rng;
  x ^= x << 13; x >>>= 0;
  x ^= x >>> 17;
  x ^= x << 5; x >>>= 0;
  flow.rng = x || 1;
  return x / 4294967296;
}

function pay(summary: FlowSummary, source: PayoutSource, amount: number) {
  summary.earned += amount;
  summary.payouts[source] = (summary.payouts[source] || 0) + amount;
}

/** Advances one fixed step, mutating `flow` (callers pass a private copy). */
function step(flow: FlowState, stats: FlowStats, summary: FlowSummary) {
  const dt = STEP_SECONDS;
  const count: Record<UnitStage, number> = { q0: 0, s0: 0, q1: 0, s1: 0, q2: 0, s2: 0, room: 0, wait: 0, gate: 0, bus: 0 };
  const inRoom = [0, 0, 0];
  for (const unit of flow.units) {
    count[unit.stage] += 1;
    if (unit.stage === 'room') inRoom[unit.room] += 1;
  }
  const move = (unit: FlowUnit, stage: UnitStage, work = 0) => {
    count[unit.stage] -= 1;
    count[stage] += 1;
    unit.stage = stage;
    unit.work = work;
    unit.travel = stage.startsWith('s') || stage === 'gate' ? 0 : stats.travelSeconds;
  };

  if (flow.truckAway > 0) flow.truckAway = Math.max(0, flow.truckAway - dt);

  for (const unit of flow.units) {
    if (unit.travel > 0) { unit.travel = Math.max(0, unit.travel - dt); continue; }
    // Riders in the bus line only count down while they are the one boarding.
    if (unit.work > 0 && unit.stage !== 'bus') unit.work = Math.max(0, unit.work - dt);
  }

  // Boarding: one rider at a time, only while the bus is at the stop. It leaves when full.
  if (flow.truckAway === 0 && flow.truckLoad < stats.truckSlots) {
    const rider = flow.units.find(unit => unit.stage === 'bus' && unit.travel === 0);
    if (rider) {
      rider.work = Math.max(0, rider.work - dt);
      if (rider.work === 0) {
        flow.truckLoad += 1;
        count.bus -= 1;
        flow.units = flow.units.filter(unit => unit !== rider);
      }
    }
  }
  if (flow.truckAway === 0 && flow.truckLoad >= stats.truckSlots) {
    pay(summary, 'truck', stats.unitValue * stats.deliveryShare * flow.truckLoad);
    summary.departures += 1;
    flow.truckLoad = 0;
    flow.truckAway = stats.truckSeconds;
  }

  // Downstream first, so a freed slot can be refilled in the same step.
  for (const unit of flow.units) {
    if (unit.stage !== 'gate' || unit.work > 0 || count.bus >= BUS_LINE) continue;
    pay(summary, 'gate', stats.unitValue * STATION_PAY[3]);
    summary.inspected += 1;
    move(unit, 'bus', stats.boardSeconds);
  }

  for (const unit of flow.units) {
    if (unit.stage === 'room' && unit.travel === 0 && unit.work === 0) {
      // Spending is charged on leaving; a full waiting area just holds the unit in the room.
      if (count.wait >= stats.waitingSlots) continue;
      pay(summary, `room${unit.room}` as PayoutSource, stats.unitValue * stats.rooms[unit.room].value);
      inRoom[unit.room] -= 1;
      move(unit, 'wait');
    }
  }

  for (let station = 2; station >= 0; station -= 1) {
    const stage = `s${station}` as UnitStage;
    for (const unit of flow.units) {
      if (unit.stage !== stage || unit.work > 0) continue;
      if (station < 2) {
        const next = `q${station + 1}` as UnitStage;
        if (count[next] >= QUEUE_LIMIT) continue;
        pay(summary, stage as PayoutSource, stats.unitValue * STATION_PAY[station]);
        move(unit, next);
        continue;
      }
      if (!unit.visited) {
        unit.visited = true;
        const open = stats.rooms.map((room, i) => (room.open ? i : -1)).filter(i => i >= 0);
        if (open.length && random(flow) < stats.roomChance) {
          const room = open[Math.floor(random(flow) * open.length)];
          if (inRoom[room] < stats.rooms[room].slots) {
            pay(summary, 's2', stats.unitValue * STATION_PAY[2]);
            inRoom[room] += 1;
            unit.room = room;
            move(unit, 'room', stats.rooms[room].seconds);
            continue;
          }
        }
      }
      if (count.wait >= stats.waitingSlots) continue;
      pay(summary, 's2', stats.unitValue * STATION_PAY[2]);
      move(unit, 'wait');
    }
  }

  const start = (from: UnitStage, to: UnitStage, station: number) => {
    for (const unit of flow.units) {
      if (count[to] >= stats.slots[station]) return;
      if (unit.stage !== from || unit.travel > 0) continue;
      const instant = stats.instantChance > 0 && random(flow) < stats.instantChance;
      move(unit, to, instant ? STEP_SECONDS : stats.seconds[station]);
    }
  };
  start('wait', 'gate', 3);
  start('q2', 's2', 2);
  start('q1', 's1', 1);
  start('q0', 's0', 0);

  flow.spawnClock += dt;
  while (flow.spawnClock >= stats.spawnSeconds) {
    if (count.q0 >= QUEUE_LIMIT) { flow.spawnClock = stats.spawnSeconds; break; }
    flow.spawnClock -= stats.spawnSeconds;
    flow.units.push({ id: flow.nextId, stage: 'q0', travel: stats.travelSeconds, work: 0, room: 0, visited: false });
    flow.nextId += 1;
    count.q0 += 1;
    summary.spawned += 1;
  }
}

/**
 * Simulates from `flow.at` to `now`, never more than `capMs`. Calling twice with the
 * same `now` changes nothing, which is what prevents duplicate payments on resume.
 */
export function advanceFlow(game: GameState, flow: FlowState, now: number, capMs: number): { flow: FlowState; summary: FlowSummary } {
  const summary = emptySummary();
  if (!Number.isFinite(now) || now <= flow.at) return { flow, summary };
  const elapsedMs = Math.min(Math.max(0, capMs), now - flow.at);
  const next: FlowState = { ...flow, units: flow.units.map(unit => ({ ...unit })) };
  const start = now - elapsedMs;
  const totalSteps = Math.floor(elapsedMs / 1000 / STEP_SECONDS);
  const exactSteps = Math.min(totalSteps, EXACT_SECONDS / STEP_SECONDS);
  const sampleSteps = SAMPLE_SECONDS / STEP_SECONDS;
  const sample = emptySummary();
  // Stats only change when a timed boost expires, so recompute only across those edges.
  let stats = deriveStats(game, start);
  let key = '';
  for (let i = 0; i < exactSteps; i += 1) {
    const time = start + i * STEP_SECONDS * 1000;
    const nextKey = `${game.boostEndsAt > time}${game.speedBoostEndsAt > time}`;
    if (nextKey !== key) { key = nextKey; stats = deriveStats(game, time); }
    const measuring = totalSteps > exactSteps && i >= exactSteps - sampleSteps;
    const target = measuring ? sample : summary;
    step(next, stats, target);
  }
  if (totalSteps > exactSteps) {
    const scale = 1 + (totalSteps - exactSteps) / sampleSteps;
    summary.earned += sample.earned * scale;
    for (const [source, amount] of Object.entries(sample.payouts)) {
      summary.payouts[source as PayoutSource] = (summary.payouts[source as PayoutSource] || 0) + (amount as number) * scale;
    }
    summary.spawned += Math.floor(sample.spawned * scale);
    summary.inspected += Math.floor(sample.inspected * scale);
    summary.departures += Math.floor(sample.departures * scale);
    next.nextId = addWithinSafeRange(next.nextId, Math.floor(sample.spawned * (scale - 1)));
  }
  // Keep the sub-step remainder; drop anything beyond the offline cap.
  next.at = now - (elapsedMs - totalSteps * STEP_SECONDS * 1000);
  summary.earned = Math.min(Number.MAX_SAFE_INTEGER, summary.earned);
  return { flow: next, summary };
}
