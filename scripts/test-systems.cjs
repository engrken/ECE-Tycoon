'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = process.cwd();
const temp = mkdtempSync(path.join(os.tmpdir(), 'bench-to-fab-systems-'));
const compiler = require.resolve('typescript/bin/tsc');
const tests = [];
const test = (name, run) => tests.push({ name, run });

function makeGame(overrides = {}) {
  return {
    activeCountryId: 'philippines', countryCampaigns: {},
    credits: 2000, patentCredits: 4, prestigeCount: 2, runLifetimeCredits: 8500,
    unlockedFacilityIds: ['garage-bench', 'diagnostic-bay'], activeFacilityId: 'diagnostic-bay',
    upgradeLevels: { 'dispatch-speed': 3 }, rdLevels: { 'rd-automation': 2 },
    boostEndsAt: 12345, speedBoostEndsAt: 67890, batchProgress: 19,
    patentNodes: ['offline-cap'], careerLevel: 18, careerXp: 73,
    totalCareerXpEarned: 9000, gems: 42, campaignPlaySeconds: 88, engineerIds: ['mika'],
    engineerStars: { mika: 3 }, engineerMastery: { mika: 2 },
    equipmentIds: ['dmm'], ownedPerks: ['master-engineers'],
    settings: { music: 55, sounds: 75, mute: false, haptics: true, unitPaths: true },
    ...overrides
  };
}
function campaignProgress(overrides = {}) {
  return {
    credits: 420, patentCredits: 0, prestigeCount: 0, runLifetimeCredits: 420,
    unlockedFacilityIds: ['garage-bench'], activeFacilityId: 'garage-bench',
    upgradeLevels: {}, rdLevels: {}, boostEndsAt: 0, speedBoostEndsAt: 0,
    batchProgress: 0, campaignPlaySeconds: 0, patentNodes: [], ...overrides
  };
}

let campaignModule, migrationModule, prestigeModule, economyModule, gachaModule, masteryModule, rewardsModule, progressionModule, monetizationModule, safeNumbersModule, shopOffers, engineers, equipment, countries;
function loadModules() {
  execFileSync(process.execPath, [
    compiler, '--ignoreConfig', '--target', 'ES2022', '--module', 'Node16', '--moduleResolution', 'Node16',
    '--strict', '--skipLibCheck', '--esModuleInterop',
    '--rootDir', path.join(root, 'src'), '--outDir', temp,
    path.join(root, 'src/engine/campaigns.ts'),
    path.join(root, 'src/engine/prestige.ts'),
    path.join(root, 'src/engine/economy.ts'),
    path.join(root, 'src/engine/gacha.ts'),
    path.join(root, 'src/engine/mastery.ts'),
    path.join(root, 'src/engine/rewards.ts'),
    path.join(root, 'src/engine/progression.ts'),
    path.join(root, 'src/engine/monetization.ts'),
    path.join(root, 'src/engine/safeNumbers.ts'),
    path.join(root, 'src/data/shop.ts'),
    path.join(root, 'src/data/engineers.ts'),
    path.join(root, 'src/data/equipment.ts'),
    path.join(root, 'src/lib/validation/migrations.ts')
  ], { cwd: root, stdio: 'inherit' });
  campaignModule = require(path.join(temp, 'engine/campaigns.js'));
  migrationModule = require(path.join(temp, 'lib/validation/migrations.js'));
  prestigeModule = require(path.join(temp, 'engine/prestige.js'));
  economyModule = require(path.join(temp, 'engine/economy.js'));
  gachaModule = require(path.join(temp, 'engine/gacha.js'));
  masteryModule = require(path.join(temp, 'engine/mastery.js'));
  rewardsModule = require(path.join(temp, 'engine/rewards.js'));
  progressionModule = require(path.join(temp, 'engine/progression.js'));
  monetizationModule = require(path.join(temp, 'engine/monetization.js'));
  safeNumbersModule = require(path.join(temp, 'engine/safeNumbers.js'));
  shopOffers = require(path.join(temp, 'data/shop.js')).SHOP_OFFERS;
  engineers = require(path.join(temp, 'data/engineers.js')).ENGINEERS;
  equipment = require(path.join(temp, 'data/equipment.js')).EQUIPMENT;
  countries = require(path.join(temp, 'data/countries.js'));
}
function withSouthKoreaPlayable(run) {
  const korea = countries.COUNTRY_CAMPAIGNS.find(item => item.id === 'south-korea');
  assert.ok(korea, 'South Korea must remain in the country catalog');
  const originalStatus = korea.status;
  korea.status = 'active';
  try { return run(); } finally { korea.status = originalStatus; }
}

test('currency and counter accumulation stays within save-safe numeric bounds', () => {
  const maximum = Number.MAX_SAFE_INTEGER;
  assert.equal(safeNumbersModule.addWithinSafeRange(maximum - 2, 3), maximum);
  assert.equal(safeNumbersModule.addWithinSafeRange(maximum, maximum), maximum);
  assert.equal(safeNumbersModule.addWithinSafeRange(100, 20, 110), 110);
  assert.equal(safeNumbersModule.addWithinSafeRange(Number.POSITIVE_INFINITY, 5), 5);
  assert.equal(safeNumbersModule.addWithinSafeRange(5, Number.POSITIVE_INFINITY), maximum);
  assert.equal(safeNumbersModule.addWithinSafeRange(-5, 3), 3);
  assert.equal(safeNumbersModule.MAX_SAVE_PROGRESSION_LEVEL, 5000);
  assert.equal(safeNumbersModule.canIncreaseProgressionLevel(4999), true);
  assert.equal(safeNumbersModule.canIncreaseProgressionLevel(5000), false);
  assert.equal(safeNumbersModule.canIncreaseProgressionLevel(5001), false);
  assert.equal(safeNumbersModule.canIncreaseProgressionLevel(Number.NaN), false);
  assert.equal(safeNumbersModule.clampTickSeconds(1), 1);
  assert.equal(safeNumbersModule.clampTickSeconds(30), 5);
  assert.equal(safeNumbersModule.clampTickSeconds(-1), 0);
  assert.equal(safeNumbersModule.clampTickSeconds(Number.NaN), 0);
});

