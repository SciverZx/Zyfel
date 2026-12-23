import { test, expect } from '@playwright/test';
import { createHealth } from '../src/logic/combat.js';
import { isConsumable, applyConsumable } from '../src/logic/consumables.js';
import { MARKET_PRICES } from '../src/logic/market.js';

test('golden_carrot: heal penuh +100 HP & bernilai jual 260 koin', () => {
  expect(isConsumable('golden_carrot')).toBe(true);
  expect(MARKET_PRICES.golden_carrot.sell).toBe(260);

  const hurt = { ...createHealth(100), hp: 12 };
  const res = applyConsumable(hurt, 'golden_carrot');
  expect(res.consumed).toBe(true);
  expect(res.healed).toBe(88);
  expect(res.health.hp).toBe(100);
});
