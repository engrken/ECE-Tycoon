import type { GameState } from '../../types/game';
import { facilityScale, incomePerMinute, upgradeCost } from '../economy';

export const SIDE_ROOMS = [
  { id: 'room-firmware', name: 'Firmware Flashing Room', equipmentId: 'logic-analyzer', price: 150, seconds: 6, value: 0.5 },
  { id: 'room-thermal', name: 'Thermal Imaging Room', equipmentId: 'thermal-camera', price: 600, seconds: 8, value: 0.9 },
  { id: 'room-rf', name: 'RF Tuning Room', equipmentId: 'spectrum', price: 1_500, seconds: 10, value: 1.5 }
] as const;

export const STATION_NAMES = ['Circuit Diagnostics', 'Component Rework', 'Bench Calibration', 'Final Function QA'] as const;
/** Share of a unit's value paid when each station finishes it. */
export const STATION_PAY = [0.25, 0.25, 0.2, 0.3] as const;
/** Units per minute at which station payments add up to the classic facility income. */
export const REFERENCE_UNITS_PER_MIN = 12;
export const QUEUE_LIMIT = 24;

export type FlowUpgradeTab = 'front' | 'transport' | 'rooms';
export type FlowUpgrade = {
  id: string; tab: FlowUpgradeTab; title: string; description: string; baseCost: number; growth: number; max: number;
};
/** IDs that already existed keep their saved levels; their effects now act on real units. */
export const FLOW_UPGRADES: FlowUpgrade[] = [
  { id: 'intake', tab: 'front', title: 'Client Intake', description: '+12% arrival rate', baseCost: 30, growth: 1.17, max: 10 },
  { id: 'diagnostic-speed', tab: 'front', title: 'Diagnostic Speed', description: '+14% diagnostics speed', baseCost: 40, growth: 1.18, max: 10 },
  { id: 'conveyor', tab: 'front', title: 'Rework Line', description: '+10% rework and transfer speed', baseCost: 45, growth: 1.18, max: 10 },
  { id: 'calibration-speed', tab: 'front', title: 'Calibration Speed', description: '+12% calibration speed', baseCost: 50, growth: 1.18, max: 10 },
  { id: 'slots-diagnostics', tab: 'front', title: 'Diagnostics Bench', description: '+1 service slot', baseCost: 100, growth: 2.2, max: 3 },
  { id: 'slots-rework', tab: 'front', title: 'Rework Bench', description: '+1 service slot', baseCost: 120, growth: 2.2, max: 3 },
  { id: 'slots-calibration', tab: 'front', title: 'Calibration Bench', description: '+1 service slot', baseCost: 140, growth: 2.2, max: 3 },
  { id: 'revenue-unit', tab: 'front', title: 'Revenue / Unit', description: '+16% payment per service', baseCost: 65, growth: 1.19, max: 10 },
  { id: 'facility-revenue', tab: 'front', title: 'Facility Revenue', description: '+15% payment per service', baseCost: 60, growth: 1.19, max: 10 },
  { id: 'instant-fix', tab: 'front', title: 'Instant Fix Chance', description: '+2% chance a station finishes at once', baseCost: 100, growth: 1.22, max: 5 },
  { id: 'batch-capacity', tab: 'transport', title: 'Waiting & Cargo', description: '+2 waiting seats, +1 bus seat', baseCost: 55, growth: 1.2, max: 10 },
  { id: 'dispatch-speed', tab: 'transport', title: 'Dispatch Speed', description: '+12% final QA, boarding and bus speed', baseCost: 75, growth: 1.18, max: 10 },
  { id: 'slots-qa', tab: 'transport', title: 'QA Gate Lanes', description: '+1 final gate slot', baseCost: 160, growth: 2.2, max: 3 },
  { id: 'lot-bonus', tab: 'transport', title: 'Delivery Bonus', description: '+20% delivery reward', baseCost: 90, growth: 1.2, max: 10 },
  { id: 'side-chance', tab: 'rooms', title: 'Service Upsell', description: '+3 points side-room visit chance', baseCost: 120, growth: 1.3, max: 5 },
  { id: 'side-value', tab: 'rooms', title: 'Premium Services', description: '+15% side-room spending', baseCost: 150, growth: 1.22, max: 10 },
  { id: 'side-speed', tab: 'rooms', title: 'Specialist Speed', description: '+10% side-room speed', baseCost: 130, growth: 1.22, max: 5 },
  { id: 'side-slots', tab: 'rooms', title: 'Room Capacity', description: '+1 slot in every open room', baseCost: 200, growth: 2.2, max: 3 }
];

/** A facility is complete once every upgrade is maxed and every side room is open. */
export const isFacilityMaxed = (levels: Record<string, number>) =>
  FLOW_UPGRADES.every(item => (levels[item.id] || 0) >= item.max) && SIDE_ROOMS.every(room => (levels[room.id] || 0) > 0);

