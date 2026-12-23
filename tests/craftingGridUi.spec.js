import { test, expect } from '@playwright/test';
import { createInventory, addItem, countItem } from '../src/logic/inventory.js';
import { createCraftingGrid } from '../src/logic/craftingGrid.js';
import { GRID_RECIPES } from '../src/data/gridRecipes.js';
import {
  leftClickGridCell,
  rightClickGridCell,
  takeGridOutput,
  returnGridToInventory,
  getCraftingGridLayout,
  hitTestCraftingGrid,
  getCombinedGridLayout,
  hitTestInventoryAndCrafting,
} from '../src/logic/craftingGridUi.js';

test('craftingGridUi: layout 2x2 dan 3x3 pas di 640x360 tanpa tumpang tindih', () => {
  for (const size of [2, 3]) {
    const layout = getCombinedGridLayout(640, 360, size);
    expect(layout.bounds.x).toBeGreaterThanOrEqual(0);
    expect(layout.bounds.y).toBeGreaterThanOrEqual(0);
    expect(layout.bounds.x + layout.bounds.w).toBeLessThanOrEqual(640);
    expect(layout.bounds.y + layout.bounds.h).toBeLessThanOrEqual(360);

    const invP = layout.inventory.panel;
    const craftP = layout.crafting.panel;
    expect(invP.x + invP.w).toBeLessThanOrEqual(craftP.x);

    const g = layout.crafting.grid;
    expect(g.cells.length).toBe(size * size);
    expect(g.output.x).toBeGreaterThanOrEqual(g.cells[size - 1].x + g.cells[size - 1].w);
    expect(g.output.x + g.output.w).toBeLessThanOrEqual(craftP.x + craftP.w);
  }
});

test('craftingGridUi: hitTestCraftingGrid dan hitTestInventoryAndCrafting akurat', () => {
  const layout = getCombinedGridLayout(640, 360, 2);
  const c0 = layout.crafting.grid.cells[0];
  const c3 = layout.crafting.grid.cells[3];
  const out = layout.crafting.grid.output;
  const inv0 = layout.inventory.slots[0];

  expect(hitTestCraftingGrid(layout.crafting.grid, c0.x + 5, c0.y + 5)).toEqual({ area: 'grid', index: 0 });
  expect(hitTestCraftingGrid(layout.crafting.grid, c3.x + 5, c3.y + 5)).toEqual({ area: 'grid', index: 3 });
  expect(hitTestCraftingGrid(layout.crafting.grid, out.x + 5, out.y + 5)).toEqual({ area: 'output', index: -1 });

  expect(hitTestInventoryAndCrafting(layout, inv0.x + 5, inv0.y + 5)).toEqual({
    area: 'inventory',
    slot: 0,
    cellIndex: -1,
    insidePanel: true,
  });
  expect(hitTestInventoryAndCrafting(layout, c0.x + 5, c0.y + 5)).toEqual({
    area: 'crafting_grid',
    slot: -1,
    cellIndex: 0,
    insidePanel: true,
  });
  expect(hitTestInventoryAndCrafting(layout, out.x + 5, out.y + 5)).toEqual({
    area: 'crafting_output',
    slot: -1,
    cellIndex: -1,
    insidePanel: true,
  });
  expect(hitTestInventoryAndCrafting(layout, 2, 2)).toEqual({
    area: 'none',
    slot: -1,
    cellIndex: -1,
    insidePanel: false,
  });
});

test('craftingGridUi: klik kiri & kanan di sel grid (ambil/taruh/tukar/1/setengah)', () => {
  const grid = createCraftingGrid(2);
  let held = { itemId: 'wood', count: 5 };

  // Klik kanan menaruh 1
  held = rightClickGridCell(grid, held, 0);
  expect(grid[0]).toEqual({ itemId: 'wood', count: 1 });
  expect(held).toEqual({ itemId: 'wood', count: 4 });

  // Klik kiri menggabungkan sisa stack
  held = leftClickGridCell(grid, held, 0);
  expect(grid[0]).toEqual({ itemId: 'wood', count: 5 });
  expect(held).toBeNull();

  // Klik kanan saat tangan kosong mengambil setengah (ceil)
  held = rightClickGridCell(grid, held, 0);
  expect(held).toEqual({ itemId: 'wood', count: 3 });
  expect(grid[0]).toEqual({ itemId: 'wood', count: 2 });

  // Tukar item berbeda
  held = { itemId: 'stone', count: 4 };
  held = leftClickGridCell(grid, held, 0);
  expect(grid[0]).toEqual({ itemId: 'stone', count: 4 });
  expect(held).toEqual({ itemId: 'wood', count: 2 });
});