test('planned and unknown countries cannot be activated', () => {
  const game = makeGame();
  assert.throws(() => campaignModule.activateCountryCampaign(game, 'south-korea'), /not available yet/);
  assert.throws(() => campaignModule.activateCountryCampaign(game, 'taiwan'), /not available yet/);
  assert.throws(() => campaignModule.activateCountryCampaign(game, 'not-a-country'), /not available yet/);
});
test('a newly launched country starts with a clean national campaign', () => {
  withSouthKoreaPlayable(() => {
    const started = campaignModule.activateCountryCampaign(makeGame(), 'south-korea', 777);
    assert.equal(started.activeCountryId, 'south-korea');
    assert.equal(started.credits, 420);
    assert.equal(started.patentCredits, 0);
    assert.equal(started.prestigeCount, 0);
    assert.equal(started.runLifetimeCredits, 420);
    assert.deepEqual(started.unlockedFacilityIds, ['garage-bench']);
    assert.equal(started.activeFacilityId, 'garage-bench');
    assert.deepEqual(started.upgradeLevels, {});
    assert.deepEqual(started.rdLevels, {});
    assert.equal(started.boostEndsAt, 0);
    assert.equal(started.speedBoostEndsAt, 0);
    assert.equal(started.batchProgress, 0);
    assert.equal(started.campaignPlaySeconds, 0);
    assert.deepEqual(started.patentNodes, []);
    assert.equal(started.lastSavedAt, 777);
    assert.equal(started.countryCampaigns.philippines.credits, 2000);
    assert.deepEqual(started.countryCampaigns.philippines.patentNodes, ['offline-cap']);
  });
});
test('country switching saves and restores factory progress without leakage', () => {
  withSouthKoreaPlayable(() => {
    const koreaStart = campaignModule.activateCountryCampaign(makeGame(), 'south-korea', 100);
    const koreaProgress = {
      ...koreaStart, credits: 1234, patentCredits: 7, prestigeCount: 1,
      runLifetimeCredits: 5678, unlockedFacilityIds: ['garage-bench', 'diagnostic-bay'],
      activeFacilityId: 'diagnostic-bay', upgradeLevels: { 'dispatch-speed': 9 },
      rdLevels: { 'rd-automation': 4 }, boostEndsAt: 300, speedBoostEndsAt: 400,
      batchProgress: 23, campaignPlaySeconds: 44, patentNodes: ['faster-start', 'offline-cap']
    };
    const returnedToPhilippines = campaignModule.activateCountryCampaign(koreaProgress, 'philippines', 200);
    assert.equal(returnedToPhilippines.credits, 2000);
    assert.equal(returnedToPhilippines.patentCredits, 4);
    assert.equal(returnedToPhilippines.activeFacilityId, 'diagnostic-bay');
    assert.deepEqual(returnedToPhilippines.patentNodes, ['offline-cap']);
    assert.deepEqual(returnedToPhilippines.upgradeLevels, { 'dispatch-speed': 3 });
    assert.equal(returnedToPhilippines.campaignPlaySeconds, 88);
    const returnedToKorea = campaignModule.activateCountryCampaign(returnedToPhilippines, 'south-korea', 300);
    assert.equal(returnedToKorea.credits, 1234);
    assert.equal(returnedToKorea.patentCredits, 7);
    assert.equal(returnedToKorea.prestigeCount, 1);
    assert.equal(returnedToKorea.runLifetimeCredits, 5678);
    assert.equal(returnedToKorea.activeFacilityId, 'diagnostic-bay');
    assert.deepEqual(returnedToKorea.upgradeLevels, { 'dispatch-speed': 9 });
    assert.deepEqual(returnedToKorea.rdLevels, { 'rd-automation': 4 });
    assert.deepEqual(returnedToKorea.patentNodes, ['faster-start', 'offline-cap']);
    assert.equal(returnedToKorea.batchProgress, 23);
    assert.equal(returnedToKorea.campaignPlaySeconds, 44);
  });
});
test('career and collectible state remains player-wide across campaigns', () => {
  withSouthKoreaPlayable(() => {
    const game = makeGame();
    const started = campaignModule.activateCountryCampaign(game, 'south-korea');
    for (const key of ['careerLevel', 'careerXp', 'totalCareerXpEarned', 'gems',
      'engineerIds', 'engineerStars', 'engineerMastery', 'equipmentIds', 'ownedPerks', 'settings']) {
      assert.deepEqual(started[key], game[key], key + ' should remain player-wide');
    }
  });
});
test('active-country snapshots copy mutable nested progress', () => {
  const game = makeGame();
  const snapshot = campaignModule.withActiveCountryCampaignSnapshot(game);
  assert.notEqual(snapshot.countryCampaigns.philippines.unlockedFacilityIds, game.unlockedFacilityIds);
  assert.notEqual(snapshot.countryCampaigns.philippines.upgradeLevels, game.upgradeLevels);
  assert.notEqual(snapshot.countryCampaigns.philippines.patentNodes, game.patentNodes);
  snapshot.countryCampaigns.philippines.unlockedFacilityIds.push('mutated-only-in-snapshot');
  snapshot.countryCampaigns.philippines.upgradeLevels.extra = 99;
  snapshot.countryCampaigns.philippines.patentNodes.push('mutated-only-in-snapshot');
  assert.deepEqual(game.unlockedFacilityIds, ['garage-bench', 'diagnostic-bay']);
  assert.deepEqual(game.upgradeLevels, { 'dispatch-speed': 3 });
  assert.deepEqual(game.patentNodes, ['offline-cap']);
});
test('schema v6 migration assigns legacy Patent Tree only to the active country', () => {
  const legacyKorea = campaignProgress({
    credits: 800, patentCredits: 3, prestigeCount: 1, runLifetimeCredits: 4000,
    unlockedFacilityIds: ['garage-bench', 'diagnostic-bay'], activeFacilityId: 'diagnostic-bay',
    upgradeLevels: { 'dispatch-speed': 2 }, patentNodes: ['legacy-node-must-not-leak']
  });
  const migrated = migrationModule.migrateSave({
    saveVersion: 6, activeCountryId: 'philippines', credits: 900, patentCredits: 5,
    prestigeCount: 2, runLifetimeCredits: 6500,
    unlockedFacilityIds: ['garage-bench', 'diagnostic-bay'], activeFacilityId: 'diagnostic-bay',
    upgradeLevels: { 'dispatch-speed': 4 }, rdLevels: { 'rd-automation': 3 },
    boostEndsAt: 111, speedBoostEndsAt: 222, batchProgress: 13, // Valid in-flight progress below the current 24-slot dispatch capacity.
    patentNodes: ['faster-start', 'offline-cap', 'faster-start'],
    countryCampaigns: { 'south-korea': legacyKorea }
  });
  assert.equal(migrated.saveVersion, 13);
  assert.equal(migrated.credits, 900);
  assert.equal(migrated.activeCountryId, 'philippines');
  assert.deepEqual(migrated.patentNodes, ['faster-start', 'offline-cap']);
  assert.deepEqual(migrated.countryCampaigns.philippines.patentNodes, ['faster-start', 'offline-cap']);
  assert.equal(migrated.countryCampaigns.philippines.credits, 900);
  assert.equal(migrated.countryCampaigns.philippines.campaignPlaySeconds, 0);
  assert.deepEqual(migrated.countryCampaigns['south-korea'].patentNodes, []);
  assert.equal(migrated.countryCampaigns['south-korea'].campaignPlaySeconds, 0);
  assert.equal(migrated.countryCampaigns['south-korea'].credits, 800);
  assert.deepEqual(migrated.countryCampaigns['south-korea'].upgradeLevels, { 'dispatch-speed': 2 });
  assert.equal(migrated.batchProgress, 0, 'the retired shared batch bar is dropped, never paid out');
});
test('schema v7 migration retains independent Patent Trees in saved country snapshots', () => {
  const migrated = migrationModule.migrateSave({
    saveVersion: 7, activeCountryId: 'philippines', patentNodes: ['offline-cap'],
    countryCampaigns: {
      'south-korea': campaignProgress({
        credits: 1200, patentCredits: 8, campaignPlaySeconds: 321, patentNodes: ['faster-start', 'higher-yield']
      })
    }
  });
  assert.deepEqual(migrated.countryCampaigns.philippines.patentNodes, ['offline-cap']);
  assert.deepEqual(migrated.countryCampaigns['south-korea'].patentNodes, ['faster-start', 'higher-yield']);
  assert.equal(migrated.countryCampaigns['south-korea'].campaignPlaySeconds, 321);
});
test('unknown or currently planned active-country IDs fall back to the Philippines', () => {
  for (const requestedCountry of ['south-korea', 'taiwan', 'unknown-country']) {
    const migrated = migrationModule.migrateSave({
      saveVersion: 7, activeCountryId: requestedCountry, patentNodes: ['faster-start']
    });
    assert.equal(migrated.activeCountryId, 'philippines');
    assert.deepEqual(migrated.patentNodes, ['faster-start']);
  }
});
test('malformed imported career progress is rejected before level-up work', () => {
  assert.throws(() => migrationModule.migrateSave({
    saveVersion: 9, careerLevel: 1, careerXp: 1e308
  }), /career XP/i);
  assert.throws(() => migrationModule.migrateSave({
    saveVersion: 9, careerLevel: 10001, careerXp: 0
  }), /career level/i);
});
test('retired batch progress is dropped on migration and still validated on current saves', () => {
  const legacy = migrationModule.migrateSave({ saveVersion: 9, batchProgress: 24, credits: 900 });
  assert.equal(legacy.batchProgress, 0);
  assert.equal(legacy.credits, 900);
  assert.throws(() => migrationModule.migrateSave({ saveVersion: 13, batchProgress: 24 }), /batch progress/i);
});
test('imported progression levels are bounded before income and mastery math', () => {
  const migrated = migrationModule.migrateSave({
    saveVersion: 9, upgradeLevels: { intake: 9000 }, rdLevels: { 'rd-automation': 9000 },
    engineerMastery: { mika: 9000 }
  });
  assert.equal(migrated.upgradeLevels.intake, 5000);
  assert.equal(migrated.rdLevels['rd-automation'], 5000);
  assert.equal(migrated.engineerMastery.mika, 5000);
});

