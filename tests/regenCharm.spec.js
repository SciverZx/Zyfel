import { test, expect } from '@playwright/test';
import { createHealth, stepRegen } from '../src/logic/combat.js';
import { MARKET_PRICES } from '../src/logic/market.js';
import {
  BASE_REGEN_DELAY_MS,
  BASE_REGEN_PER_SEC,
  REGEN_CHARM_DELAY_MS,
  REGEN_CHARM_PER_SEC,
  getRegenConfig,
} from '../src/logic/accessories.js';

test('regen_charm: jeda regen 6s -> 3.5s dan laju 2 -> 3 HP/s', () => {
  expect(MARKET_PRICES.regen_charm.sell).toBe(120);
  expect(getRegenConfig([])).toEqual({
    delayMs: BASE_REGEN_DELAY_MS,
    perSec: BASE_REGEN_PER_SEC,
  });
  expect(getRegenConfig(['regen_charm'])).toEqual({
    delayMs: REGEN_CHARM_DELAY_MS,
    perSec: REGEN_CHARM_PER_SEC,
  });

  const hurt = { ...createHealth(100), hp: 50, lastDamageMs: 0 };
  const baseAt4s = stepRegen(hurt, 4000, 0.25, getRegenConfig([]));
  expect(baseAt4s.hp).toBe(50);

  let charmHealth = hurt;
  for (let i = 0; i < 4; i += 1) {
    charmHealth = stepRegen(charmHealth, 4000 + i * 250, 0.25, getRegenConfig(['regen_charm']));
  }
  expect(charmHealth.hp).toBe(53);
});
