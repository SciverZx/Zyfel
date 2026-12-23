import { test, expect } from '@playwright/test';
import { TILES } from '../src/data/tiles.js';
import { ITEMS } from '../src/data/items.js';
import { MARKET_PRICES } from '../src/logic/market.js';

test('iron_fence: pagar pembatas non-solid & harga jual 6 koin', () => {
  expect(TILES.iron_fence.solid).toBe(false);
  expect(ITEMS.iron_fence.placesTile).toBe(TILES.iron_fence.id);
  expect(MARKET_PRICES.iron_fence.sell).toBe(6);
});
