import { test, expect } from '@playwright/test';
import { GRID_RECIPES } from '../src/data/gridRecipes.js';
import { createInventory, addItem, countItem } from '../src/logic/inventory.js';
import { createCraftingGrid, matchRecipe } from '../src/logic/craftingGrid.js';
import {
  getRecipeRequiredSize,
  getRecipeIngredientCounts,
  getMissingForRecipe,
  getRecipeGuideStatus,
  getSpreadCount,
  getSpreadRecipes,
  autoFillRecipeIntoGrid,
} from '../src/logic/guideBook.js';

const byId = (id) => GRID_RECIPES.find((r) => r.id === id);

test('guideBook: pagination 4 spread resep + 1 spread shortcut (total 5 spread)', () => {
  expect(getSpreadCount(GRID_RECIPES)).toBe(5);
  const s0 = getSpreadRecipes(GRID_RECIPES, 0);
  expect(s0.left.length).toBe(3);
  expect(s0.right.length).toBe(3);
  expect(s0.isShortcutsSpread).toBe(false);
  const s1 = getSpreadRecipes(GRID_RECIPES, 1);
  expect(s1.left.length).toBe(3);
  expect(s1.right.length).toBe(3);
  expect(s1.isShortcutsSpread).toBe(false);
  const s4 = getSpreadRecipes(GRID_RECIPES, 4);
  expect(s4.isShortcutsSpread).toBe(true);
});

test('guideBook: status butuh workbench untuk resep 3x3 saat grid 2x2 terbuka', () => {
  const inv = createInventory(9);
  addItem(inv, 'copper_ingot', 10);
  addItem(inv, 'stick', 10);

  const pickaxe = byId('pickaxe_copper');
  expect(getRecipeRequiredSize(pickaxe)).toBe(3);
  expect(getRecipeGuideStatus(pickaxe, 2, inv).status).toBe('needs_workbench');
  expect(getRecipeGuideStatus(pickaxe, 3, inv).status).toBe('ok');
});

test('guideBook: menandai bahan kurang dan tidak mengubah grid/inventory jika gagal', () => {
  const inv = createInventory(9);
  addItem(inv, 'wood_block', 2); // butuh 4 untuk workbench
  const grid = createCraftingGrid(2);
  grid[0] = { itemId: 'dirt', count: 3 };

  const wb = byId('workbench');
  expect(getRecipeIngredientCounts(wb)).toEqual({ wood_block: 4 });
  expect(getMissingForRecipe(wb, inv, grid)).toEqual({ wood_block: 2 });
  expect(getRecipeGuideStatus(wb, 2, inv, grid).status).toBe('missing');

  const res = autoFillRecipeIntoGrid(wb, grid, 2, inv);
  expect(res.ok).toBe(false);
  expect(res.reason).toBe('missing');
  expect(res.missing).toEqual({ wood_block: 2 });
  // Grid & inventory tetap utuh
  expect(grid[0]).toEqual({ itemId: 'dirt', count: 3 });
  expect(countItem(inv, 'wood_block')).toBe(2);
});

test('guideBook: autoFillRecipeIntoGrid menyusun resep 2x2 dan 3x3 dengan benar', () => {
  const inv = createInventory(9);
  addItem(inv, 'wood_block', 10);
  addItem(inv, 'stick', 10);
  const grid2 = createCraftingGrid(2);

  // Isi workbench di 2x2
  const rWb = autoFillRecipeIntoGrid(byId('workbench'), grid2, 2, inv);
  expect(rWb.ok).toBe(true);
  expect(matchRecipe(grid2, 2, GRID_RECIPES)?.id).toBe('workbench');
  expect(countItem(inv, 'wood_block')).toBe(6);

  // Isi pickaxe_wood di 3x3 sambil mengembalikan sisa grid sebelumnya
  const grid3 = createCraftingGrid(3);
  grid3[8] = { itemId: 'dirt', count: 5 };
  const rPick = autoFillRecipeIntoGrid(byId('pickaxe_wood'), grid3, 3, inv);
  expect(rPick.ok).toBe(true);
  expect(matchRecipe(grid3, 3, GRID_RECIPES)?.id).toBe('pickaxe_wood');
  expect(countItem(inv, 'dirt')).toBe(5);
  expect(countItem(inv, 'wood_block')).toBe(3);
  expect(countItem(inv, 'stick')).toBe(8);
});
