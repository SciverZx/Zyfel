import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import {
  getSwingProgress,
  shouldSwing,
  getAnchor,
  getHeldTransform,
  validateAnchors,
  getFloatOffset,
  isFloatIdle,
  stepFloatWeight,
} from '../src/logic/heldItem.js';
import { ITEMS } from '../src/data/items.js';

const handAnchors = JSON.parse(
  fs.readFileSync(new URL('../src/data/handAnchors.json', import.meta.url), 'utf8')
);

test('heldItem: getSwingProgress mulai dari 0, loop setelah 1 siklus, tidak negatif', () => {
  expect(getSwingProgress(0, 0.4)).toBe(0);
  expect(getSwingProgress(-0.5, 0.4)).toBe(0);
  expect(getSwingProgress(0.2, 0.4)).toBeCloseTo(0.5);
  expect(getSwingProgress(0.4, 0.4)).toBeCloseTo(0);
  expect(getSwingProgress(0.5, 0.4)).toBeCloseTo(0.25);
  expect(getSwingProgress(0.1, 0)).toBe(0);
});

test('heldItem: getAnchor membaca data, fallback saat tidak ada, dan hidden terbaca', () => {
  const fb = { x: 10, y: 20, angle: -5 };
  expect(getAnchor(handAnchors, 'player', 10, fb)).toEqual({
    x: 20,
    y: 30,
    angle: -40,
    hidden: false,
  });
  expect(getAnchor(handAnchors, 'player', 14, fb).hidden).toBe(true);
  expect(getAnchor(handAnchors, 'player_crouch', 2, fb).hidden).toBe(true);
  expect(getAnchor(handAnchors, 'unknown_sheet', 0, fb)).toEqual({
    x: 10,
    y: 20,
    angle: -5,
    hidden: false,
  });
});

test('heldItem: getHeldTransform akurat dan simetris kiri/kanan', () => {
  const anchor = { x: 24, y: 32, angle: -20 };
  const grip = { x: 0.12, y: 0.88 };
  const frameLeft = 100;
  const frameTop = 200;
  const frameW = 32;

  const right = getHeldTransform({ frameLeft, frameTop, frameW, anchor, facing: 1, grip });
  const left = getHeldTransform({ frameLeft, frameTop, frameW, anchor, facing: -1, grip });

  expect(right.x).toBe(frameLeft + 24);
  expect(right.y).toBe(frameTop + 32);
  expect(right.angleDeg).toBe(-20);
  expect(right.flipX).toBe(false);
  expect(right.originX).toBeCloseTo(0.12);
  expect(right.originY).toBeCloseTo(0.88);

  expect(left.x).toBe(frameLeft + (frameW - 24));
  expect(left.y).toBe(right.y);
  expect(left.angleDeg).toBe(20);
  expect(left.flipX).toBe(true);
  expect(left.originX).toBeCloseTo(1 - 0.12);
  expect(left.originY).toBeCloseTo(0.88);

  // Simetri terhadap garis tengah frame
  const midX = frameLeft + frameW / 2;
  expect((right.x + left.x) / 2).toBeCloseTo(midX);
});

test('heldItem: validateAnchors lolos untuk handAnchors.json asli dan menangkap error', () => {
  const counts = { player: 15, player_crouch: 8 };
  expect(validateAnchors(handAnchors, counts)).toEqual([]);

  const bad = {
    player: {
      99: { x: 40, y: -2, angle: 'bukan_angka' },
    },
  };
  const errs = validateAnchors(bad, counts);
  expect(errs.length).toBeGreaterThanOrEqual(4);
});

