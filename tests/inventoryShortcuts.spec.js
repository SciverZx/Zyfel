import { test, expect } from '@playwright/test';
import { GRID_RECIPES } from '../src/data/gridRecipes.js';
import { createInventory, addItem, countItem } from '../src/logic/inventory.js';
import { createCraftingGrid, matchRecipe } from '../src/logic/craftingGrid.js';
import {
  shiftClickOutputMax,
  quickMoveSlot,
  quickMoveGridToInventory,
  swapWithHotbar,
  swapGridWithHotbar,
  craftOutputToHotbar,
  createDragState,
  applyDragVisit,
  collectMatchingToHeld,
  dropFromArray,
  dropHeldItem,
  autoFillRecipeMaxIntoGrid,
  getTotalItemCounts,
} from '../src/logic/inventoryShortcuts.js';

const byId = (id) => GRID_RECIPES.find((r) => r.id === id);

test('inventoryShortcuts: shiftClickOutputMax craft sebanyak mungkin & berhenti saat habis/penuh', () => {
  const inv = createInventory(9);
  const grid = createCraftingGrid(2);
  grid[0] = { itemId: 'wood', count: 5 };

  const res = shiftClickOutputMax(grid, 2, GRID_RECIPES, inv);
  expect(res.ok).toBe(true);
  expect(res.craftedCount).toBe(5);
  expect(res.totalOutputCount).toBe(10);
  expect(countItem(inv, 'wood_block')).toBe(10);
  expect(grid[0]).toBeNull();

  // Berhenti saat inventory penuh
  const fullInv = createInventory(1);
  const g2 = createCraftingGrid(2);
  g2[0] = { itemId: 'wood', count: 60 }; // 60 * 2 = 120 > maxStack 99
  const resFull = shiftClickOutputMax(g2, 2, GRID_RECIPES, fullInv);
  expect(resFull.ok).toBe(true);
  expect(resFull.craftedCount).toBe(49); // 49 * 2 = 98 (fit); 50th would be 100 > 99
  expect(countItem(fullInv, 'wood_block')).toBe(98);
  expect(g2[0]).toEqual({ itemId: 'wood', count: 11 });
});

test('inventoryShortcuts: quickMoveSlot dan quickMoveGridToInventory menjaga total item', () => {
  const inv = createInventory(18);
  inv.slots[0] = { itemId: 'wood', count: 12 };
  inv.slots[9] = { itemId: 'stone', count: 7 };
  const grid = createCraftingGrid(2);
  grid[1] = { itemId: 'copper_ore', count: 5 };

  const before = getTotalItemCounts(inv, grid);
  expect(quickMoveSlot(inv, 0, 9)).toBe(12);
  expect(inv.slots[0]).toBeNull();
  expect(inv.slots[10]).toEqual({ itemId: 'wood', count: 12 });

  expect(quickMoveSlot(inv, 9, 9)).toBe(7);
  expect(inv.slots[9]).toBeNull();
  expect(inv.slots[0]).toEqual({ itemId: 'stone', count: 7 });

  expect(quickMoveGridToInventory(grid, 1, inv)).toBe(5);
  expect(grid[1]).toBeNull();
  expect(getTotalItemCounts(inv, grid)).toEqual(before);
});

test('inventoryShortcuts: tombol 1-9 menukar slot & craftOutputToHotbar', () => {
  const inv = createInventory(18);
  inv.slots[0] = { itemId: 'dirt', count: 10 };
  inv.slots[10] = { itemId: 'stone', count: 4 };
  const grid = createCraftingGrid(3);
  grid[0] = { itemId: 'wood', count: 2 };

  const before = getTotalItemCounts(inv, grid);
  expect(swapWithHotbar(inv, 10, 0)).toBe(true);
  expect(inv.slots[0]).toEqual({ itemId: 'stone', count: 4 });
  expect(inv.slots[10]).toEqual({ itemId: 'dirt', count: 10 });

  expect(swapGridWithHotbar(grid, 0, inv, 1)).toBe(true);
  expect(inv.slots[1]).toEqual({ itemId: 'wood', count: 2 });
  expect(grid[0]).toBeNull();
  expect(getTotalItemCounts(inv, grid)).toEqual(before);

  // Craft output langsung ke hotbar slot 2 (kosong)
  grid[0] = { itemId: 'wood', count: 1 };
  const c1 = craftOutputToHotbar(grid, 3, GRID_RECIPES, inv, 2);
  expect(c1.ok).toBe(true);
  expect(inv.slots[2]).toEqual({ itemId: 'wood_block', count: 2 });
  expect(grid[0]).toBeNull();

  // Gagal jika slot hotbar berisi item berbeda, tanpa mengurangi grid
  grid[0] = { itemId: 'wood', count: 1 };
  const c2 = craftOutputToHotbar(grid, 3, GRID_RECIPES, inv, 0);
  expect(c2.ok).toBe(false);
  expect(c2.reason).toBe('no_space');
  expect(grid[0]).toEqual({ itemId: 'wood', count: 1 });
});

