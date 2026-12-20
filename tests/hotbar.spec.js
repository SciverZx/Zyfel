import { test, expect } from '@playwright/test';
import {
  cycleSlot,
  slotFromKeyNumber,
  getHotbarLayout,
  hitTestHotbar,
} from '../src/logic/hotbar.js';
import { getToolByItemId, TOOLS } from '../src/data/tools.js';
import { ITEMS } from '../src/data/items.js';
import { TILE_BY_ID } from '../src/data/tiles.js';

test('hotbar: cycleSlot melakukan wrap-around maju, mundur, dan delta besar', () => {
  expect(cycleSlot(0, 1, 9)).toBe(1);
  expect(cycleSlot(8, 1, 9)).toBe(0);
  expect(cycleSlot(0, -1, 9)).toBe(8);
  expect(cycleSlot(0, -10, 9)).toBe(8);
  expect(cycleSlot(2, 18, 9)).toBe(2);
  expect(cycleSlot(2, 19, 9)).toBe(3);
});

test('hotbar: slotFromKeyNumber menerima 1-9 dan menolak selain itu', () => {
  for (let n = 1; n <= 9; n++) {
    expect(slotFromKeyNumber(n)).toBe(n - 1);
  }
  expect(slotFromKeyNumber(0)).toBeNull();
  expect(slotFromKeyNumber(10)).toBeNull();
  expect(slotFromKeyNumber(-1)).toBeNull();
  expect(slotFromKeyNumber(1.5)).toBeNull();
});

test('hotbar: getHotbarLayout menghasilkan 9 slot terpusat dan tidak keluar layar 640x360', () => {
  const layout = getHotbarLayout(640, 360);
  expect(layout.slots.length).toBe(9);

  const first = layout.slots[0];
  const last = layout.slots[8];
  expect(first.x).toBeGreaterThanOrEqual(0);
  expect(last.x + last.w).toBeLessThanOrEqual(640);
  expect(first.y).toBeGreaterThanOrEqual(0);
  expect(first.y + first.h).toBeLessThanOrEqual(360);

  // Simetris dan terpusat horizontal
  const leftMargin = first.x;
  const rightMargin = 640 - (last.x + last.w);
  expect(leftMargin).toBe(rightMargin);
  expect(layout.bounds.x).toBe(first.x);
  expect(layout.bounds.w).toBe(last.x + last.w - first.x);
});

test('hotbar: hitTestHotbar benar di dalam slot, di celah, dan di luar', () => {
  const layout = getHotbarLayout(640, 360);
  const s0 = layout.slots[0];
  const s1 = layout.slots[1];
  expect(hitTestHotbar(layout, s0.x + 5, s0.y + 5)).toBe(0);
  expect(hitTestHotbar(layout, s1.x + 1, s1.y + 1)).toBe(1);
  // Di celah antara slot 0 dan slot 1
  expect(hitTestHotbar(layout, s0.x + s0.w, s0.y + 10)).toBe(-1);
  // Di luar hotbar
  expect(hitTestHotbar(layout, 10, 10)).toBe(-1);
});

test('hotbar: getToolByItemId hanya mengembalikan alat yang valid', () => {
  expect(getToolByItemId('pickaxe_wood')).toBe(TOOLS.pickaxe_wood);
  expect(getToolByItemId('pickaxe_copper')).toBe(TOOLS.pickaxe_copper);
  expect(getToolByItemId('dirt')).toBeNull();
  expect(getToolByItemId('hand')).toBeNull();
  expect(getToolByItemId('tidak_ada')).toBeNull();
  expect(getToolByItemId(null)).toBeNull();
});

test('items: setiap item dengan placesTile menunjuk indeks tile valid (0-7)', () => {
  for (const item of Object.values(ITEMS)) {
    if (item.placesTile === undefined) continue;
    expect(item.placesTile).toBeGreaterThanOrEqual(0);
    expect(item.placesTile).toBeLessThanOrEqual(7);
    expect(TILE_BY_ID[item.placesTile]).toBeDefined();
  }
});
