import { test, expect } from '@playwright/test';
import { MARKET_PRICES } from '../src/logic/market.js';
import {
  MERCHANT_RING_SELL_BONUS,
  getMerchantSellPrice,
} from '../src/logic/accessories.js';

test('merchant_ring: +15% harga jual dan selalu di-clamp < harga beli', () => {
  expect(MARKET_PRICES.merchant_ring.sell).toBe(150);
  expect(MERCHANT_RING_SELL_BONUS).toBe(0.15);

  expect(getMerchantSellPrice(100, null, [])).toBe(100);
  expect(getMerchantSellPrice(100, null, ['merchant_ring'])).toBe(115);

  // Anti-arbitrage clamp: harga jual 9 -> +15% = 10, tapi buy = 10 -> clamp ke 9
  expect(getMerchantSellPrice(9, 10, ['merchant_ring'])).toBe(9);
  expect(getMerchantSellPrice(5, 10, ['merchant_ring'])).toBe(6);
  expect(getMerchantSellPrice(null, 10, ['merchant_ring'])).toBe(null);
});
