import assert from 'node:assert/strict';
import { TILES } from '../src/data/tiles.js';
import { TOOLS } from '../src/data/tools.js';
import { ITEMS } from '../src/data/items.js';
import { GRID_RECIPES } from '../src/data/gridRecipes.js';
import { canMine } from '../src/logic/mining.js';
import { getAttackDamage } from '../src/logic/combat.js';
import { validateGridRecipes } from '../src/logic/craftingGrid.js';
import { MARKET_PRICES, validateMarketPrices } from '../src/logic/market.js';
import {
  MAP_COLORS,
  RUBY_MIN_DEPTH,
  RUBY_MAX_DEPTH,
  DIAMOND_MIN_DEPTH,
  DIAMOND_MAX_DEPTH,
} from '../src/config.js';
import { getTileMapColor } from '../src/logic/map.js';
import {
  TILE_RUBY_ORE,
  TILE_DIAMOND_ORE,
  generateWorld,
  getSurfaceRows,
} from '../src/logic/worldgen.js';

export function runVeryDeepOresTests() {
  assert.equal(TILES.ruby_ore.id, TILE_RUBY_ORE);
  assert.equal(TILES.diamond_ore.id, TILE_DIAMOND_ORE);

  assert.equal(TOOLS.pickaxe_silver.tier, 4);
  assert.equal(TOOLS.pickaxe_silver.power, 3.8);
  assert.equal(canMine(TILE_RUBY_ORE, TOOLS.pickaxe_iron), false);
  assert.equal(canMine(TILE_RUBY_ORE, TOOLS.pickaxe_silver), true);
  assert.equal(canMine(TILE_DIAMOND_ORE, TOOLS.pickaxe_iron), false);
  assert.equal(canMine(TILE_DIAMOND_ORE, TOOLS.pickaxe_silver), true);

  assert.equal(getAttackDamage('sword_silver', ITEMS, 1), 16);
  assert.equal(getAttackDamage('sword_silver', ITEMS, 1, 'slime'), 16);
  assert.equal(getAttackDamage('sword_silver', ITEMS, 1, 'cave_bat'), 24);

  assert.equal(getTileMapColor(TILE_RUBY_ORE, 80, 40), MAP_COLORS.rubyOre);
  assert.equal(getTileMapColor(TILE_DIAMOND_ORE, 80, 40), MAP_COLORS.diamondOre);

  assert.deepEqual(validateGridRecipes(GRID_RECIPES, ITEMS), []);
  assert.deepEqual(validateMarketPrices(ITEMS), []);
  assert.equal(MARKET_PRICES.pickaxe_silver.sell, 130);
  assert.equal(MARKET_PRICES.sword_silver.sell, 120);
  assert.equal(MARKET_PRICES.ruby.sell, 50);
  assert.equal(MARKET_PRICES.diamond.sell, 70);
  for (const id of ['pickaxe_silver', 'sword_silver']) {
    assert.ok(GRID_RECIPES.some((r) => r.output.itemId === id), `missing recipe ${id}`);
  }

  const w = 256;
  const h = 128;
  const seed = 1337;
  const surface = getSurfaceRows(seed, w, h);
  const grid = generateWorld(seed, w, h);
  const gridRepeat = generateWorld(seed, w, h);

  let rubyCount = 0;
  let diamondCount = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      assert.equal(grid[y][x], gridRepeat[y][x]);
      const id = grid[y][x];
      if (id === TILE_RUBY_ORE) {
        rubyCount += 1;
        const dy = y - surface[x];
        assert.ok(dy >= RUBY_MIN_DEPTH && dy <= RUBY_MAX_DEPTH, `ruby dy out of range: ${dy}`);
        assert.ok(y <= h - 3);
      } else if (id === TILE_DIAMOND_ORE) {
        diamondCount += 1;
        const dy = y - surface[x];
        assert.ok(dy >= DIAMOND_MIN_DEPTH && dy <= DIAMOND_MAX_DEPTH, `diamond dy out of range: ${dy}`);
        assert.ok(y <= h - 3);
      }
    }
  }
  assert.ok(rubyCount > 0, 'ruby_ore must spawn');
  assert.ok(diamondCount > 0, 'diamond_ore must spawn');
  return { rubyCount, diamondCount };
}

const proc = globalThis.process;
if (proc && proc.argv?.[1]?.endsWith('veryDeepOres.spec.js')) {
  const c = runVeryDeepOresTests();
  console.log(`veryDeepOres.spec.js: OK (ruby=${c.rubyCount}, diamond=${c.diamondCount})`);
}
