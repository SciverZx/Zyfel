import { test, expect } from '@playwright/test';
import {
  getDropForTile,
  getBonusDrops,
  getEnemyDrops,
  validateDropTable,
  isInRange,
  getMagnetVelocity,
  shouldDespawn,
} from '../src/logic/drops.js';
import { TILES } from '../src/data/tiles.js';
import { CROPS } from '../src/data/crops.js';
import { ITEMS } from '../src/data/items.js';
import { ENEMIES } from '../src/data/enemies.js';
import { createRng } from '../src/logic/worldgen.js';

test('drops: getDropForTile benar untuk semua jenis tile', () => {
  expect(getDropForTile(TILES.dirt.id)).toEqual({ itemId: 'dirt', count: 1 });
  expect(getDropForTile(TILES.grass.id)).toEqual({ itemId: 'dirt', count: 1 });
  expect(getDropForTile(TILES.farmland.id)).toEqual({ itemId: 'dirt', count: 1 });
  expect(getDropForTile(TILES.stone.id)).toEqual({ itemId: 'stone', count: 1 });
  expect(getDropForTile(TILES.copper_ore.id)).toEqual({ itemId: 'copper_ore', count: 1 });
  expect(getDropForTile(TILES.wood_block.id)).toEqual({ itemId: 'wood_block', count: 1 });

  expect(getDropForTile(-1)).toBeNull();
  expect(getDropForTile(TILES.trunk.id)).toEqual({ itemId: 'wood', count: 1 });
  expect(getDropForTile(TILES.leaves.id)).toBeNull();
  expect(getDropForTile(999)).toBeNull();
});

test('drops: isInRange benar di dalam, tepat di batas, dan di luar radius', () => {
  const player = { x: 100, y: 100 };
  expect(isInRange({ x: 110, y: 100 }, player, 32)).toBe(true);
  expect(isInRange({ x: 132, y: 100 }, player, 32)).toBe(true);
  expect(isInRange({ x: 133, y: 100 }, player, 32)).toBe(false);
});

test('drops: getMagnetVelocity mengarah ke player dengan besar sesuai speed', () => {
  const v = getMagnetVelocity({ x: 0, y: 0 }, { x: 30, y: 40 }, 220);
  expect(v.vx).toBeCloseTo(132);
  expect(v.vy).toBeCloseTo(176);
  expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(220);

  expect(getMagnetVelocity({ x: 50, y: 50 }, { x: 50, y: 50 }, 220)).toEqual({ vx: 0, vy: 0 });
});

test('drops: shouldDespawn benar pada batas lifetime', () => {
  expect(shouldDespawn(0, 300)).toBe(false);
  expect(shouldDespawn(299.9, 300)).toBe(false);
  expect(shouldDespawn(300, 300)).toBe(true);
  expect(shouldDespawn(305, 300)).toBe(true);
});

test('items: setiap item punya iconFrame unik dalam rentang 0-18 dan maxStack > 0', () => {
  const list = Object.values(ITEMS);
  expect(list.length).toBe(19);
  const seenFrames = new Set();
  for (const item of list) {
    expect(item.iconFrame).toBeGreaterThanOrEqual(0);
    expect(item.iconFrame).toBeLessThanOrEqual(18);
    expect(seenFrames.has(item.iconFrame)).toBe(false);
    seenFrames.add(item.iconFrame);
    expect(item.maxStack).toBeGreaterThan(0);
    expect(typeof item.name).toBe('string');
    expect(item.name.length).toBeGreaterThan(0);
  }
});

test('drops: getBonusDrops dengan rng tetap dan tile tanpa bonusDrops', () => {
  expect(getBonusDrops(TILES.grass, () => 0.05)).toEqual([{ itemId: 'carrot_seed', count: 1 }]);
  expect(getBonusDrops(TILES.grass, () => 0.12)).toEqual([]);
  expect(getBonusDrops(TILES.grass, () => 0.99)).toEqual([]);
  expect(getBonusDrops(TILES.dirt, () => 0)).toEqual([]);
  expect(getBonusDrops(TILES.stone, () => 0)).toEqual([]);
  expect(getBonusDrops(null, () => 0)).toEqual([]);
  expect(getDropForTile(TILES.grass.id)).toEqual({ itemId: 'dirt', count: 1 });
});

