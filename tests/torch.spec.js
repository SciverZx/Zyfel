import { test, expect } from '@playwright/test';
import { TILES } from '../src/data/tiles.js';
import { ITEMS } from '../src/data/items.js';
import { MARKET_PRICES } from '../src/logic/market.js';
import { getTileMapColor } from '../src/logic/map.js';

test('torch: non-solid, zona aman 4 tile, warna minimap kuning, dan harga jual 1', () => {
  expect(TILES.torch.solid).toBe(false);
  expect(TILES.torch.safeRadiusTiles).toBe(4);
  expect(ITEMS.torch.placesTile).toBe(TILES.torch.id);
  expect(MARKET_PRICES.torch.sell).toBe(1);
  expect(getTileMapColor(TILES.torch.id, 45, 40)).toBe('#f8d040');
});