test('auto-upgrade intervals use robust elapsed-time boundaries', () => {
  assert.equal(prestigeModule.countElapsedIntervals(14.5, 15.25), 1);
  assert.equal(prestigeModule.countElapsedIntervals(15, 15), 0);
  assert.equal(prestigeModule.countElapsedIntervals(15, 60), 3);
  assert.equal(prestigeModule.countElapsedIntervals(30, 15), 0);
  assert.equal(prestigeModule.countElapsedIntervals(0, 30, 15), 2);
  assert.equal(prestigeModule.countElapsedIntervals(0, 30, 0), 0);
});


function economyState(overrides = {}) {
  return makeGame({
    unlockedFacilityIds: ['garage-bench'],
    activeTeam: {},
    engineerIds: [],
    engineerStars: {},
    engineerMastery: {},
    equipmentIds: [],
    patentCredits: 0,
    patentNodes: [],
    upgradeLevels: {},
    rdLevels: {},
    ownedPerks: [],
    boostEndsAt: 0,
    ...overrides
  });
}

test('base income starts from unlocked facility production only', () => {
  assert.equal(economyModule.incomePerMinute(economyState(), 1000), 12);
  assert.equal(economyModule.incomePerMinute(economyState({ unlockedFacilityIds: ['garage-bench', 'diagnostic-bay'] }), 1000), 46);
});

