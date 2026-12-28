/** Stations in route order: diagnostics, rework, calibration (checkpoint), final QA (gate). */
export type StationIndex = 0 | 1 | 2 | 3;
export type UnitStage = 'q0' | 's0' | 'q1' | 's1' | 'q2' | 's2' | 'room' | 'wait' | 'gate' | 'bus';
export type FlowUnit = {
  id: number;
  stage: UnitStage;
  /** Seconds of transfer left before the unit can be picked up where it is heading. */
  travel: number;
  /** Processing seconds left while in a station or side room. */
  work: number;
  room: number;
  /** True once the side-room decision has been made, so it is never rolled or paid twice. */
  visited: boolean;
};
export type FlowState = {
  /** Wall-clock time (ms) simulated up to. The only source of elapsed time. */
  at: number;
  nextId: number;
  rng: number;
  spawnClock: number;
  units: FlowUnit[];
  truckLoad: number;
  /** Seconds until the replacement transport arrives; 0 when one is docked. */
  truckAway: number;
};
export type PayoutSource = 's0' | 's1' | 's2' | 'gate' | 'room0' | 'room1' | 'room2' | 'truck';
export type FlowSummary = {
  earned: number;
  payouts: Partial<Record<PayoutSource, number>>;
  spawned: number;
  inspected: number;
  departures: number;
};
