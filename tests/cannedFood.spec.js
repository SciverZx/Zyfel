import { test, expect } from '@playwright/test';
import { createHealth } from '../src/logic/combat.js';
import { isConsumable, canConsume, applyConsumable } from '../src/logic/consumables.js';
import { MARKET_PRICES } from '../src/logic/market.js';

test('canned_food: heal +40 HP instan dan tidak dikonsumsi saat HP penuh', () => {
  expect(isConsumable('canned_food')).toBe(true);
  expect(MARKET_PRICES.canned_food.sell).toBe(14);

  const full = createHealth(100);
  expect(canConsume(full, 'canned_food')).toBe(false);
  expect(applyConsumable(full, 'canned_food').consumed).toBe(false);

  const hurt = { ...createHealth(100), hp: 50 };
  const res = applyConsumable(hurt, 'canned_food');
  expect(res.consumed).toBe(true);
  expect(res.healed).toBe(40);
  expect(res.health.hp).toBe(90);

  const low = { ...createHealth(100), hp: 85 };
  const clamped = applyConsumable(low, 'canned_food');
  expect(clamped.healed).toBe(15);
  expect(clamped.health.hp).toBe(100);
});
