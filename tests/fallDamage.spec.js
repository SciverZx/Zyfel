import { test, expect } from '@playwright/test';
import {
  createFallState,
  resetFallState,
  calculateFallDamage,
  stepFallTracker,
} from '../src/logic/fallDamage.js';
import { formatKilledBy } from '../src/logic/death.js';
import {
  TILE_SIZE,
  GRAVITY_Y,
  PLAYER_JUMP,
  FALL_SAFE_TILES,
  FALL_DAMAGE_PER_TILE,
} from '../src/config.js';

const CFG = {
  tileSize: TILE_SIZE,
  safeTiles: FALL_SAFE_TILES,
  damagePerTile: FALL_DAMAGE_PER_TILE,
};

test('fallDamage: jatuh sampai batas aman (6 tile) tidak kena damage', () => {
  expect(calculateFallDamage(0, CFG)).toBe(0);
  expect(calculateFallDamage(3 * TILE_SIZE, CFG)).toBe(0);
  expect(calculateFallDamage(6 * TILE_SIZE, CFG)).toBe(0);
  expect(calculateFallDamage(6 * TILE_SIZE + 0.00001, CFG)).toBe(0);
});

test('fallDamage: jatuh melebihi 6 tile memberi 8 HP per tile berikutnya', () => {
  expect(calculateFallDamage(6.2 * TILE_SIZE, CFG)).toBe(FALL_DAMAGE_PER_TILE);
  expect(calculateFallDamage(7 * TILE_SIZE, CFG)).toBe(FALL_DAMAGE_PER_TILE);
  expect(calculateFallDamage(8 * TILE_SIZE, CFG)).toBe(FALL_DAMAGE_PER_TILE * 2);
  expect(calculateFallDamage(10 * TILE_SIZE, CFG)).toBe(FALL_DAMAGE_PER_TILE * 4);
});

test('fallDamage: lompat biasa dari tanah rata tidak pernah kena damage', () => {
  const peakHeightPx = (PLAYER_JUMP * PLAYER_JUMP) / (2 * GRAVITY_Y);
  const peakTiles = peakHeightPx / TILE_SIZE;
  expect(peakTiles).toBeLessThan(FALL_SAFE_TILES);

  const state = createFallState();
  // Mulai di udara naik ke puncak lompatan lalu kembali mendarat
  stepFallTracker(state, { feetY: 1000, onGround: false, ...CFG });
  stepFallTracker(state, { feetY: 1000 - peakHeightPx, onGround: false, ...CFG });
  const land = stepFallTracker(state, { feetY: 1000, onGround: true, ...CFG });
  expect(land.landed).toBe(true);
  expect(land.damage).toBe(0);
});

test('fallDamage: jatuh jauh dihitung dari titik tertinggi sampai mendarat', () => {
  const state = createFallState();
  stepFallTracker(state, { feetY: 320, onGround: false, ...CFG });
  // Naik sedikit dulu (titik tertinggi menjadi y=256)
  stepFallTracker(state, { feetY: 256, onGround: false, ...CFG });
  // Jatuh sejauh 9 tile (288 px) -> lebih 3 tile -> 24 HP
  const land = stepFallTracker(state, { feetY: 256 + 9 * TILE_SIZE, onGround: true, ...CFG });
  expect(land.damage).toBe(24);
  expect(state.active).toBe(false);
  expect(state.peakY).toBeNull();
});

test('fallDamage: masuk ke dalam daun pohon mereset hitungan jatuh', () => {
  const state = createFallState();
  stepFallTracker(state, { feetY: 100, onGround: false, ...CFG });
  const mid = stepFallTracker(state, { feetY: 100 + 10 * TILE_SIZE, onGround: false, inLeaves: true, ...CFG });
  expect(mid.damage).toBe(0);
  expect(state.active).toBe(false);

  // Mendarat tepat setelah melewati daun tidak terkena damage lama
  const land = stepFallTracker(state, { feetY: 100 + 11 * TILE_SIZE, onGround: true, ...CFG });
  expect(land.damage).toBe(0);
});

test('fallDamage: resetFallState menghapus state lama saat respawn dan formatKilledBy fall benar', () => {
  const state = createFallState();
  stepFallTracker(state, { feetY: 0, onGround: false, ...CFG });
  resetFallState(state);
  expect(state.active).toBe(false);
  expect(state.peakY).toBeNull();

  expect(formatKilledBy('fall')).toBe('Mati karena jatuh');
});