test('inventoryShortcuts: drag kiri bagi rata & drag kanan taruh 1 menjaga total item tepat', () => {
  const inv = createInventory(9);
  const grid = createCraftingGrid(2);

  // Left drag split 10 across 3 slots -> 3, 3, 3, held 1
  let held = { itemId: 'wood', count: 10 };
  const beforeL = getTotalItemCounts(inv, grid, held);
  const leftDrag = createDragState('left', held);
  for (let i = 0; i < 3; i += 1) {
    const r = applyDragVisit(leftDrag, 'crafting_grid', i, inv, grid, held);
    held = r.held;
  }
  expect(grid[0]).toEqual({ itemId: 'wood', count: 3 });
  expect(grid[1]).toEqual({ itemId: 'wood', count: 3 });
  expect(grid[2]).toEqual({ itemId: 'wood', count: 3 });
  expect(held).toEqual({ itemId: 'wood', count: 1 });
  expect(getTotalItemCounts(inv, grid, held)).toEqual(beforeL);

  // Right drag place 1 per slot across 3 inventory slots
  const beforeR = getTotalItemCounts(inv, grid, { itemId: 'stone', count: 5 });
  let heldR = { itemId: 'stone', count: 5 };
  const rightDrag = createDragState('right', heldR);
  for (let i = 0; i < 3; i += 1) {
    const r = applyDragVisit(rightDrag, 'inventory', i, inv, grid, heldR);
    heldR = r.held;
  }
  expect(inv.slots[0]).toEqual({ itemId: 'stone', count: 1 });
  expect(inv.slots[1]).toEqual({ itemId: 'stone', count: 1 });
  expect(inv.slots[2]).toEqual({ itemId: 'stone', count: 1 });
  expect(heldR).toEqual({ itemId: 'stone', count: 2 });
  expect(getTotalItemCounts(inv, grid, heldR)).toEqual(beforeR);
});

test('inventoryShortcuts: klik ganda kumpulkan item & Q/Shift+Q buang konsisten', () => {
  const inv = createInventory(9);
  inv.slots[0] = { itemId: 'dirt', count: 20 };
  inv.slots[2] = { itemId: 'dirt', count: 15 };
  const grid = createCraftingGrid(2);
  grid[1] = { itemId: 'dirt', count: 4 };

  const heldStart = { itemId: 'dirt', count: 1 };
  const before = getTotalItemCounts(inv, grid, heldStart);
  const collected = collectMatchingToHeld(inv, grid, heldStart);
  expect(collected).toEqual({ itemId: 'dirt', count: 40 });
  expect(getTotalItemCounts(inv, grid, collected)).toEqual(before);

  const drops = [];
  const d1 = dropHeldItem(collected, false);
  drops.push(d1.dropped);
  expect(d1.dropped).toEqual({ itemId: 'dirt', count: 1 });
  expect(d1.held).toEqual({ itemId: 'dirt', count: 39 });
  expect(getTotalItemCounts(inv, grid, d1.held, drops)).toEqual(before);

  const d2 = dropHeldItem(d1.held, true);
  drops.push(d2.dropped);
  expect(d2.held).toBeNull();
  expect(getTotalItemCounts(inv, grid, d2.held, drops)).toEqual(before);

  inv.slots[5] = { itemId: 'stone', count: 6 };
  const beforeS = getTotalItemCounts(inv, grid);
  const ds1 = dropFromArray(inv.slots, 5, false);
  const ds2 = dropFromArray(inv.slots, 5, true);
  expect(ds1).toEqual({ itemId: 'stone', count: 1 });
  expect(ds2).toEqual({ itemId: 'stone', count: 5 });
  expect(inv.slots[5]).toBeNull();
  expect(getTotalItemCounts(inv, grid, null, [ds1, ds2])).toEqual(beforeS);
});

test('inventoryShortcuts: autoFillRecipeMaxIntoGrid mengisi jumlah set maksimal (Shift+klik resep)', () => {
  const inv = createInventory(9);
  addItem(inv, 'wood_block', 10);
  const grid = createCraftingGrid(2);
  const before = getTotalItemCounts(inv, grid);

  const res = autoFillRecipeMaxIntoGrid(byId('workbench'), grid, 2, inv);
  expect(res.ok).toBe(true);
  expect(res.sets).toBe(2); // 10 / 4 = 2 set
  expect(matchRecipe(grid, 2, GRID_RECIPES)?.id).toBe('workbench');
  expect(grid.every((s) => s && s.itemId === 'wood_block' && s.count === 2)).toBe(true);
  expect(countItem(inv, 'wood_block')).toBe(2);
  expect(getTotalItemCounts(inv, grid, null, res.drops)).toEqual(before);
});
