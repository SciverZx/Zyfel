import { test, expect } from '@playwright/test';
import { MARKET_PRICES } from '../src/logic/market.js';
import {
  FERTILIZER_TIME_CUT_RATIO,
  canApplyFertilizer,
  applyFertilizer,
} from '../src/logic/fertilizer.js';

test('fertilizer: memangkas sisa waktu tumbuh -40%, 1x per tanaman', () => {
  expect(MARKET_PRICES.fertilizer.sell).toBe(10);
  expect(FERTILIZER_TIME_CUT_RATIO).toBe(0.4);

  const crop = { plantedAtMs: 0, growDurationMs: 10000, fertilized: false };
  expect(canApplyFertilizer(crop, 2000)).toBe(true);

  const first = applyFertilizer(crop, 2000);
  expect(first.applied).toBe(true);
  expect(first.savedMs).toBe(3200);
  expect(first.crop.growDurationMs).toBe(6800);
  expect(first.crop.fertilized).toBe(true);

  const second = applyFertilizer(first.crop, 3000);
  expect(second.applied).toBe(false);
  expect(second.savedMs).toBe(0);
  expect(second.crop).toBe(first.crop);

  const mature = { plantedAtMs: 0, growDurationMs: 10000, fertilized: false };
  expect(canApplyFertilizer(mature, 10000)).toBe(false);
  expect(applyFertilizer(mature, 10000).applied).toBe(false);
});
