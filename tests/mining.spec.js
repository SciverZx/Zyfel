import { test, expect } from '@playwright/test';
import {
  getTileAtPoint,
  isInReach,
  getEffectiveTool,
  canMine,
  getMineTime,
  createMiningState,
  resetMiningState,
  advanceMining,
  isUnbreakableRow,
} from '../src/logic/mining.js';
import { TILES } from '../src/data/tiles.js';
import { TOOLS, getToolByItemId } from '../src/data/tools.js';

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

  // Batang pohon minable (termasuk oleh tangan / alat lain via fallback hand), daun tetap tidak
  expect(canMine(TILES.trunk.id, TOOLS.hand)).toBe(true);
  expect(canMine(TILES.trunk.id, TOOLS.axe)).toBe(true);
  expect(canMine(TILES.trunk.id, TOOLS.pickaxe_copper)).toBe(true);
  expect(canMine(TILES.leaves.id, TOOLS.pickaxe_copper)).toBe(false);
  expect(canMine(TILES.leaves.id, TOOLS.axe)).toBe(false);
});

test('mining: aturan kind dan getEffectiveTool bekerja benar', () => {
  expect(getToolByItemId('axe')).toBe(TOOLS.axe);
  expect(getToolByItemId('hoe')).toBe(TOOLS.hoe);
  expect(getToolByItemId('sword_wood')).toBeNull();

  // Kapak cocok dengan trunk, jatuh ke hand di stone dan dirt
  expect(getEffectiveTool(TOOLS.axe, TILES.trunk)).toBe(TOOLS.axe);
  expect(getEffectiveTool(TOOLS.axe, TILES.stone)).toBe(TOOLS.hand);
  expect(getEffectiveTool(TOOLS.axe, TILES.dirt)).toBe(TOOLS.axe);
  expect(getEffectiveTool(TOOLS.pickaxe_copper, TILES.trunk)).toBe(TOOLS.hand);

  // Kapak lebih cepat daripada tangan pada trunk sesuai rasio power (2.0 vs 0.5 -> 0.5s vs 2.0s)
  const axeTrunkTime = getMineTime(TILES.trunk.id, TOOLS.axe);
  const handTrunkTime = getMineTime(TILES.trunk.id, TOOLS.hand);
  expect(axeTrunkTime).toBeCloseTo(0.5);
  expect(handTrunkTime).toBeCloseTo(2.0);
  expect(handTrunkTime / axeTrunkTime).toBeCloseTo(TOOLS.axe.power / TOOLS.hand.power);

  // Pickaxe di trunk sama dengan tangan
  expect(getMineTime(TILES.trunk.id, TOOLS.pickaxe_copper)).toBeCloseTo(handTrunkTime);

  // Kapak tidak bisa menggali stone / copper_ore
  expect(canMine(TILES.stone.id, TOOLS.axe)).toBe(false);
  expect(canMine(TILES.copper_ore.id, TOOLS.axe)).toBe(false);

  // Kapak di dirt (kind: 'any') memakai power kapak apa adanya (0.6 / 2.0 = 0.3s)
  expect(getMineTime(TILES.dirt.id, TOOLS.axe)).toBeCloseTo(TILES.dirt.hardness / TOOLS.axe.power);
});

test('mining: perilaku hoe setara tangan kosong saat menggali', () => {
  expect(getToolByItemId('hoe')).toBe(TOOLS.hoe);
  expect(canMine(TILES.stone.id, TOOLS.hoe)).toBe(false);
  expect(canMine(TILES.copper_ore.id, TOOLS.hoe)).toBe(false);
  expect(getMineTime(TILES.trunk.id, TOOLS.hoe)).toBeCloseTo(getMineTime(TILES.trunk.id, TOOLS.hand));
  expect(getMineTime(TILES.farmland.id, TOOLS.hoe)).toBeCloseTo(getMineTime(TILES.farmland.id, TOOLS.hand));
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

test('mining: getTileAtPoint akurat pada batas tile', () => {
  expect(getTileAtPoint(0, 0, 32)).toEqual({ col: 0, row: 0 });
  expect(getTileAtPoint(31.999, 31.999, 32)).toEqual({ col: 0, row: 0 });
  expect(getTileAtPoint(32, 32, 32)).toEqual({ col: 1, row: 1 });
  expect(getTileAtPoint(64, 95.5, 32)).toEqual({ col: 2, row: 2 });
  expect(getTileAtPoint(-0.1, 0, 32)).toEqual({ col: -1, row: 0 });
});

test('mining: isInReach akurat di dalam, tepat di batas, dan di luar jangkauan', () => {
  // Pusat player di pusat tile (5, 5) = (176, 176) dengan tileSize = 32
  const px = 5.5 * 32;
  const py = 5.5 * 32;

  // Jarak 3 tile tepat (horizontal) -> masih dalam jangkauan
  expect(isInReach(px, py, 8, 5, 3, 32)).toBe(true);
  expect(isInReach(px, py, 2, 5, 3, 32)).toBe(true);
  // Jarak 4 tile -> di luar jangkauan
  expect(isInReach(px, py, 9, 5, 3, 32)).toBe(false);
  // Diagonal (2, 2) = sqrt(8) ~= 2.83 tile -> di dalam
  expect(isInReach(px, py, 7, 7, 3, 32)).toBe(true);
  // Diagonal (3, 1) = sqrt(10) ~= 3.16 tile -> di luar
  expect(isInReach(px, py, 8, 6, 3, 32)).toBe(false);
});
