import assert from 'node:assert/strict';
import { TILES } from '../src/data/tiles.js';
import { TOOLS } from '../src/data/tools.js';
import { ITEMS } from '../src/data/items.js';
import { GRID_RECIPES } from '../src/data/gridRecipes.js';
import { canMine } from '../src/logic/mining.js';
import { validateGridRecipes } from '../src/logic/craftingGrid.js';
import { MARKET_PRICES, validateMarketPrices } from '../src/logic/market.js';
import {
  MAP_COLORS,
  TITANIUM_MIN_DEPTH,
  TITANIUM_MAX_DEPTH,
} from '../src/config.js';
import { getTileMapColor } from '../src/logic/map.js';
import {
  TILE_TITANIUM_ORE,
  generateWorld,
  getSurfaceRows,
} from '../src/logic/worldgen.js';

export function runTitaniumOreTests() {
  assert.equal(TILES.titanium_ore.id, TILE_TITANIUM_ORE);

  assert.equal(TOOLS.pickaxe_diamond.tier, 5);
  assert.equal(TOOLS.pickaxe_diamond.power, 5.0);
  assert.equal(canMine(TILE_TITANIUM_ORE, TOOLS.pickaxe_silver), false);
  assert.equal(canMine(TILE_TITANIUM_ORE, TOOLS.pickaxe_diamond), true);

  assert.equal(getTileMapColor(TILE_TITANIUM_ORE, 90, 40), MAP_COLORS.titaniumOre);

  assert.deepEqual(validateGridRecipes(GRID_RECIPES, ITEMS), []);
  assert.deepEqual(validateMarketPrices(ITEMS), []);
  assert.equal(MARKET_PRICES.pickaxe_diamond.sell, 290);
  assert.equal(MARKET_PRICES.titanium_ore.sell, 75);
  assert.ok(GRID_RECIPES.some((r) => r.output.itemId === 'pickaxe_diamond'), 'missing recipe pickaxe_diamond');

  const w = 256;
  const h = 128;
  const seed = 1337;
  const surface = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);
  const gridRepeat = generateWorld(seed, w, h);

  let titaniumCount = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      assert.equal(grid[y][x], gridRepeat[y][x]);
      if (grid[y][x] === TILE_TITANIUM_ORE) {
        titaniumCount += 1;
        const dy = y - surface[x];
        assert.ok(dy >= TITANIUM_MIN_DEPTH && dy <= TITANIUM_MAX_DEPTH, `titanium dy out of range: ${dy}`);
        assert.ok(y <= h - 3);
      }
    }
  }
  assert.ok(titaniumCount > 0, 'titanium_ore must spawn');
  return { titaniumCount };
}

const proc = globalThis.process;
if (proc && proc.argv?.[1]?.endsWith('titaniumOre.spec.js')) {
  const c = runTitaniumOreTests();
  console.log(`titaniumOre.spec.js: OK (titanium=${c.titaniumCount})`);
}
