import { test, expect } from '@playwright/test';
import {
  getDropForTile,
  isInRange,
  getMagnetVelocity,
  shouldDespawn,
} from '../src/logic/drops.js';
import { TILES } from '../src/data/tiles.js';
import { ITEMS } from '../src/data/items.js';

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

  // Tepat di posisi yang sama -> tidak NaN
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
