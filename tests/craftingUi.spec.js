import { test, expect } from '@playwright/test';
import { ITEMS } from '../src/data/items.js';
import { RECIPES } from '../src/data/recipes.js';
import { createInventory } from '../src/logic/inventory.js';
import {
  clampScrollRow,
  getCombinedLayout,
  hitTestCombined,
  getRecipeStatus,
  getIngredientLines,
} from '../src/logic/craftingUi.js';

test('craftingUi: clampScrollRow membatasi batas bawah, atas, dan resep < 1 halaman', () => {
  expect(clampScrollRow(-2, 10, 2, 4)).toBe(0);
  expect(clampScrollRow(0, 10, 2, 4)).toBe(0);
  expect(clampScrollRow(1, 10, 2, 4)).toBe(1);
  expect(clampScrollRow(5, 10, 2, 4)).toBe(1);
  // Resep lebih sedikit dari 1 halaman (8 sel)
  expect(clampScrollRow(2, 7, 2, 4)).toBe(0);
  expect(clampScrollRow(1, 3, 2, 4)).toBe(0);
});

test('craftingUi: getCombinedLayout pas di 640x360, terpusat, tidak tumpang tindih, dan scrollRow valid', () => {
  const layout = getCombinedLayout(640, 360, 7, 0);
  const invP = layout.inventory.panel;
  const crP = layout.crafting.panel;
  const b = layout.bounds;

  // Semua di dalam layar 640x360
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.y).toBeGreaterThanOrEqual(0);
  expect(b.x + b.w).toBeLessThanOrEqual(640);
  expect(b.y + b.h).toBeLessThanOrEqual(360);

  // Kelompok terpusat dalam toleransi 1 px
  const leftMargin = b.x;
  const rightMargin = 640 - (b.x + b.w);
  expect(Math.abs(leftMargin - rightMargin)).toBeLessThanOrEqual(1);

  // Panel Tas dan crafting tidak tumpang tindih
  expect(invP.x + invP.w).toBeLessThan(crP.x);

  // Jumlah sel = 2x4 = 8; indeks 0..6 terisi, indeks ke-7 null
  expect(layout.crafting.cells).toHaveLength(8);
  for (let i = 0; i < 7; i++) {
    expect(layout.crafting.cells[i].recipeIndex).toBe(i);
  }
  expect(layout.crafting.cells[7].recipeIndex).toBeNull();

  // scrollRow menggeser recipeIndex dengan benar untuk 10 resep
  const scrolled = getCombinedLayout(640, 360, 10, 1);
  expect(scrolled.crafting.cells[0].recipeIndex).toBe(2);
  expect(scrolled.crafting.cells[7].recipeIndex).toBe(9);
});

test('craftingUi: hitTestCombined mengenali slot Tas, sel resep, celah, padding panel, dan luar', () => {
  const layout = getCombinedLayout(640, 360, 7, 0);
  const s0 = layout.inventory.slots[0];
  const c0 = layout.crafting.cells[0];
  const c7 = layout.crafting.cells[7]; // kosong (recipeIndex null)
  const invP = layout.inventory.panel;
  const crP = layout.crafting.panel;

  expect(hitTestCombined(layout, s0.x + 5, s0.y + 5)).toEqual({
    area: 'inventory',
    slot: 0,
    recipeIndex: -1,
    insidePanel: true,
  });
  expect(hitTestCombined(layout, c0.x + 5, c0.y + 5)).toEqual({
    area: 'crafting',
    slot: -1,
    recipeIndex: 0,
    insidePanel: true,
  });
  // Sel kosong tetap insidePanel tapi recipeIndex -1
  expect(hitTestCombined(layout, c7.x + 5, c7.y + 5)).toEqual({
    area: 'crafting',
    slot: -1,
    recipeIndex: -1,
    insidePanel: true,
  });
  // Celah di antara panel Tas dan crafting
  const gapX = invP.x + invP.w + 2;
  expect(hitTestCombined(layout, gapX, invP.y + 20)).toEqual({
    area: 'none',
    slot: -1,
    recipeIndex: -1,
    insidePanel: false,
  });
  // Dalam panel crafting tapi bukan sel
  expect(hitTestCombined(layout, crP.x + 2, crP.y + 2)).toEqual({
    area: 'crafting',
    slot: -1,
    recipeIndex: -1,
    insidePanel: true,
  });
  // Di luar semua panel
  expect(hitTestCombined(layout, 2, 2)).toEqual({
    area: 'none',
    slot: -1,
    recipeIndex: -1,
    insidePanel: false,
  });
});

test('craftingUi: getRecipeStatus dan getIngredientLines sesuai aturan crafting.js', () => {
  const pickaxeWood = RECIPES.find((r) => r.id === 'pickaxe_wood'); // wood x8
  const pickaxeCopper = RECIPES.find((r) => r.id === 'pickaxe_copper'); // wood x8, copper_ore x6

  // Missing
  const invMissing = createInventory(2);
  invMissing.slots[0] = { itemId: 'wood', count: 5 };
  expect(getRecipeStatus(invMissing, pickaxeWood).state).toBe('missing');
  expect(getIngredientLines(invMissing, pickaxeCopper, ITEMS)).toEqual([
    { itemId: 'wood', name: 'Kayu', have: 5, need: 8, enough: false },
    { itemId: 'copper_ore', name: 'Bijih Tembaga', have: 0, need: 6, enough: false },
  ]);

  // OK
  invMissing.slots[0].count = 8;
  expect(getRecipeStatus(invMissing, pickaxeWood)).toEqual({ state: 'ok', missing: [] });
  expect(getIngredientLines(invMissing, pickaxeWood, ITEMS)).toEqual([
    { itemId: 'wood', name: 'Kayu', have: 8, need: 8, enough: true },
  ]);

  // No space (1 slot berisi 10 kayu: setelah dikurangi 8 masih sisa 2 sehingga tidak ada slot kosong)
  const invFull = createInventory(1);
  invFull.slots[0] = { itemId: 'wood', count: 10 };
  expect(getRecipeStatus(invFull, pickaxeWood)).toEqual({ state: 'no_space', missing: [] });
});
