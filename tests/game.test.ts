import test from 'node:test';
import assert from 'node:assert/strict';
import '../game.js';

interface CarSpec {
  id: string;
  cost: number;
}

interface SaveData {
  highScore: number;
  coins: number;
  unlockedCars: string[];
  selectedCar: string;
  selectedEnv: string;
  muted: boolean;
}

interface LogicApi {
  CAR_CATALOG: CarSpec[];
  ENVIRONMENTS: Record<string, { id: string; name: string }>;
  LANE_COUNT: number;
  createDefaultSave: () => SaveData;
  sanitizeSave: (raw: unknown) => SaveData;
  purchaseOrSelectCar: (
    save: SaveData,
    carId: string
  ) => { ok: boolean; action?: string; reason?: string; save: SaveData };
  computeDifficulty: (
    score: number,
    elapsedSec: number
  ) => {
    tier: number;
    baseRoadSpeed: number;
    spawnInterval: number;
    laneChangeChance: number;
    hazardChance: number;
  };
  getEnvironmentForScore: (startEnvId: string, score: number) => { id: string; name: string };
  pickSafeTrafficLane: (
    existing: Array<{ lane: number; targetLane?: number; y: number }>,
    laneCount: number,
    spawnY: number,
    minGap: number,
    rng?: () => number
  ) => number;
  checkRectCollision: (
    a: { x: number; y: number; w: number; h: number },
    b: { x: number; y: number; w: number; h: number },
    padRatio?: number
  ) => boolean;
  updateNitro: (
    current: number,
    wasBoosting: boolean,
    wantsBoost: boolean,
    dt: number,
    efficiency: number
  ) => { nitro: number; active: boolean };
  calculateScoreGain: (distanceDelta: number, isNitro: boolean, isDoubleScore: boolean) => number;
}

const logic = (globalThis as unknown as { CrazyCarLogic: LogicApi }).CrazyCarLogic;

test('difficulty scales speed and spawn cadence cleanly over score and time', () => {
  const opening = logic.computeDifficulty(0, 2);
  const mid = logic.computeDifficulty(2000, 50);
  const intense = logic.computeDifficulty(7000, 200);

  assert.equal(opening.tier, 1);
  assert.equal(opening.laneChangeChance, 0);
  assert.equal(opening.hazardChance, 0);
  assert.ok(mid.baseRoadSpeed > opening.baseRoadSpeed);
  assert.ok(mid.spawnInterval < opening.spawnInterval);
  assert.ok(intense.baseRoadSpeed > mid.baseRoadSpeed);
  assert.ok(intense.spawnInterval >= 0.46);
  assert.equal(intense.tier, 10);
});

test('pickSafeTrafficLane never walls off all four lanes simultaneously', () => {
  const threeOccupied = [
    { lane: 0, y: -120 },
    { lane: 1, y: -110 },
    { lane: 2, y: -105 },
  ];
  assert.equal(logic.pickSafeTrafficLane(threeOccupied, 4, -120, 180, () => 0), -1);

  const twoOccupied = [
    { lane: 0, y: -120 },
    { lane: 2, y: -115 },
  ];
  const picked = logic.pickSafeTrafficLane(twoOccupied, 4, -120, 180, () => 0);
  assert.equal(picked, 1);
});

test('collision detection respects fair arcade hitbox padding', () => {
  const carA = { x: 100, y: 100, w: 50, h: 100 };
  const directHit = { x: 120, y: 140, w: 50, h: 100 };
  const barelyGrazing = { x: 146, y: 100, w: 50, h: 100 };
  const clear = { x: 220, y: 100, w: 50, h: 100 };

  assert.equal(logic.checkRectCollision(carA, directHit, 0.14), true);
  assert.equal(logic.checkRectCollision(carA, barelyGrazing, 0.14), false);
  assert.equal(logic.checkRectCollision(carA, clear, 0.14), false);
});

test('nitro drains while boosting, recharges on release, and avoids sputtering below threshold', () => {
  const lowAttempt = logic.updateNitro(8, false, true, 0.1, 1.0);
  assert.equal(lowAttempt.active, false);
  assert.ok(lowAttempt.nitro > 8);

  const boosting = logic.updateNitro(50, false, true, 0.5, 1.0);
  assert.equal(boosting.active, true);
  assert.ok(boosting.nitro < 50);

  const recharging = logic.updateNitro(50, false, false, 1.0, 1.0);
  assert.equal(recharging.active, false);
  assert.ok(recharging.nitro > 50);
});

test('scoring multipliers stack cleanly for nitro and 2x power-up', () => {
  const base = logic.calculateScoreGain(100, false, false);
  const nitroOnly = logic.calculateScoreGain(100, true, false);
  const both = logic.calculateScoreGain(100, true, true);

  assert.equal(base, 12);
  assert.equal(nitroOnly, 24);
  assert.equal(both, 48);
});

test('garage unlock validates coins, deducts balance, and selects unlocked cars', () => {
  const save = logic.createDefaultSave();
  const denied = logic.purchaseOrSelectCar(save, 'cobalt');
  assert.equal(denied.ok, false);
  assert.equal(denied.reason, 'insufficient_coins');

  const funded = { ...save, coins: 80 };
  const bought = logic.purchaseOrSelectCar(funded, 'cobalt');
  assert.equal(bought.ok, true);
  assert.equal(bought.action, 'unlocked');
  assert.equal(bought.save.coins, 30);
  assert.equal(bought.save.selectedCar, 'cobalt');
  assert.ok(bought.save.unlockedCars.includes('cobalt'));

  const reselect = logic.purchaseOrSelectCar(bought.save, 'redline');
  assert.equal(reselect.ok, true);
  assert.equal(reselect.action, 'selected');
  assert.equal(reselect.save.coins, 30);
});

test('environments cycle automatically every 1500 score points and save sanitizes malformed data', () => {
  assert.equal(logic.getEnvironmentForScore('coast', 0).id, 'coast');
  assert.equal(logic.getEnvironmentForScore('coast', 1500).id, 'metro');
  assert.equal(logic.getEnvironmentForScore('coast', 3200).id, 'canyon');
  assert.equal(logic.getEnvironmentForScore('coast', 4600).id, 'desert');
  assert.equal(logic.getEnvironmentForScore('coast', 6100).id, 'coast');

  const cleaned = logic.sanitizeSave({
    highScore: -50,
    coins: 'invalid',
    unlockedCars: ['fake_car'],
    selectedCar: 'obsidian',
    selectedEnv: 'moon',
  });
  assert.equal(cleaned.highScore, 0);
  assert.equal(cleaned.coins, 0);
  assert.deepEqual(cleaned.unlockedCars, ['redline']);
  assert.equal(cleaned.selectedCar, 'redline');
  assert.equal(cleaned.selectedEnv, 'coast');
});
