import { test, expect } from '@playwright/test';
import {
  canMine,
  getMineTime,
  createMiningState,
  resetMiningState,
  advanceMining,
  findMineTarget,
  isUnbreakableRow,
} from '../src/logic/mining.js';
import { TILES } from '../src/data/tiles.js';
import { TOOLS } from '../src/data/tools.js';

test('mining: waktu gali sesuai rumus hardness / power', () => {
  expect(getMineTime(TILES.dirt.id, TOOLS.pickaxe_wood)).toBeCloseTo(0.6);
  expect(getMineTime(TILES.dirt.id, TOOLS.pickaxe_copper)).toBeCloseTo(0.3);
  expect(getMineTime(TILES.stone.id, TOOLS.pickaxe_wood)).toBeCloseTo(1.6);
  expect(getMineTime(TILES.stone.id, TOOLS.pickaxe_copper)).toBeCloseTo(0.8);
  expect(getMineTime(TILES.copper_ore.id, TOOLS.pickaxe_wood)).toBeCloseTo(2.2);
  expect(getMineTime(TILES.copper_ore.id, TOOLS.pickaxe_copper)).toBeCloseTo(1.1);
  expect(getMineTime(TILES.wood_block.id, TOOLS.hand)).toBeCloseTo(1.6);
});

test('mining: canMine menghormati tier alat dan status minable', () => {
  // Tangan kosong bisa menggali tanah, tidak bisa batu atau bijih tembaga
  expect(canMine(TILES.dirt.id, TOOLS.hand)).toBe(true);
  expect(canMine(TILES.grass.id, TOOLS.hand)).toBe(true);
  expect(canMine(TILES.farmland.id, TOOLS.hand)).toBe(true);
  expect(canMine(TILES.wood_block.id, TOOLS.hand)).toBe(true);
  expect(canMine(TILES.stone.id, TOOLS.hand)).toBe(false);
  expect(canMine(TILES.copper_ore.id, TOOLS.hand)).toBe(false);

  // Pickaxe kayu bisa menggali batu dan bijih tembaga
  expect(canMine(TILES.stone.id, TOOLS.pickaxe_wood)).toBe(true);
  expect(canMine(TILES.copper_ore.id, TOOLS.pickaxe_wood)).toBe(true);

  // Batang dan daun pohon belum minable (task D5)
  expect(canMine(TILES.trunk.id, TOOLS.pickaxe_copper)).toBe(false);
  expect(canMine(TILES.leaves.id, TOOLS.pickaxe_copper)).toBe(false);
});

test('mining: progres bertambah, hancur saat penuh, dan reset saat ganti target atau dilepas', () => {
  const state = createMiningState();

  const step1 = advanceMining(state, 5, 5, TILES.dirt.id, TOOLS.pickaxe_wood, 0.3, 128);
  expect(step1.broken).toBe(false);
  expect(step1.mineable).toBe(true);
  expect(step1.ratio).toBeCloseTo(0.5);

  // Ganti target -> progres direset dari awal
  const stepSwitch = advanceMining(state, 6, 5, TILES.dirt.id, TOOLS.pickaxe_wood, 0.2, 128);
  expect(stepSwitch.broken).toBe(false);
  expect(stepSwitch.progress).toBeCloseTo(0.2);

  // Reset manual (tombol dilepas)
  resetMiningState(state);
  expect(state.progress).toBe(0);
  expect(state.targetX).toBe(-1);

  // Gali sampai hancur
  const half = advanceMining(state, 6, 5, TILES.dirt.id, TOOLS.pickaxe_wood, 0.4, 128);
  expect(half.broken).toBe(false);
  const done = advanceMining(state, 6, 5, TILES.dirt.id, TOOLS.pickaxe_wood, 0.25, 128);
  expect(done.broken).toBe(true);
  expect(done.ratio).toBe(1);
  expect(state.progress).toBe(0);
});

test('mining: 2 baris paling bawah dunia tidak minable', () => {
  const h = 128;
  expect(isUnbreakableRow(h - 3, h)).toBe(false);
  expect(isUnbreakableRow(h - 2, h)).toBe(true);
  expect(isUnbreakableRow(h - 1, h)).toBe(true);

  expect(canMine(TILES.stone.id, TOOLS.pickaxe_copper, h - 3, h)).toBe(true);
  expect(canMine(TILES.stone.id, TOOLS.pickaxe_copper, h - 2, h)).toBe(false);
  expect(canMine(TILES.stone.id, TOOLS.pickaxe_copper, h - 1, h)).toBe(false);

  const state = createMiningState();
  const res = advanceMining(state, 10, h - 1, TILES.stone.id, TOOLS.pickaxe_copper, 5, h);
  expect(res.broken).toBe(false);
  expect(res.mineable).toBe(false);
});

test('mining: findMineTarget memilih terdekat, prioritas kaki jika seri, dan mendeteksi halangan non-minable', () => {
  const grid = Array.from({ length: 6 }, () => new Array(10).fill(-1));
  // Player di x=2, headY=2, footY=3
  // Udara di x=3, lalu batu di x=4 pada kedua baris (seri -> pilih baris kaki y=3)
  grid[2][4] = TILES.stone.id;
  grid[3][4] = TILES.dirt.id;
  const hitTie = findMineTarget(grid, 2, 2, 3, 1, 0, 3);
  expect(hitTie).toEqual({ x: 4, y: 3, tileId: TILES.dirt.id, dist: 2 });

  // Jika batang pohon menghalangi di x=3 baris kaki, tetap berhenti di x=3 (bukan menembus ke x=4)
  grid[3][3] = TILES.trunk.id;
  const hitBlocked = findMineTarget(grid, 2, 2, 3, 1, 0, 3);
  expect(hitBlocked).toEqual({ x: 3, y: 3, tileId: TILES.trunk.id, dist: 1 });
  expect(canMine(hitBlocked.tileId, TOOLS.pickaxe_copper)).toBe(false);

  // Bidik atas/bawah
  grid[1][2] = TILES.copper_ore.id;
  grid[4][2] = TILES.grass.id;
  expect(findMineTarget(grid, 2, 2, 3, 0, -1, 3)).toEqual({
    x: 2, y: 1, tileId: TILES.copper_ore.id, dist: 1,
  });
  expect(findMineTarget(grid, 2, 2, 3, 0, 1, 3)).toEqual({
    x: 2, y: 4, tileId: TILES.grass.id, dist: 1,
  });
});
