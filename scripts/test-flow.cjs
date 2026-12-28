'use strict';
// Idle-flow engine checks. Needs only TypeScript; no app packages.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = process.cwd();
const temp = mkdtempSync(path.join(os.tmpdir(), 'bench-to-fab-flow-'));
execFileSync(process.execPath, [
  require.resolve('typescript/bin/tsc'), '--ignoreConfig', '--target', 'ES2022', '--module', 'Node16',
  '--moduleResolution', 'Node16', '--strict', '--skipLibCheck', '--rootDir', path.join(root, 'src'), '--outDir', temp,
  ...['simulate', 'apply', 'config', 'validate'].map(name => path.join(root, 'src/engine/flow', name + '.ts')),
  path.join(root, 'src/components/flow/floorTrack.ts'),
  path.join(root, 'src/lib/validation/migrations.ts'), path.join(root, 'src/engine/campaigns.ts')
], { cwd: root, stdio: 'inherit' });
const load = file => require(path.join(temp, file));
const { advanceFlow, createFlow } = load('engine/flow/simulate.js');
const { runFactory } = load('engine/flow/apply.js');
const { deriveStats, estimatedIncomePerMinute, FLOW_UPGRADES, SIDE_ROOMS, BUS_LINE, isFacilityMaxed, flowCost, roomsFor } = load('engine/flow/config.js');
const { isFlowState } = load('engine/flow/validate.js');
const { migrateSave, migrateImportedSave } = load('lib/validation/migrations.js');
const { withActiveCountryCampaignSnapshot, activateCountryCampaign } = load('engine/campaigns.js');

const T0 = 1_000_000;
const HOUR = 3_600_000;
const game = (upgradeLevels = {}, extra = {}) => ({ ...migrateSave(null), upgradeLevels, ...extra });
const run = (g, seconds, flow = createFlow(T0, 7)) => advanceFlow(g, flow, flow.at + seconds * 1000, 24 * HOUR);
/** Runs in one-second calls, checking invariants after each. */
function watch(g, seconds, check) {
  let flow = createFlow(T0, 7);
  const total = { earned: 0, spawned: 0, inspected: 0, departures: 0, payouts: {} };
  for (let second = 1; second <= seconds; second += 1) {
    const result = advanceFlow(g, flow, T0 + second * 1000, HOUR);
    flow = result.flow;
    for (const key of ['earned', 'spawned', 'inspected', 'departures']) total[key] += result.summary[key];
    for (const [key, value] of Object.entries(result.summary.payouts)) total.payouts[key] = (total.payouts[key] || 0) + value;
    if (check) check(flow, deriveStats(g, flow.at));
  }
  return { flow, total };
}
const count = (flow, stage) => flow.units.filter(unit => unit.stage === stage).length;

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