test('heldItem: shouldSwing hanya true untuk tool/weapon saat aksi dunia valid', () => {
  expect(shouldSwing({ style: 'tool', leftDown: true, overUI: false, panelOpen: false, holdingItem: false })).toBe(true);
  expect(shouldSwing({ style: 'weapon', leftDown: true, overUI: false, panelOpen: false, holdingItem: false })).toBe(true);

  expect(shouldSwing({ style: 'block', leftDown: true, overUI: false, panelOpen: false, holdingItem: false })).toBe(false);
  expect(shouldSwing({ style: 'item', leftDown: true, overUI: false, panelOpen: false, holdingItem: false })).toBe(false);
  expect(shouldSwing({ style: 'tool', leftDown: false, overUI: false, panelOpen: false, holdingItem: false })).toBe(false);
  expect(shouldSwing({ style: 'tool', leftDown: true, overUI: true, panelOpen: false, holdingItem: false })).toBe(false);
  expect(shouldSwing({ style: 'tool', leftDown: true, overUI: false, panelOpen: true, holdingItem: false })).toBe(false);
  expect(shouldSwing({ style: 'tool', leftDown: true, overUI: false, panelOpen: false, holdingItem: true })).toBe(false);
});

test('heldItem: getFloatOffset periodik dengan fase dy dan dAngle benar', () => {
  expect(getFloatOffset(0, 2, 0, 3)).toEqual({ dy: 0, dAngle: 0 });
  const t0 = getFloatOffset(0, 2, 1.8, 3);
  expect(t0.dy).toBeCloseTo(0);
  expect(t0.dAngle).toBeCloseTo(3);

  const tQuarter = getFloatOffset(1.8 * 0.25, 2, 1.8, 3);
  expect(tQuarter.dy).toBeCloseTo(2);
  expect(tQuarter.dAngle).toBeCloseTo(0);

  const tHalf = getFloatOffset(1.8 * 0.5, 2, 1.8, 3);
  expect(tHalf.dy).toBeCloseTo(0);
  expect(tHalf.dAngle).toBeCloseTo(-3);

  const tFull = getFloatOffset(1.8, 2, 1.8, 3);
  expect(tFull.dy).toBeCloseTo(t0.dy);
  expect(tFull.dAngle).toBeCloseTo(t0.dAngle);
});

test('heldItem: isFloatIdle hanya true saat diam di tanah tanpa aksi', () => {
  expect(isFloatIdle({ onGround: true, speedX: 0, swinging: false, poking: false, jumpAnimActive: false })).toBe(true);
  expect(isFloatIdle({ onGround: true, speedX: 0.5, swinging: false, poking: false, jumpAnimActive: false })).toBe(true);
  expect(isFloatIdle({ onGround: false, speedX: 0, swinging: false, poking: false, jumpAnimActive: false })).toBe(false);
  expect(isFloatIdle({ onGround: true, speedX: 10, swinging: false, poking: false, jumpAnimActive: false })).toBe(false);
  expect(isFloatIdle({ onGround: true, speedX: 0, swinging: true, poking: false, jumpAnimActive: false })).toBe(false);
  expect(isFloatIdle({ onGround: true, speedX: 0, swinging: false, poking: true, jumpAnimActive: false })).toBe(false);
  expect(isFloatIdle({ onGround: true, speedX: 0, swinging: false, poking: false, jumpAnimActive: true })).toBe(false);
});

test('heldItem: stepFloatWeight bergerak bertahap dan ter-clamp 0..1', () => {
  expect(stepFloatWeight(0, true, 0.05, 0.2)).toBeCloseTo(0.25);
  expect(stepFloatWeight(0.9, true, 0.1, 0.2)).toBe(1);
  expect(stepFloatWeight(1, false, 0.05, 0.2)).toBeCloseTo(0.75);
  expect(stepFloatWeight(0.1, false, 0.5, 0.2)).toBe(0);
  expect(stepFloatWeight(0.3, true, 0.05, 0)).toBe(1);
  expect(stepFloatWeight(0.7, false, 0.05, 0)).toBe(0);
});

test('items: setiap item tool/weapon punya grip dan swingTime valid', () => {
  for (const item of Object.values(ITEMS)) {
    expect(item.grip).toBeTruthy();
    expect(typeof item.grip.x).toBe('number');
    expect(typeof item.grip.y).toBe('number');
    if (item.heldStyle === 'tool' || item.heldStyle === 'weapon') {
      expect(typeof item.swingTime).toBe('number');
      expect(item.swingTime).toBeGreaterThan(0);
    }
  }
});
