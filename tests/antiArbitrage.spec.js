import assert from 'node:assert/strict';
import { ITEMS } from '../src/data/items.js';
import { GRID_RECIPES } from '../src/data/gridRecipes.js';
import { FURNACE_FUELS, FURNACE_RECIPES } from '../src/data/furnaceRecipes.js';
import {
  MARKET_MAX_MULT,
  MARKET_PRICES,
  ZYFEL_CORE_PRICE,
  createMarketState,
  getBuyPrice,
  getSellPrice,
  validateMarketPrices,
} from '../src/logic/market.js';

const MAX_VALUE_RATIO = 1.25;
const EPS = 1e-9;

function recipeIngredientCounts(recipe) {
  const counts = {};
  for (const row of recipe.pattern) {
    for (const ch of row) {
      if (ch === '.') continue;
      const itemId = recipe.legend[ch];
      counts[itemId] = (counts[itemId] || 0) + 1;
    }
  }
  return counts;
}

export function runAntiArbitrageTests() {
  assert.deepEqual(validateMarketPrices(ITEMS), [], 'MARKET_PRICES tidak valid');
  assert.equal(ZYFEL_CORE_PRICE, 3000, 'ZYFEL_CORE_PRICE harus tetap 3000');

  // 1. Tidak ada celah beli -> jual langsung pada pengali maksimum maupun bonus merchant_ring (+15%)
  const maxState = createMarketState(0);
  for (const [id, entry] of Object.entries(MARKET_PRICES)) {
    if (entry.buy === null) continue;
    const buy = getBuyPrice(maxState, id);
    assert.ok(buy > 0, `buy price invalid for ${id}`);
    if (entry.sell !== null) {
      const highState = createMarketState(0, { [id]: MARKET_MAX_MULT });
      const maxSell = getSellPrice(highState, id);
      assert.ok(buy > maxSell, `direct arbitrage on ${id}: buy=${buy} <= maxSell=${maxSell}`);
      const ringSell = Math.round(entry.sell * 1.15);
      assert.ok(buy > ringSell, `merchant_ring arbitrage on ${id}: buy=${buy} <= ringSell=${ringSell}`);
    }
  }

  // 2. Semua resep grid memiliki rasio nilai jual / biaya bahan <= 1.25 (pengecualian pembulatan +1 koin pada sword_wood)
  //    dan tidak ada loop beli semua bahan -> craft -> jual
  for (const recipe of GRID_RECIPES) {
    const counts = recipeIngredientCounts(recipe);
    let sellCost = 0;
    let buyCost = 0;
    let allBuyable = true;

    for (const [itemId, qty] of Object.entries(counts)) {
      const entry = MARKET_PRICES[itemId];
      assert.ok(entry && entry.sell !== null, `ingredient ${itemId} in ${recipe.id} must have sell price`);
      sellCost += entry.sell * qty;
      if (entry.buy === null) {
        allBuyable = false;
      } else {
        buyCost += entry.buy * qty;
      }
    }

    const outEntry = MARKET_PRICES[recipe.output.itemId];
    assert.ok(outEntry && outEntry.sell !== null, `output ${recipe.output.itemId} in ${recipe.id} must have sell price`);
    const outValue = outEntry.sell * recipe.output.count;
    const margin = outValue - sellCost;
    const ratio = outValue / sellCost;

    if (allBuyable) {
      const maxOut = Math.max(1, Math.round(outEntry.sell * MARKET_MAX_MULT)) * recipe.output.count;
      assert.ok(buyCost > maxOut, `buy->craft->sell arbitrage in ${recipe.id}: buyCost=${buyCost} <= maxOut=${maxOut}`);
    }

    if (ratio > MAX_VALUE_RATIO + EPS) {
      assert.ok(
        recipe.id === 'sword_wood' && margin <= 1,
        `recipe ${recipe.id} ratio too high: ${ratio.toFixed(2)} (cost=${sellCost}, out=${outValue})`
      );
    }
  }

  // 3. Semua resep furnace memiliki rasio nilai jual / (input + bahan bakar termurah) <= 1.25
  //    dan tidak ada loop beli -> lebur -> jual
  const cheapestFuelCostPerSec = Math.min(
    ...Object.entries(FURNACE_FUELS).map(([itemId, fuel]) => {
      const sell = MARKET_PRICES[itemId]?.sell;
      assert.ok(sell > 0, `fuel ${itemId} must have positive sell price`);
      return sell / fuel.burnTimeSec;
    })
  );

  for (const recipe of FURNACE_RECIPES) {
    const inEntry = MARKET_PRICES[recipe.inputItemId];
    const outEntry = MARKET_PRICES[recipe.outputItemId];
    assert.ok(inEntry && inEntry.sell !== null, `furnace input ${recipe.inputItemId} must have sell price`);
    assert.ok(outEntry && outEntry.sell !== null, `furnace output ${recipe.outputItemId} must have sell price`);

    const totalCost = inEntry.sell + cheapestFuelCostPerSec * recipe.cookTimeSec;
    const outValue = outEntry.sell * recipe.outputCount;
    const ratio = outValue / totalCost;
    assert.ok(
      ratio <= MAX_VALUE_RATIO + EPS,
      `furnace recipe ${recipe.id} ratio too high: ${ratio.toFixed(2)} (cost=${totalCost.toFixed(2)}, out=${outValue})`
    );

    if (inEntry.buy !== null) {
      const maxOut = Math.max(1, Math.round(outEntry.sell * MARKET_MAX_MULT)) * recipe.outputCount;
      assert.ok(
        inEntry.buy > maxOut,
        `buy->smelt->sell arbitrage in ${recipe.id}: buy=${inEntry.buy} <= maxOut=${maxOut}`
      );
    }
  }
}

const proc = globalThis.process;
if (proc && proc.argv?.[1]?.endsWith('antiArbitrage.spec.js')) {
  runAntiArbitrageTests();
  console.log(`antiArbitrage.spec.js: OK (grid=${GRID_RECIPES.length}, furnace=${FURNACE_RECIPES.length})`);
}
