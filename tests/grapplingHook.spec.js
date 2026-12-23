import { test, expect } from '@playwright/test';
import { MARKET_PRICES } from '../src/logic/market.js';
import {
  GRAPPLE_MAX_RANGE_TILES,
  GRAPPLE_COOLDOWN_MS,
  canFireGrapple,
  findGrappleTarget,
  getGrapplePullVelocity,
} from '../src/logic/grapplingHook.js';

test('grappling_hook: tarik lurus ke tile solid maks 8 tile dengan cooldown 0.6s', () => {
  expect(MARKET_PRICES.grappling_hook.sell).toBe(320);
  expect(GRAPPLE_MAX_RANGE_TILES).toBe(8);
  expect(GRAPPLE_COOLDOWN_MS).toBe(600);

  expect(canFireGrapple(-Infinity, 0)).toBe(true);
  expect(canFireGrapple(1000, 1599)).toBe(false);
  expect(canFireGrapple(1000, 1600)).toBe(true);

  const hit = findGrappleTarget({
    originTx: 0.5,
    originTy: 0.5,
    dirX: 1,
    dirY: 0,
    isSolidTile: (tx, ty) => tx === 5 && ty === 0,
  });
  expect(hit.hit).toBe(true);
  expect(hit.tx).toBe(5);
  expect(hit.ty).toBe(0);

  const outOfRange = findGrappleTarget({
    originTx: 0.5,
    originTy: 0.5,
    dirX: 1,
    dirY: 0,
    isSolidTile: (tx, ty) => tx === 10 && ty === 0,
  });
  expect(outOfRange.hit).toBe(false);

  const vel = getGrapplePullVelocity({
    originTx: 0,
    originTy: 0,
    targetTx: 3,
    targetTy: 4,
    speed: 10,
  });
  expect(vel.vx).toBeCloseTo(6);
  expect(vel.vy).toBeCloseTo(8);
});
