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
  expect(clampScrollRow(2, 7, 2, 4)).toBe(0);
  expect(clampScrollRow(1, 3, 2, 4)).toBe(0);
});

test('craftingUi: getCombinedLayout pas di 640x360, terpusat, tidak tumpang tindih, dan scrollRow valid', () => {
  const layout = getCombinedLayout(640, 360, 7, 0);
  const invP = layout.inventory.panel;
  const crP = layout.crafting.panel;
  const b = layout.bounds;

  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.y).toBeGreaterThanOrEqual(0);
  expect(b.x + b.w).toBeLessThanOrEqual(640);
  expect(b.y + b.h).toBeLessThanOrEqual(360);

  const leftMargin = b.x;
  const rightMargin = 640 - (b.x + b.w);
  expect(Math.abs(leftMargin - rightMargin)).toBeLessThanOrEqual(1);

  expect(invP.x + invP.w).toBeLessThan(crP.x);

  expect(layout.crafting.cells).toHaveLength(8);
  for (let i = 0; i < 7; i++) {
    expect(layout.crafting.cells[i].recipeIndex).toBe(i);
  }
  expect(layout.crafting.cells[7].recipeIndex).toBeNull();

  const scrolled = getCombinedLayout(640, 360, 10, 1);
  expect(scrolled.crafting.cells[0].recipeIndex).toBe(2);
  expect(scrolled.crafting.cells[7].recipeIndex).toBe(9);
});

test('craftingUi: hitTestCombined mengenali slot Tas, sel resep, celah, padding panel, dan luar', () => {
  const layout = getCombinedLayout(640, 360, 7, 0);
  const s0 = layout.inventory.slots[0];
  const c0 = layout.crafting.cells[0];
  const c7 = layout.crafting.cells[7];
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
  expect(hitTestCombined(layout, c7.x + 5, c7.y + 5)).toEqual({
    area: 'crafting',
    slot: -1,
    recipeIndex: -1,
    insidePanel: true,
  });
  const gapX = invP.x + invP.w + 2;
  expect(hitTestCombined(layout, gapX, invP.y + 20)).toEqual({
    area: 'none',
    slot: -1,
    recipeIndex: -1,
    insidePanel: false,
  });
  expect(hitTestCombined(layout, crP.x + 2, crP.y + 2)).toEqual({
    area: 'crafting',
    slot: -1,
    recipeIndex: -1,
    insidePanel: true,
  });
  expect(hitTestCombined(layout, 2, 2)).toEqual({
    area: 'none',
    slot: -1,
    recipeIndex: -1,
    insidePanel: false,
  });
});

test('craftingUi: getRecipeStatus dan getIngredientLines sesuai aturan crafting.js', () => {
  const pickaxeWood = RECIPES.find((r) => r.id === 'pickaxe_wood');
  const pickaxeCopper = RECIPES.find((r) => r.id === 'pickaxe_copper');

  const invMissing = createInventory(2);
  invMissing.slots[0] = { itemId: 'wood', count: 5 };
  expect(getRecipeStatus(invMissing, pickaxeWood).state).toBe('missing');
  expect(getIngredientLines(invMissing, pickaxeCopper, ITEMS)).toEqual([
    { itemId: 'wood', name: 'Kayu', have: 5, need: 8, enough: false },
    { itemId: 'copper_ore', name: 'Bijih Tembaga', have: 0, need: 6, enough: false },
  ]);

  invMissing.slots[0].count = 8;
  expect(getRecipeStatus(invMissing, pickaxeWood)).toEqual({ state: 'ok', missing: [] });
  expect(getIngredientLines(invMissing, pickaxeWood, ITEMS)).toEqual([
    { itemId: 'wood', name: 'Kayu', have: 8, need: 8, enough: true },
  ]);

  const invFull = createInventory(1);
  invFull.slots[0] = { itemId: 'wood', count: 10 };
  expect(getRecipeStatus(invFull, pickaxeWood)).toEqual({ state: 'no_space', missing: [] });
});
