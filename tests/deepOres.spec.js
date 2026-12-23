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
  SILVER_MIN_DEPTH,
  SILVER_MAX_DEPTH,
  GOLD_MIN_DEPTH,
  GOLD_MAX_DEPTH,
  LAPIS_MIN_DEPTH,
  LAPIS_MAX_DEPTH,
} from '../src/config.js';
import { getTileMapColor } from '../src/logic/map.js';
import {
  TILE_SILVER_ORE,
  TILE_GOLD_ORE,
  TILE_LAPIS_ORE,
  generateWorld,
  getSurfaceRows,
} from '../src/logic/worldgen.js';

export function runDeepOresTests() {
  assert.equal(TILES.silver_ore.id, TILE_SILVER_ORE);
  assert.equal(TILES.gold_ore.id, TILE_GOLD_ORE);
  assert.equal(TILES.lapis_ore.id, TILE_LAPIS_ORE);

  assert.equal(canMine(TILE_SILVER_ORE, TOOLS.pickaxe_copper), false);
  assert.equal(canMine(TILE_SILVER_ORE, TOOLS.pickaxe_iron), true);
  assert.equal(canMine(TILE_GOLD_ORE, TOOLS.pickaxe_bronze), false);
  assert.equal(canMine(TILE_GOLD_ORE, TOOLS.pickaxe_iron), true);
  assert.equal(canMine(TILE_LAPIS_ORE, TOOLS.pickaxe_copper), false);
  assert.equal(canMine(TILE_LAPIS_ORE, TOOLS.pickaxe_iron), true);

  assert.equal(getTileMapColor(TILE_SILVER_ORE, 50, 50), MAP_COLORS.silverOre);
  assert.equal(getTileMapColor(TILE_GOLD_ORE, 50, 50), MAP_COLORS.goldOre);
  assert.equal(getTileMapColor(TILE_LAPIS_ORE, 50, 50), MAP_COLORS.lapisOre);

  assert.deepEqual(validateGridRecipes(GRID_RECIPES, ITEMS), []);
  assert.deepEqual(validateMarketPrices(ITEMS), []);
  assert.equal(MARKET_PRICES.silver_ore.sell, 24);
  assert.equal(MARKET_PRICES.gold_ore.sell, 32);
  assert.equal(MARKET_PRICES.lapis.sell, 14);
  for (const id of ['silver_bandage', 'golden_carrot', 'gold_block', 'merchant_ring', 'regen_charm']) {
    assert.ok(GRID_RECIPES.some((r) => r.output.itemId === id), `missing recipe ${id}`);
  }

  const w = 256;
  const h = 128;
  const seed = 1337;
  const surface = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);
  const gridRepeat = generateWorld(seed, w, h);

  let silverCount = 0;
  let goldCount = 0;
  let lapisCount = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      assert.equal(grid[y][x], gridRepeat[y][x]);
      const id = grid[y][x];
      if (id === TILE_SILVER_ORE) {
        silverCount += 1;
        const dy = y - surface[x];
        assert.ok(dy >= SILVER_MIN_DEPTH && dy <= SILVER_MAX_DEPTH, `silver dy out of range: ${dy}`);
        assert.ok(y <= h - 3);
      } else if (id === TILE_GOLD_ORE) {
        goldCount += 1;
        const dy = y - surface[x];
        assert.ok(dy >= GOLD_MIN_DEPTH && dy <= GOLD_MAX_DEPTH, `gold dy out of range: ${dy}`);
        assert.ok(y <= h - 3);
      } else if (id === TILE_LAPIS_ORE) {
        lapisCount += 1;
        const dy = y - surface[x];
        assert.ok(dy >= LAPIS_MIN_DEPTH && dy <= LAPIS_MAX_DEPTH, `lapis dy out of range: ${dy}`);
        assert.ok(y <= h - 3);
      }
    }
  }
  assert.ok(silverCount > 0, 'silver_ore must spawn');
  assert.ok(goldCount > 0, 'gold_ore must spawn');
  assert.ok(lapisCount > 0, 'lapis_ore must spawn');
  return { silverCount, goldCount, lapisCount };
}

const proc = globalThis.process;
if (proc && proc.argv?.[1]?.endsWith('deepOres.spec.js')) {
  const c = runDeepOresTests();
  console.log(`deepOres.spec.js: OK (silver=${c.silverCount}, gold=${c.goldCount}, lapis=${c.lapisCount})`);
}
