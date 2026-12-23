import { test, expect } from '@playwright/test';
import { TILES } from '../src/data/tiles.js';
import { ITEMS } from '../src/data/items.js';
import { MARKET_PRICES } from '../src/logic/market.js';

test('gold_block: blok mewah solid & penyimpan nilai 280 koin', () => {
  expect(TILES.gold_block.solid).toBe(true);
  expect(ITEMS.gold_block.placesTile).toBe(TILES.gold_block.id);
  expect(MARKET_PRICES.gold_block.sell).toBe(280);
});
