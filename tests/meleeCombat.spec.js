import { test, expect } from '@playwright/test';
import {
  getAimDirection,
  getAttackHitbox,
  rectsOverlap,
  createSwingHitTracker,
  startSwing,
  canHit,
  markHit,
  selectHits,
  getEnemyKnockback,
  formatDamageText,
  getAttackProfile,
} from '../src/logic/meleeCombat.js';
import { ITEMS } from '../src/data/items.js';
import { ENEMIES } from '../src/data/enemies.js';
import * as CONFIG from '../src/config.js';

test('meleeCombat: getAttackHitbox simetris kiri/kanan, terpusat vertikal, batas body + 8px', () => {
  const standBody = { x: 100, y: 200, w: 16, h: 51 };
  const right = getAttackHitbox({ bodyRect: standBody, facing: 1, reachPx: 48, hitHeightPx: 56 });
  const left = getAttackHitbox({ bodyRect: standBody, facing: -1, reachPx: 48, hitHeightPx: 56 });

  expect(right.x).toBe(116);
  expect(right.w).toBe(48);
  expect(right.h).toBe(56);
  expect(right.y).toBeCloseTo(200 + 51 / 2 - 56 / 2);

  expect(left.x).toBe(100 - 48);
  expect(left.w).toBe(48);
  expect(left.h).toBe(56);
  expect(left.y).toBe(right.y);

  const crouchBody = { x: 100, y: 223, w: 28, h: 28 };
  const crouchHit = getAttackHitbox({ bodyRect: crouchBody, facing: 1, reachPx: 48, hitHeightPx: 56 });
  expect(crouchHit.x).toBe(128);
  expect(crouchHit.w).toBe(48);
  expect(crouchHit.h).toBe(44);
  expect(crouchHit.y).toBe(crouchBody.y - 8);
  expect(crouchHit.y + crouchHit.h).toBe(crouchBody.y + crouchBody.h + 8);
});

test('meleeCombat: getAimDirection dan rotasi hitbox atas/bawah dengan ukuran sama', () => {
  const anchor = { anchorX: 108, anchorY: 225.5 };
  expect(getAimDirection({ ...anchor, targetX: 180, targetY: 230 })).toBe('right');
  expect(getAimDirection({ ...anchor, targetX: 40, targetY: 230 })).toBe('left');
  expect(getAimDirection({ ...anchor, targetX: 110, targetY: 120 })).toBe('up');
  expect(getAimDirection({ ...anchor, targetX: 110, targetY: 320 })).toBe('down');
  expect(getAimDirection({ ...anchor, targetX: NaN, targetY: NaN, fallbackFacing: -1 })).toBe('left');

  const body = { x: 100, y: 200, w: 16, h: 51 };
  const right = getAttackHitbox({ bodyRect: body, aimDir: 'right', reachPx: 48, hitHeightPx: 56 });
  const up = getAttackHitbox({ bodyRect: body, aimDir: 'up', reachPx: 48, hitHeightPx: 56 });
  const down = getAttackHitbox({ bodyRect: body, aimDir: 'down', reachPx: 48, hitHeightPx: 56 });

  expect(up.w).toBe(right.h);
  expect(up.h).toBe(right.w);
  expect(up.x).toBeCloseTo(108 - right.h / 2);
  expect(up.y).toBe(200 - 48);

  expect(down.w).toBe(right.h);
  expect(down.h).toBe(right.w);
  expect(down.x).toBeCloseTo(108 - right.h / 2);
  expect(down.y).toBe(251);
});

test('meleeCombat: rectsOverlap menangani sebagian, di dalam, terpisah, tepi, dan ukuran nol', () => {
  const base = { x: 10, y: 10, w: 20, h: 20 };
  expect(rectsOverlap(base, { x: 20, y: 20, w: 20, h: 20 })).toBe(true);
  expect(rectsOverlap(base, { x: 12, y: 12, w: 5, h: 5 })).toBe(true);
  expect(rectsOverlap(base, { x: 50, y: 50, w: 10, h: 10 })).toBe(false);
  expect(rectsOverlap(base, { x: 30, y: 10, w: 10, h: 20 })).toBe(false);
  expect(rectsOverlap(base, { x: 10, y: 30, w: 20, h: 10 })).toBe(false);
  expect(rectsOverlap(base, { x: 15, y: 15, w: 0, h: 10 })).toBe(false);
  expect(rectsOverlap({ x: 15, y: 15, w: 10, h: 0 }, base)).toBe(false);
});

test('meleeCombat: tracker satu hit per musuh per siklus ayunan', () => {
  const tracker = createSwingHitTracker();
  startSwing(tracker);
  expect(canHit(tracker, 1)).toBe(true);
  expect(canHit(tracker, 2)).toBe(true);

  markHit(tracker, 1);
  expect(canHit(tracker, 1)).toBe(false);
  expect(canHit(tracker, 2)).toBe(true);

  startSwing(tracker);
  expect(canHit(tracker, 1)).toBe(true);
  expect(canHit(tracker, 2)).toBe(true);
});