test('income modifiers stack only from owned and assigned player assets', () => {
  const base = economyState();
  const staffed = economyState({
    engineerIds: ['mika'],
    activeTeam: { Lead: 'mika' },
    engineerStars: { mika: 1 }
  });
  const equipped = economyState({ equipmentIds: ['dmm'] });
  assert.ok(Math.abs(economyModule.incomePerMinute(staffed, 1000) - 12.4608) < 1e-9);
  assert.ok(Math.abs(economyModule.incomePerMinute(equipped, 1000) - 12.6) < 1e-9);
  assert.ok(economyModule.incomePerMinute(base, 1000) < economyModule.incomePerMinute(staffed, 1000));
});

test('timed income boosts expire at their exact deadline', () => {
  const boosted = economyState({ boostEndsAt: 2000 });
  assert.equal(economyModule.incomePerMinute(boosted, 1999), 24);
  assert.equal(economyModule.incomePerMinute(boosted, 2000), 12);
});

test('offline earnings apply a boost only for the part of the absence it overlaps', () => {
  const start = 1_000_000;
  const twoHours = 2 * 60 * 60 * 1000;
  const expiresAfterOneHour = start + 60 * 60 * 1000;
  const game = economyState({ boostEndsAt: expiresAfterOneHour });
  const result = economyModule.calculateOfflineEarnings(game, start, start + twoHours, twoHours);
  assert.equal(result.elapsedMs, twoHours);
  // One hour at 2x and one hour at 1x = 3 hours of base-rate income.
  assert.equal(result.credits, 12 * 180);
});

test('offline earnings double only when the timed boost spans the full absence', () => {
  const start = 2_000_000;
  const twoHours = 2 * 60 * 60 * 1000;
  const game = economyState({ boostEndsAt: start + twoHours + 1 });
  const result = economyModule.calculateOfflineEarnings(game, start, start + twoHours, twoHours);
  assert.equal(result.credits, 12 * 2 * 120);
});

test('offline earnings do not apply a timed boost that expired before the absence', () => {
  const start = 3_000_000;
  const twoHours = 2 * 60 * 60 * 1000;
  const game = economyState({ boostEndsAt: start - 1 });
  const result = economyModule.calculateOfflineEarnings(game, start, start + twoHours, twoHours);
  // The boost expired before the two-hour absence, so base income is earned for 120 minutes.
  assert.equal(result.credits, 12 * 120);
});

test('offline earnings respect the 8-hour or 24-hour cap before calculating production', () => {
  const start = 4_000_000;
  const requested = 30 * 60 * 60 * 1000;
  const cap = 8 * 60 * 60 * 1000;
  const result = economyModule.calculateOfflineEarnings(economyState(), start, start + requested, cap);
  assert.equal(result.elapsedMs, cap);
  assert.equal(result.credits, 12 * 8 * 60);
});

test('offline earnings require a full minute and reject invalid clock values safely', () => {
  const start = 5_000_000;
  const game = economyState({ boostEndsAt: start + 30_000 });
  assert.deepEqual(economyModule.calculateOfflineEarnings(game, start, start + 59_999, 60_000), {
    elapsedMs: 59_999, credits: 0
  });
  assert.deepEqual(economyModule.calculateOfflineEarnings(game, NaN, start + 10_000, 60_000), {
    elapsedMs: 0, credits: 0
  });
  assert.deepEqual(economyModule.calculateOfflineEarnings(game, start, start - 1, 60_000), {
    elapsedMs: 0, credits: 0
  });
});

test('Patent Tree and Patent Credits income bonuses remain explicit multipliers', () => {
  const noPatent = economyState();
  const localYield = economyState({ patentNodes: ['base-yield'] });
  const unspentCredits = economyState({ patentCredits: 2 });
  assert.equal(economyModule.incomePerMinute(localYield, 1000), 15);
  assert.ok(Math.abs(economyModule.incomePerMinute(unspentCredits, 1000) - 14.4) < 1e-9);
  assert.equal(economyModule.incomePerMinute(noPatent, 1000), 12);
});

test('mastery income compounding stays finite at the maximum imported progression levels', () => {
  const maxUpgrades = ['intake','conveyor','facility-revenue','batch-capacity','dispatch-speed','lot-bonus','diagnostic-speed','instant-fix','revenue-unit'];
  const maxResearch = ['batch-yield','component-sourcing','esd-conveyor','rush-diagnostics','auto-jigs','rd-automation','iso-qa'];
  const maxState = economyState({
    patentCredits: Number.MAX_SAFE_INTEGER,
    upgradeLevels: Object.fromEntries(maxUpgrades.map(id => [id, 5000])),
    rdLevels: Object.fromEntries(maxResearch.map(id => [id, 5000]))
  });
  assert.equal(economyModule.masteryIncomeMultiplier(10), Math.pow(1.01, 10));
  assert.ok(Number.isFinite(economyModule.masteryIncomeMultiplier(80_000)));
  assert.equal(economyModule.masteryIncomeMultiplier(80_000), Math.pow(1.01, 20_000));
  assert.ok(Number.isFinite(economyModule.incomePerMinute(maxState, 1000)));
});

test('production speed and manual station progress use the documented upgrade effects', () => {
  const upgraded = economyState({
    upgradeLevels: { intake: 2, conveyor: 1, 'dispatch-speed': 1, 'diagnostic-speed': 1 },
    rdLevels: { 'esd-conveyor': 2, 'rush-diagnostics': 15 }
  });
  assert.ok(Math.abs(economyModule.productionSpeedMultiplier(upgraded) - 1.76) < 1e-9);
  assert.equal(economyModule.stationProgressFraction(upgraded), 0.1);
  assert.equal(economyModule.stationProgressFraction(economyState({ rdLevels: { 'rush-diagnostics': 99 } })), 0.1);
});

