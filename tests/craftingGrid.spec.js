import { test, expect } from '@playwright/test';
import { ITEMS } from '../src/data/items.js';
import { GRID_RECIPES } from '../src/data/gridRecipes.js';
import { createInventory, addItem, countItem } from '../src/logic/inventory.js';
import {
  createCraftingGrid,
  cloneCraftingGrid,
  matchRecipe,
  canCraftFromGrid,
  craftFromGrid,
  validateGridRecipes,
} from '../src/logic/craftingGrid.js';

function fillGrid(size, entries) {
  const grid = createCraftingGrid(size);
  for (const [r, c, itemId, count = 1] of entries) {
    grid[r * size + c] = { itemId, count };
  }
  return grid;
}

test.describe('craftingGrid', () => {
  test('semua resep GRID_RECIPES valid dan iconFrame item baru tidak menggeser yang lama', () => {
    expect(validateGridRecipes(GRID_RECIPES, ITEMS)).toEqual([]);
    expect(ITEMS.coin.iconFrame).toBe(18);
    expect(ITEMS.stick.iconFrame).toBe(19);
    expect(ITEMS.workbench.iconFrame).toBe(20);
  });

  test('resep 2x2 (papan, stik, workbench) cocok dan boleh ditaruh di mana saja', () => {
    // 1 kayu -> 2 papan di semua sudut 2x2
    for (const [r, c] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
      const g = fillGrid(2, [[r, c, 'wood', 1]]);
      expect(matchRecipe(g, 2, GRID_RECIPES)?.id).toBe('wood_block');
    }

    // 2 papan vertikal -> 4 stik di kolom kiri atau kanan
    expect(matchRecipe(fillGrid(2, [[0, 0, 'wood_block'], [1, 0, 'wood_block']]), 2, GRID_RECIPES)?.id).toBe('stick');
    expect(matchRecipe(fillGrid(2, [[0, 1, 'wood_block'], [1, 1, 'wood_block']]), 2, GRID_RECIPES)?.id).toBe('stick');

    // 2 papan horizontal tidak cocok dengan resep stik
    expect(matchRecipe(fillGrid(2, [[0, 0, 'wood_block'], [0, 1, 'wood_block']]), 2, GRID_RECIPES)).toBeNull();

    // 4 papan 2x2 -> 1 workbench (di 2x2 maupun di pojok kanan bawah 3x3)
    const wb2 = fillGrid(2, [[0, 0, 'wood_block'], [0, 1, 'wood_block'], [1, 0, 'wood_block'], [1, 1, 'wood_block']]);
    expect(matchRecipe(wb2, 2, GRID_RECIPES)?.id).toBe('workbench');
    const wb3 = fillGrid(3, [[1, 1, 'wood_block'], [1, 2, 'wood_block'], [2, 1, 'wood_block'], [2, 2, 'wood_block']]);
    expect(matchRecipe(wb3, 3, GRID_RECIPES)?.id).toBe('workbench');
  });

  test('semua resep alat dan pedang cocok di 3x3 termasuk translasi dan cermin kiri/kanan', () => {
    const pickWood = fillGrid(3, [
      [0, 0, 'wood_block'], [0, 1, 'wood_block'], [0, 2, 'wood_block'],
      [1, 1, 'stick'],
      [2, 1, 'stick'],
    ]);
    expect(matchRecipe(pickWood, 3, GRID_RECIPES)?.id).toBe('pickaxe_wood');

    const pickCopper = fillGrid(3, [
      [0, 0, 'copper_ingot'], [0, 1, 'copper_ingot'], [0, 2, 'copper_ingot'],
      [1, 1, 'stick'],
      [2, 1, 'stick'],
    ]);
    expect(matchRecipe(pickCopper, 3, GRID_RECIPES)?.id).toBe('pickaxe_copper');

    // Kapak normal & cermin kiri/kanan & digeser ke kolom kanan
    const axeNormal = fillGrid(3, [
      [0, 0, 'wood_block'], [0, 1, 'wood_block'],
      [1, 0, 'wood_block'], [1, 1, 'stick'],
      [2, 1, 'stick'],
    ]);
    const axeMirror = fillGrid(3, [
      [0, 1, 'wood_block'], [0, 2, 'wood_block'],
      [1, 1, 'stick'], [1, 2, 'wood_block'],
      [2, 1, 'stick'],
    ]);
    expect(matchRecipe(axeNormal, 3, GRID_RECIPES)?.id).toBe('axe');
    expect(matchRecipe(axeMirror, 3, GRID_RECIPES)?.id).toBe('axe');

    // Cangkul normal & cermin kiri/kanan
    const hoeNormal = fillGrid(3, [
      [0, 0, 'stone'], [0, 1, 'stone'],
      [1, 1, 'stick'],
      [2, 1, 'stick'],
    ]);
    const hoeMirror = fillGrid(3, [
      [0, 1, 'stone'], [0, 2, 'stone'],
      [1, 1, 'stick'],
      [2, 1, 'stick'],
    ]);
    expect(matchRecipe(hoeNormal, 3, GRID_RECIPES)?.id).toBe('hoe');
    expect(matchRecipe(hoeMirror, 3, GRID_RECIPES)?.id).toBe('hoe');

    // Pedang kayu & tembaga di kolom berbeda
    const swordWood = fillGrid(3, [[0, 0, 'wood_block'], [1, 0, 'wood_block'], [2, 0, 'stick']]);
    const swordCopper = fillGrid(3, [[0, 2, 'copper_ingot'], [1, 2, 'copper_ingot'], [2, 2, 'stick']]);
    expect(matchRecipe(swordWood, 3, GRID_RECIPES)?.id).toBe('sword_wood');
    expect(matchRecipe(swordCopper, 3, GRID_RECIPES)?.id).toBe('sword_copper');
  });

  test('craftFromGrid mengurangi tepat 1 bahan per kotak secara atomik', () => {
    const inv = createInventory(4);
    const grid = fillGrid(2, [[0, 0, 'wood_block', 3], [1, 0, 'wood_block', 1]]);

    const res = craftFromGrid(grid, 2, GRID_RECIPES, inv);
    expect(res.ok).toBe(true);
    expect(res.output).toEqual({ itemId: 'stick', count: 2 });
    expect(countItem(inv, 'stick')).toBe(2);
    expect(grid[0]).toEqual({ itemId: 'wood_block', count: 2 });
    expect(grid[2]).toBeNull();
  });

  test('craftFromGrid gagal secara atomik saat inventory penuh (tidak mengurangi bahan)', () => {
    const inv = createInventory(1);
    addItem(inv, 'stone', 99);
    const grid = fillGrid(2, [[0, 0, 'wood', 2]]);
    const snapshot = cloneCraftingGrid(grid);

    expect(canCraftFromGrid(grid, 2, GRID_RECIPES, inv).ok).toBe(false);
    const res = craftFromGrid(grid, 2, GRID_RECIPES, inv);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('no_space');
    expect(grid).toEqual(snapshot);
    expect(countItem(inv, 'wood_block')).toBe(0);
  });

  test('alat dan pedang tidak bisa dicocokkan pada grid 2x2', () => {
    expect(matchRecipe(fillGrid(2, [[0, 0, 'wood_block'], [1, 0, 'stick']]), 2, GRID_RECIPES)).toBeNull();
    expect(matchRecipe(fillGrid(2, [[0, 0, 'stone'], [0, 1, 'stone'], [1, 1, 'stick']]), 2, GRID_RECIPES)).toBeNull();
  });
});
