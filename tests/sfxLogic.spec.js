import { test, expect } from '@playwright/test';
import {
  getTileMaterial,
  getHitSoundName,
  getBreakSoundName,
  getStepSoundName,
  pickPitch,
  createThrottle,
  getStepInterval,
  stepAccumulator,
  getLandVolume,
  getPickupPitchStep,
  getDistanceVolume,
} from '../src/logic/sfxLogic.js';
import { TILES } from '../src/data/tiles.js';

test('sfxLogic: getTileMaterial dan nama suara sesuai material', () => {
  expect(getTileMaterial(TILES.dirt.id)).toBe('dirt');
  expect(getTileMaterial(TILES.grass.id)).toBe('dirt');
  expect(getTileMaterial(TILES.farmland.id)).toBe('dirt');
  expect(getTileMaterial(TILES.stone.id)).toBe('stone');
  expect(getTileMaterial(TILES.copper_ore.id)).toBe('ore');
  expect(getTileMaterial(TILES.wood_block.id)).toBe('wood');
  expect(getTileMaterial(TILES.trunk.id)).toBe('wood');
  expect(getTileMaterial(TILES.leaves.id)).toBeNull();
  expect(getTileMaterial(-1)).toBeNull();

  expect(getHitSoundName('dirt')).toBe('hit_dirt');
  expect(getHitSoundName('stone')).toBe('hit_stone');
  expect(getHitSoundName('ore')).toBe('hit_ore');
  expect(getHitSoundName('wood')).toBe('hit_wood');
  expect(getHitSoundName(null)).toBeNull();

  expect(getBreakSoundName('dirt')).toBe('break_dirt');
  expect(getBreakSoundName('stone')).toBe('break_stone');
  expect(getBreakSoundName('ore')).toBe('break_ore');
  expect(getBreakSoundName('wood')).toBe('break_wood');
  expect(getBreakSoundName(null)).toBeNull();

  expect(getStepSoundName('dirt')).toBe('step_dirt');
  expect(getStepSoundName('stone')).toBe('step_stone');
  expect(getStepSoundName('ore')).toBe('step_stone');
  expect(getStepSoundName('wood')).toBe('step_wood');
  expect(getStepSoundName(null)).toBe('step_dirt');
});

test('sfxLogic: pickPitch deterministik dengan rng tetap', () => {
  expect(pickPitch(() => 0, 1, 0.1)).toBeCloseTo(0.9);
  expect(pickPitch(() => 0.5, 1, 0.1)).toBeCloseTo(1.0);
  expect(pickPitch(() => 1, 1, 0.1)).toBeCloseTo(1.1);
});

test('sfxLogic: createThrottle menghormati interval per nama', () => {
  const th = createThrottle({ hit_stone: 60, step_dirt: 90 });
  expect(th.allow('hit_stone', 100)).toBe(true);
  expect(th.allow('hit_stone', 120)).toBe(false);
  expect(th.allow('step_dirt', 120)).toBe(true);
  expect(th.allow('hit_stone', 160)).toBe(true);
  expect(th.allow('step_dirt', 180)).toBe(false);
  expect(th.allow('step_dirt', 210)).toBe(true);
  expect(th.allow('place', 0)).toBe(true);
  expect(th.allow('place', 1)).toBe(true);
});

test('sfxLogic: getStepInterval dan stepAccumulator', () => {
  const standInt = getStepInterval({ stance: 'stand', baseDistancePx: 28, crawlFactor: 0.45 });
  const crouchInt = getStepInterval({ stance: 'crouch', baseDistancePx: 28, crawlFactor: 0.45 });
  expect(crouchInt).toBeGreaterThan(standInt);

  expect(stepAccumulator(0, 10, 28)).toEqual({ acc: 10, stepped: false });
  expect(stepAccumulator(20, 10, 28)).toEqual({ acc: 2, stepped: true });
  expect(stepAccumulator(0, 60, 28)).toEqual({ acc: 4, stepped: true });
});

test('sfxLogic: getLandVolume dan getPickupPitchStep', () => {
  expect(getLandVolume(200, 260, 650)).toBe(0);
  expect(getLandVolume(260, 260, 650)).toBe(0);
  const mid = getLandVolume(455, 260, 650);
  expect(mid).toBeGreaterThan(0);
  expect(mid).toBeLessThan(1);
  expect(getLandVolume(650, 260, 650)).toBe(1);
  expect(getLandVolume(900, 260, 650)).toBe(1);

  expect(getPickupPitchStep(100, 0, 6, 350)).toBe(1);
  expect(getPickupPitchStep(100, 6, 6, 350)).toBe(6);
  expect(getPickupPitchStep(500, 4, 6, 350)).toBe(0);
});

test('sfxLogic E3: getDistanceVolume 1 di 0, turun monoton, 0 di luar range atau invalid', () => {
  expect(getDistanceVolume(0, 400)).toBe(1);
  expect(getDistanceVolume(400, 400)).toBe(0);
  expect(getDistanceVolume(500, 400)).toBe(0);
  const v1 = getDistanceVolume(100, 400);
  const v2 = getDistanceVolume(200, 400);
  const v3 = getDistanceVolume(300, 400);
  expect(v1).toBeGreaterThan(v2);
  expect(v2).toBeGreaterThan(v3);
  expect(v3).toBeGreaterThan(0);

  expect(getDistanceVolume(-10, 400)).toBe(0);
  expect(getDistanceVolume(100, 0)).toBe(0);
  expect(getDistanceVolume(NaN, 400)).toBe(0);
  expect(getDistanceVolume(undefined, 400)).toBe(0);
});