test('R&D discounts are capped at 50 percent and never make a purchase free', () => {
  const undiscounted = economyState();
  const discounted = economyState({ rdLevels: { 'rd-automation': 10 } });
  const overDiscounted = economyState({ rdLevels: { 'rd-automation': 25 } });
  assert.equal(economyModule.researchCost(100, 2, 2, undiscounted), 400);
  assert.equal(economyModule.researchCost(100, 2, 2, discounted), 200);
  assert.equal(economyModule.researchCost(1, 1.1, 0, overDiscounted), 1);
  assert.equal(economyModule.researchCost(100, 2, 0, overDiscounted), 50);
});

test('batch payouts respect Patent batch capacity and lot/research yield', () => {
  const base = economyState();
  const improved = economyState({
    patentNodes: ['extra-batches'],
    upgradeLevels: { 'lot-bonus': 2 },
    rdLevels: { 'batch-yield': 3 }
  });
  assert.equal(economyModule.batchPayout(base, 1, 1000), 0.5);
  assert.ok(Math.abs(economyModule.batchPayout(improved, 1, 1000) - 1.1375) < 1e-9);
  assert.equal(economyModule.batchPayout(base, 0, 1000), 0);
});

test('base and Patent-adjusted gacha odds each total exactly 100 percent', () => {
  for (const table of [gachaModule.ENGINEER_GACHA_RATES, gachaModule.EQUIPMENT_GACHA_RATES]) {
    for (const tier of ['basic', 'premium']) {
      const rates = table[tier];
      assert.equal(Object.values(rates).reduce((sum, value) => sum + value, 0), 100);
      const adjusted = gachaModule.withPatentDropBonus(rates, true);
      assert.equal(Object.values(adjusted).reduce((sum, value) => sum + value, 0), 100);
      assert.deepEqual(gachaModule.withPatentDropBonus(rates, false), rates);
    }
  }
});

test('rarity rolls respect cumulative probability boundaries', () => {
  const rates = gachaModule.ENGINEER_GACHA_RATES.basic;
  assert.equal(gachaModule.rollRarity(rates, () => 0), 'Common');
  assert.equal(gachaModule.rollRarity(rates, () => 0.55), 'Rare');
  assert.equal(gachaModule.rollRarity(rates, () => 0.85), 'Epic');
  assert.equal(gachaModule.rollRarity(rates, () => 0.97), 'Legendary');
});

test('equipment rarity thresholds and deterministic rarity selection remain stable', () => {
  assert.equal(gachaModule.equipmentRarity(0.1), 'Common');
  assert.equal(gachaModule.equipmentRarity(0.11), 'Rare');
  assert.equal(gachaModule.equipmentRarity(0.2), 'Rare');
  assert.equal(gachaModule.equipmentRarity(0.21), 'Epic');
  assert.equal(gachaModule.equipmentRarity(0.26), 'Epic');
  assert.equal(gachaModule.equipmentRarity(0.27), 'Legendary');
  const items = [{ name: 'common', rarity: 'Common' }, { name: 'legendary', rarity: 'Legendary' }];
  assert.equal(gachaModule.pickByRarity(items, 'Legendary', item => item.rarity, () => 0).name, 'legendary');
  assert.throws(() => gachaModule.pickByRarity(items, 'Epic', item => item.rarity, () => 0.99), /No items are configured/);
});

test('engineer mastery cost and power scale monotonically', () => {
  const engineer = { id: 'sample', name: 'Sample', role: 'Lead', rarity: 'Rare', boost: 0.12 };
  assert.equal(masteryModule.engineerMasteryCost(0), 3);
  assert.equal(masteryModule.engineerMasteryCost(1), 5);
  assert.equal(masteryModule.engineerMasteryCost(5), 13);
  assert.ok(masteryModule.engineerPower(engineer, 5, 0) > masteryModule.engineerPower(engineer, 1, 0));
  assert.ok(masteryModule.engineerPower(engineer, 1, 10) > masteryModule.engineerPower(engineer, 1, 0));
});


test('every advertised gacha rarity has a real engineer and equipment pool', () => {
  const rarities = ['Common', 'Rare', 'Epic', 'Legendary'];
  const engineerCounts = Object.fromEntries(rarities.map(rarity => [
    rarity, engineers.filter(item => item.rarity === rarity).length
  ]));
  const equipmentCounts = Object.fromEntries(rarities.map(rarity => [
    rarity, equipment.filter(item => gachaModule.equipmentRarity(item.boost) === rarity).length
  ]));
  assert.deepEqual(engineerCounts, { Common: 3, Rare: 6, Epic: 4, Legendary: 3 });
  assert.deepEqual(equipmentCounts, { Common: 7, Rare: 9, Epic: 6, Legendary: 2 });
  for (const rarity of rarities) {
    assert.equal(gachaModule.pickByRarity(engineers, rarity, item => item.rarity, () => 0).rarity, rarity);
    assert.equal(gachaModule.equipmentRarity(
      gachaModule.pickByRarity(equipment, rarity, item => gachaModule.equipmentRarity(item.boost), () => 0).boost
    ), rarity);
  }
});

test('gacha selection rejects missing rarity pools and invalid random sources', () => {
  assert.throws(
    () => gachaModule.pickByRarity([{ rarity: 'Common' }], 'Legendary', item => item.rarity),
    /No items are configured/
  );
  assert.throws(
    () => gachaModule.pickByRarity([{ rarity: 'Common' }], 'Common', item => item.rarity, () => 1),
    /finite value in \[0, 1\)/
  );
  assert.throws(
    () => gachaModule.pickByRarity([{ rarity: 'Common' }], 'Common', item => item.rarity, () => Number.NaN),
    /finite value in \[0, 1\)/
  );
});

