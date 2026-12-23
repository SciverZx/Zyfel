import { test, expect } from '@playwright/test';
import { ITEMS } from '../src/data/items.js';
import { TOOLS } from '../src/data/tools.js';
import { GRID_RECIPES } from '../src/data/gridRecipes.js';
import { FURNACE_RECIPES } from '../src/data/furnaceRecipes.js';
import { validateGridRecipes } from '../src/logic/craftingGrid.js';
import { validateMarketPrices } from '../src/logic/market.js';
import { canMine } from '../src/logic/mining.js';
import { TILE_TIN_ORE, TILE_IRON_ORE } from '../src/logic/worldgen.js';

test('turunan perunggu dan besi: furnace, resep, guide book, harga, dan rantai tier tidak buntu', () => {
  expect(validateGridRecipes(GRID_RECIPES, ITEMS)).toEqual([]);
  expect(validateMarketPrices(ITEMS)).toEqual([]);

  const ironSmelt = FURNACE_RECIPES.find((r) => r.id === 'iron_ingot');
  expect(ironSmelt).toBeTruthy();
  expect(ironSmelt.inputItemId).toBe('iron_ore');
  expect(ironSmelt.outputItemId).toBe('iron_ingot');

  expect(TOOLS.pickaxe_bronze.tier).toBe(2);
  expect(TOOLS.pickaxe_bronze.power).toBe(2.4);
  expect(TOOLS.pickaxe_iron.tier).toBe(3);
  expect(TOOLS.pickaxe_iron.power).toBe(3.0);

  expect(canMine(TILE_TIN_ORE, TOOLS.pickaxe_wood)).toBe(true);
  expect(canMine(TILE_IRON_ORE, TOOLS.pickaxe_bronze)).toBe(true);
  expect(ITEMS.sword_bronze.damage).toBe(14);
  expect(ITEMS.sword_iron.damage).toBe(18);
});