test('craftingGridUi: takeGridOutput atomik, menumpuk di tangan, dan aman saat tangan beda/penuh', () => {
  const grid = createCraftingGrid(2);
  grid[0] = { itemId: 'wood', count: 2 };

  // Ambil pertama saat tangan kosong: 1 wood -> 2 wood_block
  const r1 = takeGridOutput(grid, 2, GRID_RECIPES, null);
  expect(r1.ok).toBe(true);
  expect(r1.held).toEqual({ itemId: 'wood_block', count: 2 });
  expect(grid[0]).toEqual({ itemId: 'wood', count: 1 });

  // Ambil kedua saat tangan memegang item yang sama & masih muat
  const r2 = takeGridOutput(grid, 2, GRID_RECIPES, r1.held);
  expect(r2.ok).toBe(true);
  expect(r2.held).toEqual({ itemId: 'wood_block', count: 4 });
  expect(grid[0]).toBeNull();

  // Item berbeda di tangan menolak ambil dan tidak mengurangi grid
  grid[0] = { itemId: 'wood', count: 1 };
  const r3 = takeGridOutput(grid, 2, GRID_RECIPES, { itemId: 'stone', count: 1 });
  expect(r3.ok).toBe(false);
  expect(r3.reason).toBe('held_mismatch');
  expect(grid[0]).toEqual({ itemId: 'wood', count: 1 });

  // Tangan penuh (99 wood_block) menolak ambil dan tidak mengurangi grid
  const r4 = takeGridOutput(grid, 2, GRID_RECIPES, { itemId: 'wood_block', count: 99 });
  expect(r4.ok).toBe(false);
  expect(r4.reason).toBe('no_space');
  expect(grid[0]).toEqual({ itemId: 'wood', count: 1 });

  // Reusable di grid 3x3
  const g3 = createCraftingGrid(3);
  g3[0] = { itemId: 'wood_block', count: 1 };
  g3[1] = { itemId: 'wood_block', count: 1 };
  g3[2] = { itemId: 'wood_block', count: 1 };
  g3[4] = { itemId: 'stick', count: 1 };
  g3[7] = { itemId: 'stick', count: 1 };
  const r5 = takeGridOutput(g3, 3, GRID_RECIPES, null);
  expect(r5.ok).toBe(true);
  expect(r5.held).toEqual({ itemId: 'pickaxe_wood', count: 1 });
  expect(g3.every((s) => s === null)).toBe(true);
});

test('craftingGridUi: returnGridToInventory mengembalikan barang & overflow menjadi drop tanpa hilang', () => {
  const inv = createInventory(2);
  addItem(inv, 'stone', 99);
  addItem(inv, 'dirt', 99);

  const grid = createCraftingGrid(2);
  grid[0] = { itemId: 'wood', count: 5 };
  grid[3] = { itemId: 'copper_ore', count: 2 };

  const drops = returnGridToInventory(grid, inv);
  expect(grid.every((s) => s === null)).toBe(true);
  expect(drops).toEqual([
    { itemId: 'wood', count: 5 },
    { itemId: 'copper_ore', count: 2 },
  ]);

  const inv2 = createInventory(4);
  const grid2 = createCraftingGrid(2);
  grid2[1] = { itemId: 'wood', count: 7 };
  const drops2 = returnGridToInventory(grid2, inv2);
  expect(drops2).toEqual([]);
  expect(countItem(inv2, 'wood')).toBe(7);
  expect(grid2.every((s) => s === null)).toBe(true);
});