test('daily login reward milestones and invalid inputs remain finite', () => {
  assert.deepEqual(rewardsModule.dailyLoginReward(100, 1), { credits: 300, gems: 0 });
  assert.deepEqual(rewardsModule.dailyLoginReward(100, 7), { credits: 3000, gems: 5 });
  assert.deepEqual(rewardsModule.dailyLoginReward(100, 15), { credits: 6000, gems: 10 });
  assert.deepEqual(rewardsModule.dailyLoginReward(100, 30), { credits: 12000, gems: 30 });
  assert.deepEqual(rewardsModule.dailyLoginReward(100, 45), { credits: 2000, gems: 0 });
  assert.deepEqual(rewardsModule.dailyLoginReward(-100, 7), { credits: 1, gems: 5 });
  assert.ok(Number.isFinite(rewardsModule.dailyLoginReward(Number.NaN, Number.NaN).credits));
  assert.ok(Number.isFinite(rewardsModule.dailyLoginReward(Number.POSITIVE_INFINITY, 30).credits));
});

test('career XP thresholds and professional rank labels stay aligned', () => {
  assert.equal(progressionModule.xpForNextLevel(1), 150);
  assert.equal(progressionModule.rankForLevel(1), 'Apprentice');
  assert.equal(progressionModule.rankForLevel(5), 'Bench Technician');
  assert.equal(progressionModule.rankForLevel(10), 'Junior ECE');
  assert.equal(progressionModule.rankForLevel(20), 'Licensed ECE');
  assert.equal(progressionModule.rankForLevel(60), 'Distinguished Fellow I');
  assert.equal(progressionModule.rankForLevel(70), 'Distinguished Fellow II');
  assert.equal(progressionModule.MAX_CAREER_LEVEL, 10_000);
});

test('career XP cannot level beyond the save-supported career ceiling', () => {
  const levelUp = progressionModule.applyCareerXp({
    careerXp: progressionModule.xpForNextLevel(1) - 1,
    careerLevel: 1, gems: 0, credits: 0, totalCareerXpEarned: 0
  }, 1);
  assert.equal(levelUp.careerLevel, 2);
  assert.equal(levelUp.careerXp, 0);
  assert.equal(levelUp.gems, 1);
  assert.equal(levelUp.credits, 160);

  const threshold = progressionModule.xpForNextLevel(progressionModule.MAX_CAREER_LEVEL);
  const capped = progressionModule.applyCareerXp({
    careerXp: threshold - 1, careerLevel: progressionModule.MAX_CAREER_LEVEL,
    gems: 10, credits: 100, totalCareerXpEarned: 50
  }, 1000);
  assert.equal(capped.careerLevel, progressionModule.MAX_CAREER_LEVEL);
  assert.equal(capped.careerXp, threshold - 1);
  assert.equal(capped.gems, 10);
  assert.equal(capped.credits, 100);
  assert.equal(capped.totalCareerXpEarned, 1050);
  assert.ok(capped.careerXp < progressionModule.xpForNextLevel(capped.careerLevel));
  assert.equal(progressionModule.applyCareerXp(capped, Number.NaN), capped);
});


test('Tape-Out requires the campaign prestige threshold and scales it by prestige rank', () => {
  assert.equal(prestigeModule.calculateTapeOut(makeGame({ prestigeCount: 0, runLifetimeCredits: 999999 }), 1234), null);
  assert.equal(prestigeModule.calculateTapeOut(makeGame({ prestigeCount: 1, runLifetimeCredits: 2499999 }), 1234), null);
  const first = prestigeModule.calculateTapeOut(makeGame({ prestigeCount: 0, runLifetimeCredits: 1000000 }), 1234);
  const second = prestigeModule.calculateTapeOut(makeGame({ prestigeCount: 1, runLifetimeCredits: 2500000 }), 1234);
  assert.equal(first.patents, 1);
  assert.equal(second.patents, 1);
  assert.equal(first.game.lastSavedAt, 1234);
});

test('Tape-Out awards patent credits and resets only the national factory run', () => {
  const original = makeGame({
    activeCountryId: 'philippines',
    credits: 900000,
    patentCredits: 4,
    prestigeCount: 0,
    runLifetimeCredits: 1000000,
    unlockedFacilityIds: ['garage-bench', 'diagnostic-bay', 'phone-repair'],
    activeFacilityId: 'phone-repair',
    upgradeLevels: { intake: 3, 'lot-bonus': 2 },
    rdLevels: { 'batch-yield': 4, 'rush-diagnostics': 2 },
    batchProgress: 17,
    patentNodes: ['offline-cap'],
    campaignPlaySeconds: 456,
    boostEndsAt: 5000,
    speedBoostEndsAt: 6000
  });
  const result = prestigeModule.calculateTapeOut(original, 7777);
  assert.equal(result.patents, 1);
  assert.equal(result.game.credits, 550);
  assert.equal(result.game.patentCredits, 5);
  assert.equal(result.game.prestigeCount, 1);
  assert.equal(result.game.runLifetimeCredits, 0);
  assert.deepEqual(result.game.unlockedFacilityIds, ['garage-bench']);
  assert.equal(result.game.activeFacilityId, 'garage-bench');
  assert.deepEqual(result.game.upgradeLevels, {});
  assert.deepEqual(result.game.rdLevels, {});
  assert.equal(result.game.batchProgress, 0);
  assert.deepEqual(result.game.patentNodes, ['offline-cap']);
  assert.equal(result.game.campaignPlaySeconds, 456);
  assert.equal(result.game.boostEndsAt, 5000);
  assert.equal(result.game.speedBoostEndsAt, 6000);
  assert.equal(result.game.careerLevel, original.careerLevel);
  assert.equal(result.game.gems, original.gems);
  assert.deepEqual(result.game.engineerIds, original.engineerIds);
  assert.deepEqual(result.game.equipmentIds, original.equipmentIds);
  assert.deepEqual(result.game.settings, original.settings);
  assert.deepEqual(original.unlockedFacilityIds, ['garage-bench', 'diagnostic-bay', 'phone-repair']);
  assert.deepEqual(original.upgradeLevels, { intake: 3, 'lot-bonus': 2 });
});