/** Tunes how long a floor takes to max out in active play. */
const COST_SCALE = 0.25;
/** Prices grow with the facility's own income, so every new floor is a fresh climb. */
export const flowCost = (game: GameState, item: FlowUpgrade, level = game.upgradeLevels[item.id] || 0) =>
  upgradeCost(item.baseCost * COST_SCALE * facilityScale(game.activeFacilityId), item.growth, level);
export const roomPrice = (game: GameState, room: (typeof SIDE_ROOMS)[number]) =>
  Math.floor(room.price * facilityScale(game.activeFacilityId));

/** Places in the line at the bus stop. */
export const BUS_LINE = 10;

/** Side-room upgrades do nothing until a room is open, so they stay unavailable until then. */
export const needsRoom = (id: string, levels: Record<string, number>) =>
  id.startsWith('side-') && !SIDE_ROOMS.some(room => (levels[room.id] || 0) > 0);

export type FlowStats = {
  spawnSeconds: number;
  seconds: number[];
  slots: number[];
  travelSeconds: number;
  waitingSlots: number;
  truckSlots: number;
  truckSeconds: number;
  boardSeconds: number;
  unitValue: number;
  deliveryShare: number;
  instantChance: number;
  roomChance: number;
  rooms: { open: boolean; seconds: number; slots: number; value: number }[];
};

export function deriveStats(game: GameState, now: number): FlowStats {
  const up = (id: string) => Math.max(0, game.upgradeLevels[id] || 0);
  const rd = (id: string) => Math.max(0, game.rdLevels[id] || 0);
  const global = (1 + rd('esd-conveyor') * 0.08)
    * (game.ownedPerks.includes('master-engineers') ? 1.195 : 1)
    * (game.speedBoostEndsAt > now ? 2 : 1);
  const extra = game.patentNodes.includes('extra-batches') ? 1.25 : 1;
  const dispatch = 1 + up('dispatch-speed') * 0.12;
  const speed = [
    1 + up('diagnostic-speed') * 0.14 + rd('rush-diagnostics') * 0.05,
    1 + up('conveyor') * 0.10,
    1 + up('calibration-speed') * 0.12,
    dispatch
  ];
  const slotIds = ['slots-diagnostics', 'slots-rework', 'slots-calibration', 'slots-qa'];
  return {
    spawnSeconds: 5 / ((1 + up('intake') * 0.12) * global),
    seconds: [6, 7, 5, 3].map((base, i) => base / (speed[i] * global)),
    slots: slotIds.map((id, i) => (i === 3 ? 1 : 2) + Math.min(5, up(id))),
    travelSeconds: 1.5 / ((1 + up('conveyor') * 0.10) * global),
    waitingSlots: Math.min(40, Math.ceil((8 + up('batch-capacity') * 2) * extra)),
    truckSlots: Math.min(40, Math.ceil((6 + up('batch-capacity') + rd('auto-jigs')) * extra)),
    truckSeconds: 6 / (dispatch * global),
    boardSeconds: 0.6 / (dispatch * global),
    unitValue: incomePerMinute(game, now) / REFERENCE_UNITS_PER_MIN,
    deliveryShare: 0.1 * (1 + up('lot-bonus') * 0.2) * (1 + rd('batch-yield') * 0.1) * (game.patentNodes.includes('offline-cap') ? 1.25 : 1),
    instantChance: Math.min(0.5, up('instant-fix') * 0.02),
    roomChance: Math.min(0.8, 0.2 + up('side-chance') * 0.03),
    rooms: SIDE_ROOMS.map(room => ({
      open: up(room.id) > 0,
      seconds: room.seconds / ((1 + up('side-speed') * 0.1) * global),
      slots: 1 + Math.min(4, up('side-slots')),
      value: room.value * (1 + up('side-value') * 0.15)
    }))
  };
}

/** Steady-state Credits per minute implied by the slowest part of the line. */
export function estimatedIncomePerMinute(game: GameState, now: number): number {
  const s = deriveStats(game, now);
  const perMinute = Math.min(
    60 / s.spawnSeconds,
    ...s.seconds.map((seconds, i) => 60 * s.slots[i] / (seconds * (1 - s.instantChance) + 0.25 * s.instantChance)),
    60 * s.truckSlots / (s.truckSeconds + s.truckSlots * Math.max(s.boardSeconds, s.seconds[3] / s.slots[3]))
  );
  const open = s.rooms.filter(room => room.open);
  const roomIncome = open.reduce((sum, room) => sum + s.unitValue * room.value
    * Math.min(perMinute * s.roomChance / open.length, 60 * room.slots / room.seconds), 0);
  return perMinute * s.unitValue * (1 + s.deliveryShare) + roomIncome;
}
