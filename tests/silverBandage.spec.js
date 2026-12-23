import { test, expect } from '@playwright/test';
import { createHealth } from '../src/logic/combat.js';
import { applyConsumable } from '../src/logic/consumables.js';
import { MARKET_PRICES } from '../src/logic/market.js';

test('silver_bandage: heal +50 HP dan memicu bonus regen +2 HP/s selama 5 detik', () => {
  expect(MARKET_PRICES.silver_bandage.sell).toBe(20);
  const hurt = { ...createHealth(100), hp: 30 };
  const res = applyConsumable(hurt, 'silver_bandage', 1000);
  expect(res.consumed).toBe(true);
  expect(res.healed).toBe(50);
  expect(res.health.hp).toBe(80);
  expect(res.regenBonus).toEqual({ perSec: 2, untilMs: 6000 });
});