test('Faster Start applies its additional 2,000 Credits after Tape-Out', () => {
  const result = prestigeModule.calculateTapeOut(makeGame({
    prestigeCount: 0, runLifetimeCredits: 1000000, patentNodes: ['faster-start']
  }), 9000);
  assert.equal(result.patents, 1);
  assert.equal(result.game.credits, 2550);
});

test('large national lifetime earnings award multiple Patent Credits', () => {
  const result = prestigeModule.calculateTapeOut(makeGame({
    prestigeCount: 0, runLifetimeCredits: 10000000
  }), 9000);
  assert.equal(result.patents, 2);
  assert.equal(result.game.patentCredits, 6);
  assert.equal(result.game.credits, 600);
});

test('fresh installs start with the first-run tutorial available', () => {
  const fresh = migrationModule.migrateSave(null);
  assert.equal(fresh.saveVersion, 13);
  assert.equal(fresh.tutorialCompleted, false);
});
test('existing schema-v11 saves do not receive a forced first-run tutorial', () => {
  const existing = migrationModule.migrateSave({ saveVersion: 11, credits: 900 });
  assert.equal(existing.saveVersion, 13);
  assert.equal(existing.tutorialCompleted, true);
  assert.equal(existing.credits, 900);
});
test('tutorial completion preference survives schema-v12 save reloads', () => {
  const fresh = migrationModule.migrateSave(null);
  const completed = migrationModule.migrateSave({ ...fresh, tutorialCompleted: true });
  const available = migrationModule.migrateSave({ ...fresh, tutorialCompleted: false });
  assert.equal(completed.tutorialCompleted, true);
  assert.equal(available.tutorialCompleted, false);
});
test('legacy unversioned saves are treated as established progress', () => {
  const existing = migrationModule.migrateSave({ credits: 1200, totalDispatches: 20 });
  assert.equal(existing.tutorialCompleted, true);
  assert.equal(migrationModule.migrateSave({}).tutorialCompleted, true);
  assert.equal(existing.credits, 1200);
});
test('future save versions fail closed instead of being overwritten', () => {
  assert.throws(() => migrationModule.migrateSave({ saveVersion: 14 }), /newer game version/);
});
test('schema v10 migration clears all unverified local mock purchases and rewarded claims', () => {
  const migrated = migrationModule.migrateSave({
    saveVersion: 10, activeCountryId: 'philippines', credits: 900, gems: 11,
    ownedPerks: ['no-forced-ads', 'double-income', 'master-engineers'],
    dailyAdFreeClaims: 3, dailyRewardedAdsShown: 2, lastRewardedAdAt: 123456789,
    dailyGemClaims: 2, dailyEngineerPulls: 1, dailyEquipmentPulls: 1
  });
  assert.equal(migrated.saveVersion, 13);
  assert.equal(migrated.credits, 900);
  assert.equal(migrated.gems, 11);
  assert.deepEqual(migrated.ownedPerks, []);
  assert.equal(migrated.dailyAdFreeClaims, 0);
  assert.equal(migrated.dailyRewardedAdsShown, 0);
  assert.equal(migrated.lastRewardedAdAt, 0);
  assert.equal(migrated.dailyGemClaims, 0);
  assert.equal(migrated.dailyEngineerPulls, 0);
  assert.equal(migrated.dailyEquipmentPulls, 0);
});

test('schema v11 JSON import cannot reintroduce locally forged purchase perks', () => {
  const migrated = migrationModule.migrateImportedSave({
    saveVersion: 11, ownedPerks: ['no-forced-ads', 'double-income'],
    dailyAdFreeClaims: 5, dailyRewardedAdsShown: 3, lastRewardedAdAt: 123456
  });
  assert.deepEqual(migrated.ownedPerks, []);
  assert.equal(migrated.dailyAdFreeClaims, 0);
  assert.equal(migrated.dailyRewardedAdsShown, 0);
  assert.equal(migrated.lastRewardedAdAt, 0);
});

test('normal schema-v11 local save loading preserves previously verified purchase ownership', () => {
  const loaded = migrationModule.migrateSave({
    saveVersion: 11, ownedPerks: ['no-forced-ads', 'double-income']
  });
  assert.deepEqual(loaded.ownedPerks, ['no-forced-ads', 'double-income']);
});

test('external save merge preserves only local verified ownership and current-day monetization usage', () => {
  const imported = {
    ownedPerks: ['fake-perk'],
    dailyAdFreeClaims: 0,
    dailyRewardedAdsShown: 0,
    lastRewardedAdAt: 0,
    dailyPullResetDate: 'imported-future-date',
    credits: 9999
  };
  const local = {
    ownedPerks: ['no-forced-ads', 'unknown'],
    dailyAdFreeClaims: 4,
    dailyRewardedAdsShown: 2,
    lastRewardedAdAt: 456789,
    dailyPullResetDate: 'local-day'
  };
  const sameDay = monetizationModule.mergeTrustedMonetizationState(imported, local, 'local-day');
  assert.deepEqual(sameDay.ownedPerks, ['no-forced-ads']);
  assert.equal(sameDay.dailyAdFreeClaims, 4);
  assert.equal(sameDay.dailyRewardedAdsShown, 2);
  assert.equal(sameDay.lastRewardedAdAt, 456789);
  assert.equal(sameDay.dailyPullResetDate, 'local-day');
  assert.equal(sameDay.credits, 9999);

  const nextDay = monetizationModule.mergeTrustedMonetizationState(imported, local, 'next-day');
  assert.equal(nextDay.dailyAdFreeClaims, 0);
  assert.equal(nextDay.dailyRewardedAdsShown, 0);
  assert.equal(nextDay.lastRewardedAdAt, 456789);
  assert.equal(nextDay.dailyPullResetDate, 'next-day');
});

