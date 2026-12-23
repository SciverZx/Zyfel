import assert from 'node:assert/strict';
import { TILES } from '../src/data/tiles.js';
import { TOOLS } from '../src/data/tools.js';
import { ITEMS } from '../src/data/items.js';
import { GRID_RECIPES } from '../src/data/gridRecipes.js';
import { MAP_COLORS } from '../src/config.js';
import { getTileMapColor } from '../src/logic/map.js';
import { validateGridRecipes } from '../src/logic/craftingGrid.js';
import { MARKET_PRICES, validateMarketPrices } from '../src/logic/market.js';
import { getMeleeDamageMultiplier } from '../src/logic/accessories.js';
import {
  createDrillCharge,
  consumeDrillCharge,
  rechargeDrillWithCoal,
  getEffectiveDrillPower,
} from '../src/logic/drill.js';
import { canFireGrapple, findGrappleTarget } from '../src/logic/grapplingHook.js';

export function runEndgameItemsTests() {
  assert.deepEqual(validateGridRecipes(GRID_RECIPES, ITEMS), []);
  assert.deepEqual(validateMarketPrices(ITEMS), []);

  for (const id of ['damage_pendant', 'red_lantern', 'drill_diamond', 'grappling_hook']) {
    assert.ok(GRID_RECIPES.some((r) => r.output.itemId === id), `missing recipe ${id}`);
  }

  assert.equal(MARKET_PRICES.damage_pendant.sell, 220);
  assert.equal(MARKET_PRICES.red_lantern.sell, 95);
  assert.equal(MARKET_PRICES.drill_diamond.sell, 312);
  assert.equal(MARKET_PRICES.grappling_hook.sell, 320);

  // damage_pendant
  assert.equal(ITEMS.damage_pendant.equipSlot, 'accessory');
  assert.equal(getMeleeDamageMultiplier([]), 1);
  assert.equal(getMeleeDamageMultiplier(['damage_pendant']), 1.25);

  // red_lantern
  assert.equal(TILES.red_lantern.id, 26);
  assert.equal(TILES.red_lantern.solid, false);
  assert.equal(TILES.red_lantern.safeRadiusTiles, 7);
  assert.equal(getTileMapColor(26, 50, 40), MAP_COLORS.redLantern);

  // drill_diamond
  assert.equal(TOOLS.drill_diamond.tier, 5);
  assert.equal(TOOLS.drill_diamond.power, 7.0);
  let drill = createDrillCharge(100);
  assert.equal(getEffectiveDrillPower(TOOLS.drill_diamond, drill), 7.0);
  const drained = consumeDrillCharge(drill, 100);
  assert.equal(drained.ok, true);
  drill = drained.state;
  assert.equal(drill.charge, 0);
  assert.equal(getEffectiveDrillPower(TOOLS.drill_diamond, drill), 0);
  const recharged = rechargeDrillWithCoal(drill, 2, 25);
  assert.equal(recharged.usedCoal, 2);
  assert.equal(recharged.gained, 50);
  assert.equal(recharged.state.charge, 50);
  assert.equal(getEffectiveDrillPower(TOOLS.drill_diamond, recharged.state), 7.0);

  // grappling_hook existing logic sanity check
  assert.equal(canFireGrapple(-1, 1000), true);
  assert.equal(canFireGrapple(1000, 1200), false);
  assert.equal(canFireGrapple(1000, 1600), true);
  const hit = findGrappleTarget({
    originTx: 0,
    originTy: 0,
    dirX: 1,
    dirY: 0,
    isSolidTile: (x, y) => x === 5 && y === 0,
  });
  assert.equal(hit.hit, true);
  assert.equal(hit.tx, 5);
}

const proc = globalThis.process;
if (proc && proc.argv?.[1]?.endsWith('endgameItems.spec.js')) {
  runEndgameItemsTests();
  console.log('endgameItems.spec.js: OK');
}