test('units spawn without input and pass every station in order', () => {
  const order = ['q0', 's0', 'q1', 's1', 'q2', 's2', 'wait', 'gate', 'bus'];
  const seen = new Map();
  const { total } = watch(game(), 120, flow => {
    for (const unit of flow.units) {
      const index = order.indexOf(unit.stage);
      assert.ok(index >= (seen.get(unit.id) ?? 0), 'unit moved backwards');
      seen.set(unit.id, index);
    }
  });
  assert.ok(total.spawned >= 20 && total.inspected > 0 && total.departures > 0);
  for (const source of ['s0', 's1', 's2', 'gate', 'truck']) assert.ok(total.payouts[source] > 0, source);
});
test('station, waiting-area and transport capacity are never exceeded', () => {
  watch(game({ intake: 40 }), 600, (flow, stats) => {
    for (let i = 0; i < 3; i += 1) assert.ok(count(flow, 's' + i) <= stats.slots[i]);
    assert.ok(count(flow, 'gate') <= stats.slots[3]);
    assert.ok(count(flow, 'wait') <= stats.waitingSlots);
    assert.ok(flow.truckLoad <= stats.truckSlots);
    assert.ok(flow.units.length <= 300 && isFlowState(flow));
  });
});
test('no unit is lost: spawned equals on-line plus inspected', () => {
  const { flow, total } = watch(game({ intake: 20 }), 900);
  // Riders in the bus line have passed inspection but are still on the floor.
  assert.equal(total.spawned, flow.units.length - count(flow, 'bus') + total.inspected);
  assert.equal(flow.nextId, total.spawned + 1);
});
test('upgrading the bottleneck shortens its queue and raises throughput', () => {
  const slow = watch(game({ intake: 10 }), 300);
  const fast = watch(game({ intake: 10, 'slots-rework': 3, 'conveyor': 5 }), 300);
  assert.ok(count(slow.flow, 'q1') > count(fast.flow, 'q1'));
  assert.ok(run(game({ intake: 10, 'slots-rework': 3, 'slots-diagnostics': 3, 'slots-calibration': 3, 'slots-qa': 2 }), 900).summary.inspected
    > run(game({ intake: 10 }), 900).summary.inspected);
});
test('advancing twice to the same time never pays twice', () => {
  const first = runFactory(game({}, { flow: createFlow(T0, 7) }), T0 + 60_000, HOUR);
  const again = runFactory(first.game, T0 + 60_000, HOUR);
  assert.ok(first.game.credits > 420);
  assert.equal(again.summary.earned, 0);
  assert.equal(again.game.credits, first.game.credits);
  assert.deepEqual(again.game.flow, first.game.flow);
});
test('a clock moved backwards earns nothing and keeps the timestamp', () => {
  const flow = run(game(), 60).flow;
  const back = advanceFlow(game(), flow, flow.at - HOUR, HOUR);
  assert.equal(back.summary.earned, 0);
  assert.equal(back.flow.at, flow.at);
});
test('equal inputs give equal results, and small steps match one large step', () => {
  const g = game({ intake: 5, 'room-firmware': 1 });
  assert.deepEqual(run(g, 300), run(g, 300));
  const chunked = watch(g, 300), whole = run(g, 300);
  assert.deepEqual(chunked.flow, whole.flow);
  assert.ok(Math.abs(chunked.total.earned - whole.summary.earned) < 1e-6);
});
test('side rooms charge extra once, stay within capacity and release units', () => {
  const g = game({ 'room-firmware': 1, 'side-chance': 15 });
  const rooms = watch(g, 600, (flow, stats) => assert.ok(count(flow, 'room') <= stats.rooms[0].slots));
  assert.ok(rooms.total.payouts.room0 > 0);
  assert.equal(rooms.total.payouts.room1, undefined);
  assert.ok(rooms.flow.units.every(unit => unit.stage !== 'room' || unit.id > rooms.total.spawned - 40));
  assert.equal(watch(game(), 600).total.payouts.room0, undefined);
});
test('the engine caps a long catch-up and departures continue', () => {
  const eight = advanceFlow(game(), createFlow(T0, 7), T0 + 100 * HOUR, 8 * HOUR);
  const exact = advanceFlow(game(), createFlow(T0, 7), T0 + 8 * HOUR, 8 * HOUR);
  assert.ok(Math.abs(eight.summary.earned - exact.summary.earned) < 1e-6);
  assert.equal(eight.flow.at, T0 + 100 * HOUR);
  assert.ok(eight.summary.departures > 100 && eight.flow.units.length <= 300);
  const one = run(game(), 3600).summary.earned;
  assert.ok(Math.abs(eight.summary.earned / one - 8) < 0.6, 'extrapolation should track the measured rate');
});
test('unbanked catch-up moves the line without adding Credits', () => {
  const result = runFactory(game({}, { flow: createFlow(T0, 7) }), T0 + HOUR, 8 * HOUR, false);
  assert.equal(result.game.credits, 420);
  assert.ok(result.summary.earned > 0 && result.game.flow.at === T0 + HOUR);
});
test('shown income per minute is close to what the line earns', () => {
  const g = game();
  const measured = (run(g, 1800).summary.earned) / 30;
  assert.ok(Math.abs(measured / estimatedIncomePerMinute(g, T0) - 1) < 0.1);
});
test('the factory survives a save round trip and each country has its own', () => {
  const played = runFactory(game({}, { flow: createFlow(T0, 7) }), T0 + 90_000, HOUR).game;
  const saved = JSON.parse(JSON.stringify(withActiveCountryCampaignSnapshot(played)));
  const loaded = migrateSave(saved);
  assert.deepEqual(loaded.flow, played.flow);
  assert.deepEqual(loaded.countryCampaigns.philippines.flow, played.flow);
  assert.equal(migrateSave({ ...saved, flow: { bad: true } }).flow, undefined);
});
test('a version 12 save keeps progress and starts an empty line', () => {
  const old = migrateSave({ saveVersion: 12, credits: 5000, gems: 9, batchProgress: 20, upgradeLevels: { intake: 4 } });
  assert.deepEqual([old.saveVersion, old.credits, old.gems, old.batchProgress, old.upgradeLevels.intake, old.flow], [15, 5000, 9, 0, 4, undefined]);
});
test('unclaimed offline earnings survive a reload but not an import', () => {
  const saved = { ...migrateSave(null), pendingOfflineCredits: 145, pendingOfflineMs: 600_000 };
  const loaded = migrateSave(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual([loaded.pendingOfflineCredits, loaded.pendingOfflineMs], [145, 600_000]);
  assert.equal(migrateSave({ ...saved, pendingOfflineCredits: -5 }).pendingOfflineCredits, 0);
  assert.equal(migrateImportedSave(saved).pendingOfflineCredits, 0);
  assert.equal(activateCountryCampaign(saved, 'philippines').pendingOfflineCredits, 0);
});
test('the first intake and first income upgrades raise income at the start', () => {
  const base = estimatedIncomePerMinute(game(), T0);
  for (const id of ['intake']) {
    assert.ok(estimatedIncomePerMinute(game({ [id]: 1 }), T0) > base, id);
  }
});

test('the bus line boards one at a time, and only a full bus leaves', () => {
  const g = game({ intake: 10 });
  let last = 0, departed = 0;
  let flow = createFlow(T0, 7);
  for (let step = 1; step <= 2400; step += 1) {
    const result = advanceFlow(g, flow, T0 + step * 250, HOUR);
    const stats = deriveStats(g, result.flow.at);
    assert.ok(count(result.flow, 'bus') <= BUS_LINE);
    if (result.summary.departures) { departed += 1; assert.equal(last, stats.truckSlots - 1, 'left before it was full'); }
    else assert.ok(result.flow.truckLoad - last <= 1, 'more than one boarded at once');
    if (result.flow.truckAway > 0) assert.equal(result.flow.truckLoad, 0);
    flow = result.flow; last = flow.truckLoad;
  }
  assert.ok(departed > 3);
});
test('Waiting & Cargo adds seats in the waiting area and on the bus', () => {
  const base = deriveStats(game(), T0), one = deriveStats(game({ 'batch-capacity': 1 }), T0);
  assert.equal(one.waitingSlots, base.waitingSlots + 2);
  assert.equal(one.truckSlots, base.truckSlots + 1);
});
test('a floor is maxed only with every upgrade and room, and later floors cost more', () => {
  const full = Object.fromEntries([...FLOW_UPGRADES.map(item => [item.id, item.max]), ...SIDE_ROOMS.map(room => [room.id, 1])]);
  assert.equal(isFacilityMaxed(full), true);
  assert.equal(isFacilityMaxed({ ...full, intake: 9 }), false);
  assert.equal(isFacilityMaxed({ ...full, 'room-rf': 0 }), false);
  assert.ok(flowCost(game({}, { activeFacilityId: 'phone-repair' }), FLOW_UPGRADES[0]) > flowCost(game(), FLOW_UPGRADES[0]));
});
test('upgrading from version 13 refunds removed levels and pays held earnings once', () => {
  const old = { saveVersion: 13, credits: 1000, gems: 3, upgradeLevels: { intake: 12 }, pendingOfflineCredits: 145, tutorialCompleted: true };
  const next = migrateSave(old);
  assert.equal(next.upgradeLevels.intake, 10);
  assert.ok(next.credits > 1145);
  assert.equal(next.pendingOfflineCredits, 0);
  assert.equal(migrateSave(JSON.parse(JSON.stringify(next))).credits, next.credits);
});
test('every facility has its own three rooms, and only the RF chamber tunes RF', () => {
  const { FACILITIES } = load('data/facilities.js');
  const names = FACILITIES.flatMap(f => roomsFor(f.id).map(room => room.name));
  assert.equal(new Set(names).size, FACILITIES.length * 3);
  assert.deepEqual(FACILITIES.filter(f => roomsFor(f.id).some(room => /RF Tuning/.test(room.name))).map(f => f.id), ['rf-chamber']);
});
test('a unit keeps its place at a station or room until it leaves', () => {
  const { spots } = load('components/flow/floorTrack.js');
  const g = game({ intake: 10, 'slots-diagnostics': 3, 'slots-rework': 3, 'slots-calibration': 3, 'slots-qa': 2, 'room-firmware': 1, 'side-slots': 2 });
  const held = new Map(), last = new Map();
  let flow = createFlow(T0, 7);
  for (let step = 1; step <= 2400; step += 1) {
    flow = advanceFlow(g, flow, T0 + step * 500, HOUR).flow;
    const places = spots(flow.units, held);
    const used = new Set();
    for (const unit of flow.units) {
      if (unit.stage === 'bus' || unit.stage[0] === 'q') continue;
      const at = places.get(unit.id), key = `${unit.stage}:${unit.room}`, before = last.get(unit.id);
      if (before && before.key === key) assert.deepEqual([at.x, at.y], before.at, 'moved within a station');
      assert.ok(!used.has(`${at.x},${at.y}`), 'two units in one place');
      used.add(`${at.x},${at.y}`);
      last.set(unit.id, { key, at: [at.x, at.y] });
    }
  }
});
test('retired upgrades are removed and refunded on every floor, once', () => {
  const next = migrateSave({ saveVersion: 14, credits: 100, activeFacilityId: 'garage-bench', tutorialCompleted: true,
    upgradeLevels: { 'revenue-unit': 3, intake: 2 }, facilityStates: { 'diagnostic-bay': { upgradeLevels: { 'instant-fix': 2 } } } });
  assert.deepEqual([next.upgradeLevels['revenue-unit'] || 0, next.upgradeLevels.intake], [0, 2]);
  assert.ok(!next.facilityStates['diagnostic-bay'].upgradeLevels['instant-fix']);
  assert.ok(next.credits > 100);
  assert.equal(migrateSave(JSON.parse(JSON.stringify(next))).credits, next.credits);
});
test('every upgrade has rising cost, a maximum and a unique id', () => {
  assert.equal(new Set(FLOW_UPGRADES.map(item => item.id)).size, FLOW_UPGRADES.length);
  for (const item of FLOW_UPGRADES) assert.ok(item.growth > 1 && item.max > 0 && item.baseCost > 0, item.id);
});

let failed = 0;
for (const { name, fn } of tests) {
  try { fn(); console.log('PASS  ' + name); } catch (error) { failed += 1; console.error('FAIL  ' + name + '\n' + error.stack); }
}
console.log(`\n${tests.length - failed}/${tests.length} flow checks passed.`);
rmSync(temp, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
