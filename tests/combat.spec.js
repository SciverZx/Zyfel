import { test, expect } from '@playwright/test';
import {
  createHealth,
  isDead,
  calculateDamage,
  canTakeDamage,
  applyDamage,
  heal,
  stepRegen,
  getKnockback,
  isBlinkVisible,
  getHpRatio,
  getHpLevel,
  getAttackDamage,
} from '../src/logic/combat.js';
import { ITEMS } from '../src/data/items.js';
import { HAND_DAMAGE } from '../src/config.js';

test('combat: createHealth dan isDead awal benar', () => {
  const h = createHealth(100);
  expect(h).toEqual({
    hp: 100,
    max: 100,
    invulnUntilMs: 0,
    lastDamageMs: -Infinity,
    regenCarry: 0,
  });
  expect(isDead(h)).toBe(false);
  expect(isDead({ ...h, hp: 0 })).toBe(true);
});

test('combat: calculateDamage mengurangi defense, min 1, dan menolak input invalid', () => {
  expect(calculateDamage(10, 0)).toBe(10);
  expect(calculateDamage(10, 3)).toBe(7);
  expect(calculateDamage(10.8, 3.2)).toBe(7);
  expect(calculateDamage(2, 10)).toBe(1);
  expect(calculateDamage(0.5, 0)).toBe(1);

  expect(calculateDamage(0, 0)).toBe(0);
  expect(calculateDamage(-5, 0)).toBe(0);
  expect(calculateDamage(NaN, 0)).toBe(0);
  expect(calculateDamage(undefined, 0)).toBe(0);
  expect(calculateDamage(Infinity, 0)).toBe(0);
});

test('combat: applyDamage immutable, invuln, batas dealt, killed, dan regenCarry reset', () => {
  const initial = { ...createHealth(100), regenCarry: 0.75 };
  const snapshot = { ...initial };

  for (const bad of [0, -10, NaN, undefined, Infinity]) {
    const r = applyDamage(initial, bad, 1000, { invulnMs: 800 });
    expect(r.blocked).toBe(true);
    expect(r.dealt).toBe(0);
    expect(r.killed).toBe(false);
    expect(r.health).toBe(initial);
  }

  const r1 = applyDamage(initial, 30, 1000, { invulnMs: 800 });
  expect(r1.blocked).toBe(false);
  expect(r1.dealt).toBe(30);
  expect(r1.killed).toBe(false);
  expect(r1.health.hp).toBe(70);
  expect(r1.health.lastDamageMs).toBe(1000);
  expect(r1.health.invulnUntilMs).toBe(1800);
  expect(r1.health.regenCarry).toBe(0);
  expect(initial).toEqual(snapshot);

  expect(canTakeDamage(r1.health, 1799)).toBe(false);
  const rBlocked = applyDamage(r1.health, 10, 1799, { invulnMs: 800 });
  expect(rBlocked.blocked).toBe(true);
  expect(rBlocked.health).toBe(r1.health);

  expect(canTakeDamage(r1.health, 1800)).toBe(true);
  const rKill = applyDamage(r1.health, 999, 1800, { invulnMs: 800 });
  expect(rKill.blocked).toBe(false);
  expect(rKill.dealt).toBe(70);
  expect(rKill.killed).toBe(true);
  expect(rKill.health.hp).toBe(0);

  const rAfterDead = applyDamage(rKill.health, 10, 5000, { invulnMs: 800 });
  expect(rAfterDead.blocked).toBe(true);
});

test('combat: heal dibatasi max, abaikan invalid, tidak menghidupkan yang mati', () => {
  const h = { ...createHealth(100), hp: 80 };
  expect(heal(h, 10).hp).toBe(90);
  expect(heal(h, 50).hp).toBe(100);
  expect(heal(h, 0)).toBe(h);
  expect(heal(h, -5)).toBe(h);
  expect(heal(h, NaN)).toBe(h);
  expect(heal(h, undefined)).toBe(h);

  const dead = { ...createHealth(100), hp: 0 };
  expect(heal(dead, 50)).toBe(dead);
});

