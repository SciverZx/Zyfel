import { test, expect } from '@playwright/test';
import { TILES } from '../src/data/tiles.js';
import { ITEMS } from '../src/data/items.js';
import { MARKET_PRICES } from '../src/logic/market.js';

test('quartz_block: blok hias solid & harga jual 24 koin', () => {
  expect(TILES.quartz_block.solid).toBe(true);
  expect(ITEMS.quartz_block.placesTile).toBe(TILES.quartz_block.id);
  expect(MARKET_PRICES.quartz_block.sell).toBe(24);
});
