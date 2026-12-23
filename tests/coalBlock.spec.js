import { test, expect } from '@playwright/test';
import { TILES } from '../src/data/tiles.js';
import { ITEMS } from '../src/data/items.js';
import { getFuelBurnTime } from '../src/logic/furnace.js';
import { MARKET_PRICES } from '../src/logic/market.js';

test('coal_block: blok solid, bahan bakar furnace 4x coal (320s), jual 18', () => {
  expect(TILES.coal_block.solid).toBe(true);
  expect(ITEMS.coal_block.placesTile).toBe(TILES.coal_block.id);
  expect(getFuelBurnTime('coal_block')).toBe(320);
  expect(MARKET_PRICES.coal_block.sell).toBe(18);
});
