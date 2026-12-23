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
  SULFUR_MIN_DEPTH,
  SULFUR_MAX_DEPTH,
  QUARTZ_MIN_DEPTH,
  QUARTZ_MAX_DEPTH,
} from '../src/config.js';
import { getTileMapColor } from '../src/logic/map.js';
import {
  TILE_SULFUR_ORE,
  TILE_QUARTZ_ORE,
  generateWorld,
  getSurfaceRows,
} from '../src/logic/worldgen.js';

export function runSulfurQuartzOreTests() {
  assert.equal(TILES.sulfur_ore.id, TILE_SULFUR_ORE);
  assert.equal(TILES.quartz_ore.id, TILE_QUARTZ_ORE);
  assert.equal(canMine(TILE_SULFUR_ORE, TOOLS.pickaxe_wood), false);
  assert.equal(canMine(TILE_SULFUR_ORE, TOOLS.pickaxe_copper), true);
  assert.equal(canMine(TILE_QUARTZ_ORE, TOOLS.pickaxe_wood), false);
  assert.equal(canMine(TILE_QUARTZ_ORE, TOOLS.pickaxe_bronze), true);
  assert.equal(getTileMapColor(TILE_SULFUR_ORE, 50, 40), MAP_COLORS.sulfurOre);
  assert.equal(getTileMapColor(TILE_QUARTZ_ORE, 50, 40), MAP_COLORS.quartzOre);

  assert.deepEqual(validateGridRecipes(GRID_RECIPES, ITEMS), []);
  assert.deepEqual(validateMarketPrices(ITEMS), []);
  assert.equal(MARKET_PRICES.sulfur.sell, 12);
  assert.equal(MARKET_PRICES.quartz.sell, 14);
  for (const id of ['mining_bomb', 'fertilizer', 'quartz_block']) {
    assert.ok(GRID_RECIPES.some((r) => r.output.itemId === id), `missing recipe ${id}`);
  }

  const w = 256;
  const h = 128;
  const seed = 1337;
  const surface = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);
  const gridRepeat = generateWorld(seed, w, h);

  let sulfurCount = 0;
  let quartzCount = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      assert.equal(grid[y][x], gridRepeat[y][x]);
      const id = grid[y][x];
      if (id === TILE_SULFUR_ORE) {
        sulfurCount += 1;
        const dy = y - surface[x];
        assert.ok(dy >= SULFUR_MIN_DEPTH && dy <= SULFUR_MAX_DEPTH, `sulfur dy out of range: ${dy}`);
        assert.ok(y <= h - 3);
      } else if (id === TILE_QUARTZ_ORE) {
        quartzCount += 1;
        const dy = y - surface[x];
        assert.ok(dy >= QUARTZ_MIN_DEPTH && dy <= QUARTZ_MAX_DEPTH, `quartz dy out of range: ${dy}`);
        assert.ok(y <= h - 3);
      }
    }
  }
  assert.ok(sulfurCount > 0, 'sulfur_ore must spawn');
  assert.ok(quartzCount > 0, 'quartz_ore must spawn');
  return { sulfurCount, quartzCount };
}

const proc = globalThis.process;
if (proc && proc.argv?.[1]?.endsWith('sulfurQuartzOre.spec.js')) {
  const counts = runSulfurQuartzOreTests();
  console.log(`sulfurQuartzOre.spec.js: OK (sulfur=${counts.sulfurCount}, quartz=${counts.quartzCount})`);
}