test('meleeCombat: selectHits filter hidup/overlap/tracker, urut terdekat, batas maxTargets', () => {
  const hitbox = { x: 100, y: 100, w: 50, h: 40 };
  const enemies = [
    { id: 1, alive: true, rect: { x: 140, y: 104, w: 32, h: 32 } },
    { id: 2, alive: true, rect: { x: 109, y: 104, w: 32, h: 32 } },
    { id: 3, alive: false, rect: { x: 109, y: 104, w: 32, h: 32 } },
    { id: 4, alive: true, rect: { x: 200, y: 104, w: 32, h: 32 } },
    { id: 5, alive: true, rect: { x: 120, y: 104, w: 32, h: 32 } },
    { id: 6, alive: true, rect: { x: 130, y: 104, w: 32, h: 32 } },
    { id: 7, alive: true, rect: { x: 109, y: 104, w: 32, h: 32 } },
  ];

  const tracker = createSwingHitTracker();
  startSwing(tracker);
  markHit(tracker, 7);

  const hits = selectHits({ hitbox, enemies, tracker, maxTargets: 3 });
  expect(hits.map((e) => e.id)).toEqual([2, 5, 6]);
  expect(canHit(tracker, 2)).toBe(true);

  expect(selectHits({ hitbox, enemies: [], tracker })).toEqual([]);
});

test('meleeCombat: getEnemyKnockback arah, fallbackDir, vy negatif, dan knockbackResist', () => {
  expect(
    getEnemyKnockback({ enemyX: 150, playerX: 100, speed: 200, speedY: 120, fallbackDir: -1 })
  ).toEqual({ vx: 200, vy: -120 });

  expect(
    getEnemyKnockback({ enemyX: 50, playerX: 100, speed: 200, speedY: 120, fallbackDir: 1 })
  ).toEqual({ vx: -200, vy: -120 });

  expect(
    getEnemyKnockback({ enemyX: 100, playerX: 100, speed: 200, speedY: 120, fallbackDir: -1 })
  ).toEqual({ vx: -200, vy: -120 });

  expect(
    getEnemyKnockback({ enemyX: 150, playerX: 100, speed: 200, speedY: 120, knockbackResist: 0 })
  ).toEqual({ vx: 0, vy: 0 });

  expect(
    getEnemyKnockback({ enemyX: 150, playerX: 100, speed: 200, speedY: 120, knockbackResist: 0.5 })
  ).toEqual({ vx: 100, vy: -60 });
});

test('meleeCombat: formatDamageText bulat, min 1, dan menolak input invalid', () => {
  expect(formatDamageText(12)).toBe('12');
  expect(formatDamageText(4.6)).toBe('5');
  expect(formatDamageText(0.2)).toBe('1');
  expect(formatDamageText(12, { crit: true })).toBe('12');

  expect(formatDamageText(0)).toBe('');
  expect(formatDamageText(-5)).toBe('');
  expect(formatDamageText(NaN)).toBe('');
  expect(formatDamageText(undefined)).toBe('');
});

test('meleeCombat: getAttackProfile sesuai items.js dan fallback ke tangan kosong', () => {
  for (const id of ['sword_copper', 'sword_wood', 'pickaxe_copper', 'pickaxe_wood', 'axe', 'hoe']) {
    const def = ITEMS[id];
    expect(getAttackProfile(id, ITEMS, CONFIG)).toEqual({
      damage: def.damage,
      reachPx: def.reachPx,
      hitHeightPx: def.hitHeightPx,
      knockback: def.knockback,
    });
  }

  const hand = {
    damage: CONFIG.HAND_DAMAGE,
    reachPx: CONFIG.HAND_REACH_PX,
    hitHeightPx: CONFIG.HAND_HIT_HEIGHT_PX,
    knockback: CONFIG.HAND_KNOCKBACK,
  };
  expect(getAttackProfile('dirt', ITEMS, CONFIG)).toEqual(hand);
  expect(getAttackProfile(null, ITEMS, CONFIG)).toEqual(hand);
  expect(getAttackProfile('tidak_ada', ITEMS, CONFIG)).toEqual(hand);
});

test('data E2: tool/weapon valid dan enemies.js valid', () => {
  for (const item of Object.values(ITEMS)) {
    if (item.heldStyle === 'tool' || item.heldStyle === 'weapon') {
      expect(item.damage).toBeGreaterThan(0);
      expect(item.reachPx).toBeGreaterThan(0);
      expect(item.hitHeightPx).toBeGreaterThan(0);
      expect(item.knockback).toBeGreaterThan(0);
    }
  }

  for (const enemy of Object.values(ENEMIES)) {
    expect(enemy.hp).toBeGreaterThan(0);
    expect(typeof enemy.texture).toBe('string');
    expect(enemy.texture.length).toBeGreaterThan(0);
  }
});
