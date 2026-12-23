import { test, expect } from '@playwright/test';
import {
  isBodyInLeaves,
  getLeafMovementFactors,
  shouldTriggerLeafRustle,
  getLeafTargetAlpha,
  buildTreeCanopyLayout,
} from '../src/logic/leaves.js';

test('leaves: isBodyInLeaves mendeteksi tumpang tindih dengan tile leaves (id 7)', () => {
  const world = Array.from({ length: 6 }, () => Array(6).fill(-1));
  world[2][3] = 7;

  expect(isBodyInLeaves(world, { x: 98, y: 66, w: 16, h: 40 }, 7, 32)).toBe(true);
  expect(isBodyInLeaves(world, { x: 0, y: 0, w: 16, h: 40 }, 7, 32)).toBe(false);
  expect(isBodyInLeaves(null, { x: 0, y: 0, w: 16, h: 40 }, 7, 32)).toBe(false);
});

test('leaves: getLeafMovementFactors mengembalikan faktor 75%/85%/60% saat di dalam daun', () => {
  expect(getLeafMovementFactors({ inLeaves: false })).toEqual({ move: 1, jump: 1, fall: 1 });
  expect(getLeafMovementFactors({
    inLeaves: true,
    moveFactor: 0.75,
    jumpFactor: 0.85,
    fallFactor: 0.6,
  })).toEqual({ move: 0.75, jump: 0.85, fall: 0.6 });
});

test('leaves: shouldTriggerLeafRustle aktif saat masuk, bergerak di dalam, dan keluar; diam jika diam di dalam', () => {
  expect(shouldTriggerLeafRustle({ wasInside: false, isInside: true, isMoving: false })).toBe(true);
  expect(shouldTriggerLeafRustle({ wasInside: true, isInside: false, isMoving: false })).toBe(true);
  expect(shouldTriggerLeafRustle({ wasInside: true, isInside: true, isMoving: true })).toBe(true);
  expect(shouldTriggerLeafRustle({ wasInside: true, isInside: true, isMoving: false })).toBe(false);
  expect(shouldTriggerLeafRustle({ wasInside: false, isInside: false, isMoving: true })).toBe(false);
});

test('leaves: getLeafTargetAlpha transparan saat player di dekat daun', () => {
  expect(getLeafTargetAlpha(false, 0.45)).toBe(1);
  expect(getLeafTargetAlpha(true, 0.45)).toBe(0.45);
  expect(getLeafTargetAlpha(true, 0)).toBe(0.1);
});

test('leaves: buildTreeCanopyLayout deterministik per seed dan memakai gumpalan besar + kecil', () => {
  const a = buildTreeCanopyLayout({ trunkCol: 20, topRow: 35, seed: 1337 });
  const b = buildTreeCanopyLayout({ trunkCol: 20, topRow: 35, seed: 1337 });
  const c = buildTreeCanopyLayout({ trunkCol: 21, topRow: 35, seed: 1337 });

  expect(a).toEqual(b);
  expect(a).not.toEqual(c);
  expect(a.filter((x) => x.kind === 'large').length).toBe(3);
  expect(a.filter((x) => x.kind === 'small').length).toBe(6);
  for (const clump of a) {
    expect(clump.frame).toBeGreaterThanOrEqual(0);
    expect(clump.frame).toBeLessThanOrEqual(2);
  }
});