test('gameplay reset preserves only recognized verified lifetime purchase entitlements', () => {
  assert.deepEqual(
    monetizationModule.sanitizeVerifiedEntitlements([
      'no-forced-ads', 'double-income', 'no-forced-ads',
      'master-engineers', 'unknown', 'fake-premium'
    ]),
    ['no-forced-ads', 'double-income', 'master-engineers']
  );
  assert.deepEqual(monetizationModule.sanitizeVerifiedEntitlements([]), []);
});

test('No Ads remains a planned Play product and local save flags never grant ownership', () => {
  const offer = shopOffers.find(item => item.id === 'no-forced-ads');
  assert.ok(offer);
  assert.equal(offer.title, 'NO ADS · LIFETIME');
  assert.equal(offer.price, undefined);
  assert.equal(offer.productId, 'no_ads_lifetime');
  assert.match(offer.purchaseType, /ONE-TIME NON-CONSUMABLE/);
  assert.match(offer.detail, /server-side purchase verification/);
  assert.equal(monetizationModule.hasAdFreeEntitlement(['no-forced-ads']), true);
  assert.equal(monetizationModule.hasAdFreeEntitlement(['double-income']), false);
  assert.equal(monetizationModule.AD_FREE_DAILY_REWARD_LIMIT, 5);
  assert.match(offer.detail, /five shared instant claims per day/);
  assert.match(offer.detail, /doubled offline earnings/);
});
test('No Ads replacement rewards have a five-claim daily cap', () => {
  assert.equal(monetizationModule.canClaimAdFreeReward(0), true);
  assert.equal(monetizationModule.canClaimAdFreeReward(4), true);
  assert.equal(monetizationModule.canClaimAdFreeReward(5), false);
  assert.equal(monetizationModule.canClaimAdFreeReward(-1), false);
  assert.equal(monetizationModule.canClaimAdFreeReward(1.5), false);
  assert.equal(monetizationModule.adFreeRewardsRemaining(2), 3);
  assert.equal(monetizationModule.adFreeRewardsRemaining(5), 0);
});
test('free rewarded ads are capped at three completed views per local day', () => {
  assert.equal(monetizationModule.FREE_REWARDED_AD_DAILY_LIMIT, 3);
  assert.equal(monetizationModule.rewardedAdsRemaining(0), 3);
  assert.equal(monetizationModule.rewardedAdsRemaining(2), 1);
  assert.equal(monetizationModule.rewardedAdsRemaining(3), 0);
  assert.equal(monetizationModule.canStartRewardedAd(0, 0, 1000), true);
  assert.equal(monetizationModule.canStartRewardedAd(2, 0, 1000), true);
  assert.equal(monetizationModule.canStartRewardedAd(3, 0, 1000), false);
});

test('free rewarded ads require a full ten-minute cooldown', () => {
  const last = 1_000_000;
  assert.equal(monetizationModule.REWARDED_AD_COOLDOWN_MS, 600_000);
  assert.equal(monetizationModule.canStartRewardedAd(1, last, last + 599_999), false);
  assert.equal(monetizationModule.canStartRewardedAd(1, last, last + 600_000), true);
  assert.equal(monetizationModule.rewardedAdCooldownRemainingMs(last, last + 300_000), 300_000);
  assert.equal(monetizationModule.rewardedAdCooldownRemainingMs(last, last + 600_000), 0);
});

test('moving the device clock backwards cannot bypass the rewarded-ad cooldown', () => {
  const last = 2_000_000;
  assert.equal(monetizationModule.canStartRewardedAd(1, last, last - 1), false);
  assert.ok(monetizationModule.rewardedAdCooldownRemainingMs(last, last - 1) > 600_000);
});

test('invalid rewarded-ad counters and timestamps fail closed', () => {
  assert.equal(monetizationModule.canStartRewardedAd(-1, 0, 1000), false);
  assert.equal(monetizationModule.canStartRewardedAd(1.5, 0, 1000), false);
  assert.equal(monetizationModule.canStartRewardedAd(1, -1, 1000), false);
  assert.equal(monetizationModule.canStartRewardedAd(1, 1000, NaN), false);
});

test('rewarded-ad impression timestamps never move backwards', () => {
  assert.equal(monetizationModule.monotonicRewardedAdTimestamp(2_000_000, 1_999_000), 2_000_000);
  assert.equal(monetizationModule.monotonicRewardedAdTimestamp(2_000_000, 2_001_000), 2_001_000);
  assert.equal(monetizationModule.monotonicRewardedAdTimestamp(0, 2_001_000), 2_001_000);
  assert.equal(monetizationModule.monotonicRewardedAdTimestamp(2_000_000, NaN), null);
});

test('external save imports strip local purchase flags before entitlements can be recognized', () => {
  for (const perks of [['no-forced-ads'], ['double-income', 'master-engineers'], ['unknown']]) {
    const imported = migrationModule.migrateImportedSave({ saveVersion: 11, ownedPerks: perks });
    assert.deepEqual(imported.ownedPerks, []);
    assert.equal(monetizationModule.hasAdFreeEntitlement(imported.ownedPerks), false);
  }
});

let failures = 0;
try {
  loadModules();
  for (const item of tests) {
    try {
      item.run();
      process.stdout.write('PASS  ' + item.name + '\n');
    } catch (error) {
      failures += 1;
      process.stderr.write('FAIL  ' + item.name + '\n' + (error && error.stack ? error.stack : String(error)) + '\n');
    }
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
process.stdout.write('\n' + (tests.length - failures) + '/' + tests.length + ' systems checks passed.\n');
if (failures) process.exitCode = 1;