test('drops B10: bibit wortel di grass tidak ganda, bibit labu langka hanya di area batu/gua', () => {
  const grassCarrotEntries = (TILES.grass.bonusDrops ?? []).filter((e) => e.itemId === 'carrot_seed');
  expect(grassCarrotEntries.length).toBe(1);
  expect(grassCarrotEntries[0].chance).toBe(CROPS.carrot.wildDrop.chance);

  const stonePumpkinEntries = (TILES.stone.bonusDrops ?? []).filter((e) => e.itemId === 'pumpkin_seed');
  expect(stonePumpkinEntries.length).toBe(1);
  expect(stonePumpkinEntries[0].chance).toBe(CROPS.pumpkin.wildDrop.chance);
  expect(stonePumpkinEntries[0].chance).toBeLessThan(grassCarrotEntries[0].chance);
  expect(stonePumpkinEntries[0].minDepth).toBe(CROPS.pumpkin.wildDrop.minDepth);

  expect(getBonusDrops(TILES.stone, () => 0, { depthFromSurface: 3 })).toEqual([]);
  expect(getBonusDrops(TILES.stone, () => 0.01, { depthFromSurface: CROPS.pumpkin.wildDrop.minDepth })).toEqual([
    { itemId: 'pumpkin_seed', count: 1 },
  ]);
  expect(getBonusDrops(TILES.stone, () => CROPS.pumpkin.wildDrop.chance, { depthFromSurface: CROPS.pumpkin.wildDrop.minDepth })).toEqual([]);
  expect(getBonusDrops(TILES.grass, () => 0, { depthFromSurface: 0 })).toEqual([
    { itemId: 'carrot_seed', count: 1 },
  ]);
});

test('drops: getEnemyDrops deterministik, validasi entri rusak, dan distribusi', () => {
  const table = [
    { itemId: 'gel', chance: 1.0, min: 1, max: 3 },
    { itemId: 'bat_wing', chance: 0.7, min: 1, max: 1 },
  ];

  expect(getEnemyDrops(table, () => 0)).toEqual([
    { itemId: 'gel', count: 1 },
    { itemId: 'bat_wing', count: 1 },
  ]);

  expect(getEnemyDrops(table, () => 0.999)).toEqual([
    { itemId: 'gel', count: 3 },
  ]);

  const invalid = [
    { itemId: 123, chance: 1, min: 1, max: 1 },
    { itemId: 'gel', chance: -0.1, min: 1, max: 1 },
    { itemId: 'gel', chance: 1.5, min: 1, max: 1 },
    { itemId: 'gel', chance: 1, min: 0, max: 1 },
    { itemId: 'gel', chance: 1, min: 3, max: 2 },
    null,
  ];
  expect(getEnemyDrops(invalid, () => 0)).toEqual([]);
  expect(getEnemyDrops([], () => 0)).toEqual([]);
  expect(getEnemyDrops(undefined, () => 0)).toEqual([]);

  const rng = createRng(12345);
  const samples = 1000;
  let wingDrops = 0;
  for (let i = 0; i < samples; i += 1) {
    const res = getEnemyDrops(table, rng);
    const gel = res.find((d) => d.itemId === 'gel');
    expect(gel).toBeTruthy();
    expect(gel.count).toBeGreaterThanOrEqual(1);
    expect(gel.count).toBeLessThanOrEqual(3);
    if (res.some((d) => d.itemId === 'bat_wing')) {
      wingDrops += 1;
    }
  }
  const wingRatio = wingDrops / samples;
  expect(Math.abs(wingRatio - 0.7)).toBeLessThanOrEqual(0.05);
});

test('drops: validateDropTable dan data musuh asli', () => {
  expect(validateDropTable(ENEMIES.slime.drops, ITEMS)).toEqual([]);
  expect(validateDropTable(ENEMIES.cave_bat.drops, ITEMS)).toEqual([]);
  expect(validateDropTable(ENEMIES.dummy.drops, ITEMS)).toEqual([]);

  const bad = [
    { itemId: 'item_tidak_ada', chance: 0.5, min: 1, max: 1 },
    { itemId: 'gel', chance: 2, min: 0, max: -1 },
  ];
  const errs = validateDropTable(bad, ITEMS);
  expect(errs.length).toBeGreaterThanOrEqual(4);

  expect(ENEMIES.slime.drops[0].itemId).toBe('gel');
  expect(ENEMIES.cave_bat.drops[0].itemId).toBe('bat_wing');
  expect(ENEMIES.dummy.drops).toBeUndefined();
  expect(ENEMIES.dummy.spawn).toBeUndefined();

  for (const [, def] of Object.entries(ENEMIES)) {
    if (def.spawn) {
      expect(def.spawn.cap).toBeGreaterThan(0);
      expect(def.spawn.weight).toBeGreaterThan(0);
      expect(['surface', 'cave']).toContain(def.spawn.zone);
    }
  }
});
