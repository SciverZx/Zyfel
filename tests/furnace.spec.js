import { test, expect } from '@playwright/test';
import { TILES } from '../src/data/tiles.js';
import {
  FURNACE_TILE_ID,
  furnaceKey,
  isFurnaceTile,
  canOpenFurnace,
  shouldCloseFurnace,
  createFurnaceState,
  getFurnaceRecipe,
  getFuelBurnTime,
  canStartCooking,
  stepFurnace,
  stepAllFurnaces,
  extractFurnaceContents,
  findFurnaceTiles,
  serializeFurnaces,
  deserializeFurnaces,
  getBurnRatio,
  getCookRatio,
} from '../src/logic/furnace.js';

test('furnace: deteksi tile, jangkauan buka/tutup, dan findFurnaceTiles', () => {
  expect(FURNACE_TILE_ID).toBe(TILES.furnace.id);
  expect(isFurnaceTile(TILES.furnace.id)).toBe(true);
  expect(isFurnaceTile(TILES.workbench.id)).toBe(false);

  const world = [
    [-1, -1, -1, -1, -1],
    [-1, TILES.furnace.id, -1, -1, -1],
  ];
  expect(findFurnaceTiles(world)).toEqual([{ col: 1, row: 1 }]);
  expect(canOpenFurnace(world, 1, 1, 48, 48, 3, 32)).toBe(true);
  expect(canOpenFurnace(world, 1, 1, 400, 48, 3, 32)).toBe(false);
  expect(shouldCloseFurnace(world, { col: 1, row: 1 }, 400, 48, 3, 32)).toBe(true);
  expect(shouldCloseFurnace(world, { col: 1, row: 1 }, 48, 48, 3, 32)).toBe(false);
});

test('furnace: melebur copper_ore menjadi copper_ingot berdasarkan waktu', () => {
  const f = createFurnaceState();
  f.input = { itemId: 'copper_ore', count: 2 };
  f.fuel = { itemId: 'wood', count: 1 }; // burn 15s, cook 6s each

  expect(getFurnaceRecipe('copper_ore')?.outputItemId).toBe('copper_ingot');
  expect(getFuelBurnTime('wood')).toBe(15);
  expect(canStartCooking(f)).toBe(true);

  const r1 = stepFurnace(f, 3);
  expect(r1.completedCount).toBe(0);
  expect(r1.burnedFuelCount).toBe(1);
  expect(f.fuel).toBeNull();
  expect(getCookRatio(f)).toBeCloseTo(0.5, 4);
  expect(getBurnRatio(f)).toBeCloseTo(12 / 15, 4);

  const r2 = stepFurnace(f, 3);
  expect(r2.completedCount).toBe(1);
  expect(f.input).toEqual({ itemId: 'copper_ore', count: 1 });
  expect(f.output).toEqual({ itemId: 'copper_ingot', count: 1 });

  const r3 = stepFurnace(f, 10);
  expect(r3.completedCount).toBe(1);
  expect(f.input).toBeNull();
  expect(f.output).toEqual({ itemId: 'copper_ingot', count: 2 });
  expect(f.burnTime).toBeCloseTo(0, 4);
});

test('furnace: memasak carrot menjadi carrot_soup dan wood menjadi coal', () => {
  const f1 = createFurnaceState();
  f1.input = { itemId: 'carrot', count: 2 };
  f1.fuel = { itemId: 'coal', count: 1 };
  const res1 = stepFurnace(f1, 10);
  expect(res1.completedCount).toBe(2);
  expect(f1.output).toEqual({ itemId: 'carrot_soup', count: 2 });

  const f2 = createFurnaceState();
  f2.input = { itemId: 'wood', count: 1 };
  f2.fuel = { itemId: 'stick', count: 2 }; // 2 * 5 = 10s, cook wood -> coal = 6s
  const res2 = stepFurnace(f2, 10);
  expect(res2.completedCount).toBe(1);
  expect(f2.output).toEqual({ itemId: 'coal', count: 1 });
  expect(f2.fuel).toBeNull();
});

test('furnace: tidak membakar bahan bakar jika input kosong atau output tidak cocok', () => {
  const empty = createFurnaceState();
  empty.fuel = { itemId: 'coal', count: 2 };
  expect(canStartCooking(empty)).toBe(false);
  stepFurnace(empty, 30);
  expect(empty.fuel).toEqual({ itemId: 'coal', count: 2 });
  expect(empty.burnTime).toBe(0);

  const mismatch = createFurnaceState();
  mismatch.input = { itemId: 'copper_ore', count: 1 };
  mismatch.fuel = { itemId: 'wood', count: 1 };
  mismatch.output = { itemId: 'carrot_soup', count: 1 };
  expect(canStartCooking(mismatch)).toBe(false);
  stepFurnace(mismatch, 10);
  expect(mismatch.fuel).toEqual({ itemId: 'wood', count: 1 });
  expect(mismatch.input).toEqual({ itemId: 'copper_ore', count: 1 });
});

test('furnace: extractFurnaceContents mengembalikan seluruh isi tanpa kehilangan item saat dibongkar', () => {
  const f = createFurnaceState();
  f.input = { itemId: 'copper_ore', count: 4 };
  f.fuel = { itemId: 'coal', count: 3 };
  f.output = { itemId: 'copper_ingot', count: 2 };
  f.burnTime = 12;
  f.burnDuration = 80;
  f.cookProgress = 2;
  f.cookDuration = 6;

  const drops = extractFurnaceContents(f);
  expect(drops).toEqual([
    { itemId: 'copper_ore', count: 4 },
    { itemId: 'coal', count: 3 },
    { itemId: 'copper_ingot', count: 2 },
  ]);
  expect(f.input).toBeNull();
  expect(f.fuel).toBeNull();
  expect(f.output).toBeNull();
  expect(f.burnTime).toBe(0);
  expect(f.cookProgress).toBe(0);
});

test('furnace: stepAllFurnaces & serialisasi/deserialisasi round-trip', () => {
  const map = new Map();
  const key = furnaceKey(5, 10);
  const f = createFurnaceState();
  f.input = { itemId: 'copper_ore', count: 1 };
  f.fuel = { itemId: 'wood', count: 1 };
  map.set(key, f);

  const raw = serializeFurnaces(map);
  const restored = deserializeFurnaces(raw);
  expect(restored.has(key)).toBe(true);
  expect(stepAllFurnaces(restored, 6)).toBe(1);
  expect(restored.get(key).output).toEqual({ itemId: 'copper_ingot', count: 1 });
});