test('combat: stepRegen delay, akumulasi pecahan, max, mati, perSec 0, dan clamp dtSec', () => {
  const damaged = { ...createHealth(100), hp: 90, lastDamageMs: 1000 };

  expect(stepRegen(damaged, 6999, 0.25, { delayMs: 6000, perSec: 2 })).toBe(damaged);

  const s1 = stepRegen(damaged, 7000, 0.25, { delayMs: 6000, perSec: 2 });
  expect(s1.hp).toBe(90);
  expect(s1.regenCarry).toBeCloseTo(0.5);

  const s2 = stepRegen(s1, 7250, 0.25, { delayMs: 6000, perSec: 2 });
  expect(s2.hp).toBe(91);
  expect(s2.regenCarry).toBeCloseTo(0);

  const nearMax = { ...createHealth(100), hp: 99, lastDamageMs: 0 };
  const sMax = stepRegen(nearMax, 10000, 10, { delayMs: 6000, perSec: 20 });
  expect(sMax.hp).toBe(100);
  expect(sMax.regenCarry).toBe(0);

  const dead = { ...createHealth(100), hp: 0, lastDamageMs: 0 };
  expect(stepRegen(dead, 20000, 0.25, { delayMs: 6000, perSec: 2 })).toBe(dead);

  expect(stepRegen(damaged, 20000, 0.25, { delayMs: 6000, perSec: 0 })).toBe(damaged);

  const sClamp = stepRegen(damaged, 20000, 100, { delayMs: 6000, perSec: 10 });
  expect(sClamp.hp).toBe(92);
  expect(sClamp.regenCarry).toBeCloseTo(0.5);
});

test('combat: getKnockback menjauh dari sumber dan fallbackDir saat selisih 0', () => {
  expect(getKnockback({ sourceX: 50, targetX: 100, speedX: 160, speedY: 180 })).toEqual({ vx: 160, vy: -180 });
  expect(getKnockback({ sourceX: 150, targetX: 100, speedX: 160, speedY: 180 })).toEqual({ vx: -160, vy: -180 });
  expect(getKnockback({ sourceX: 100, targetX: 100, speedX: 160, speedY: 180, fallbackDir: 1 })).toEqual({ vx: 160, vy: -180 });
  expect(getKnockback({ sourceX: 100, targetX: 100, speedX: 160, speedY: 180, fallbackDir: -1 })).toEqual({ vx: -160, vy: -180 });
});

test('combat: isBlinkVisible selalu true setelah invuln, bergantian selama invuln', () => {
  expect(isBlinkVisible(1000, 1000, 80)).toBe(true);
  expect(isBlinkVisible(1200, 1000, 80)).toBe(true);
  const a = isBlinkVisible(100, 1000, 80);
  const b = isBlinkVisible(180, 1000, 80);
  const c = isBlinkVisible(260, 1000, 80);
  expect(a).not.toBe(b);
  expect(a).toBe(c);
});

test('combat: getHpRatio dan getHpLevel di batas 0.5, 0.25, dan 0', () => {
  expect(getHpRatio(createHealth(100))).toBe(1);
  expect(getHpRatio({ hp: 50, max: 100 })).toBe(0.5);
  expect(getHpRatio({ hp: 25, max: 100 })).toBe(0.25);
  expect(getHpRatio({ hp: 0, max: 100 })).toBe(0);
  expect(getHpRatio({ hp: 0, max: 0 })).toBe(0);

  expect(getHpLevel(0.51)).toBe('high');
  expect(getHpLevel(0.5)).toBe('mid');
  expect(getHpLevel(0.26)).toBe('mid');
  expect(getHpLevel(0.25)).toBe('low');
  expect(getHpLevel(0)).toBe('low');
});

test('combat: getAttackDamage sesuai items.js dan fallback ke handDamage', () => {
  expect(getAttackDamage('sword_copper', ITEMS, HAND_DAMAGE)).toBe(12);
  expect(getAttackDamage('sword_wood', ITEMS, HAND_DAMAGE)).toBe(6);
  expect(getAttackDamage('pickaxe_copper', ITEMS, HAND_DAMAGE)).toBe(4);
  expect(getAttackDamage('pickaxe_wood', ITEMS, HAND_DAMAGE)).toBe(3);
  expect(getAttackDamage('axe', ITEMS, HAND_DAMAGE)).toBe(4);
  expect(getAttackDamage('hoe', ITEMS, HAND_DAMAGE)).toBe(2);

  expect(getAttackDamage('dirt', ITEMS, HAND_DAMAGE)).toBe(HAND_DAMAGE);
  expect(getAttackDamage(null, ITEMS, HAND_DAMAGE)).toBe(HAND_DAMAGE);
  expect(getAttackDamage('tidak_ada', ITEMS, HAND_DAMAGE)).toBe(HAND_DAMAGE);
});

test('data E1: tool/weapon punya damage bulat > 0; item lain tidak punya damage', () => {
  for (const item of Object.values(ITEMS)) {
    if (item.heldStyle === 'tool' || item.heldStyle === 'weapon') {
      expect(Number.isInteger(item.damage)).toBe(true);
      expect(item.damage).toBeGreaterThan(0);
    } else {
      expect(item.damage).toBeUndefined();
    }
  }
});
