import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import {
  DEFAULT_SWING_TIME,
  getEffectiveSwingTime,
  getSwingProgress,
  shouldSwing,
  getAnchor,
  getHeldTransform,
  validateAnchors,
  getFloatOffset,
  isFloatIdle,
  stepFloatWeight,
  shouldShowHeld,
  getCrouchSwingTransform,
  didCrossSwingImpact,
  createSwingState,
  stepSwingState,
  didCrossImpact,
} from '../src/logic/heldItem.js';
import { ITEMS } from '../src/data/items.js';
import { TOOLS, getToolByItemId } from '../src/data/tools.js';
import { canMine, getMineTime } from '../src/logic/mining.js';
import { getAttackProfile } from '../src/logic/meleeCombat.js';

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
    swingOnly: false,
  });
  expect(getAnchor(handAnchors, 'player', 14, fb).hidden).toBe(true);
  expect(getAnchor(handAnchors, 'player_crouch', 2, fb).hidden).toBe(false);
  expect(getAnchor(handAnchors, 'player_crouch', 2, fb).swingOnly).toBe(true);
  expect(getAnchor(handAnchors, 'unknown_sheet', 0, fb)).toEqual({
    x: 10,
    y: 20,
    angle: -5,
    hidden: false,
    swingOnly: false,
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

test('heldItem: shouldSwing true untuk semua item dan tangan kosong saat aksi dunia valid', () => {
  for (const style of ['tool', 'weapon', 'block', 'item', 'hand', null, undefined]) {
    expect(shouldSwing({ style, leftDown: true, overUI: false, panelOpen: false, holdingItem: false })).toBe(true);
  }

  expect(shouldSwing({ style: 'tool', leftDown: false, overUI: false, panelOpen: false, holdingItem: false })).toBe(false);
  expect(shouldSwing({ style: 'block', leftDown: false, overUI: false, panelOpen: false, holdingItem: false })).toBe(false);
  expect(shouldSwing({ style: null, leftDown: false, overUI: false, panelOpen: false, holdingItem: false })).toBe(false);
  expect(shouldSwing({ style: 'tool', leftDown: true, overUI: true, panelOpen: false, holdingItem: false })).toBe(false);
  expect(shouldSwing({ style: 'item', leftDown: true, overUI: false, panelOpen: true, holdingItem: false })).toBe(false);
  expect(shouldSwing({ style: 'weapon', leftDown: true, overUI: false, panelOpen: false, holdingItem: true })).toBe(false);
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

test('heldItem C6e: shouldShowHeld untuk hidden, swingOnly, poke, dan anchor biasa', () => {
  expect(shouldShowHeld({ anchor: { hidden: true }, swinging: true, poking: true })).toBe(false);
  expect(shouldShowHeld({ anchor: { swingOnly: true }, swinging: true, poking: false })).toBe(true);
  expect(shouldShowHeld({ anchor: { swingOnly: true }, swinging: false, poking: true })).toBe(true);
  expect(shouldShowHeld({ anchor: { swingOnly: true }, swinging: false, poking: false })).toBe(false);
  expect(shouldShowHeld({ anchor: {}, swinging: false, poking: false })).toBe(true);
});

test('heldItem C6e: getCrouchSwingTransform puncak di 0.5 dan cermin facing -1', () => {
  const p0 = getCrouchSwingTransform({ progress: 0, facing: 1, startDeg: -45, endDeg: 60, thrustPx: 5 });
  expect(p0.dx).toBeCloseTo(0);
  expect(p0.dy).toBeCloseTo(0);
  expect(p0.dAngleDeg).toBeCloseTo(-45);

  const p1 = getCrouchSwingTransform({ progress: 1, facing: 1, startDeg: -45, endDeg: 60, thrustPx: 5 });
  expect(p1.dx).toBeCloseTo(0);
  expect(p1.dy).toBeCloseTo(0);
  expect(p1.dAngleDeg).toBeCloseTo(60);

  const midR = getCrouchSwingTransform({ progress: 0.5, facing: 1, startDeg: -45, endDeg: 60, thrustPx: 5 });
  const midL = getCrouchSwingTransform({ progress: 0.5, facing: -1, startDeg: -45, endDeg: 60, thrustPx: 5 });
  expect(midR.dx).toBeCloseTo(5);
  expect(midR.dy).toBeCloseTo(-2.5);
  expect(midR.dAngleDeg).toBeCloseTo(7.5);
  expect(midL.dx).toBeCloseTo(-5);
  expect(midL.dy).toBeCloseTo(-2.5);
  expect(midL.dAngleDeg).toBeCloseTo(-7.5);
});

test('heldItem C6e: didCrossSwingImpact akurat dan menangani wrap-around', () => {
  expect(didCrossSwingImpact(0.1, 0.4, 0.5)).toBe(false);
  expect(didCrossSwingImpact(0.4, 0.5, 0.5)).toBe(true);
  expect(didCrossSwingImpact(0.4, 0.7, 0.5)).toBe(true);
  expect(didCrossSwingImpact(0.5, 0.8, 0.5)).toBe(false);
  expect(didCrossSwingImpact(0.5, 0.5, 0.5)).toBe(false);
  expect(didCrossSwingImpact(0.8, 0.1, 0.5)).toBe(false);
  expect(didCrossSwingImpact(0.4, 0.1, 0.5)).toBe(true);
  expect(didCrossSwingImpact(0.8, 0.6, 0.5)).toBe(true);
});

test('heldItem C6e: validateAnchors menolak hidden+swingOnly bersamaan dan non-boolean', () => {
  const counts = { player: 15, player_crouch: 8 };
  const bad = {
    player_crouch: {
      2: { x: 25, y: 50, angle: -20, hidden: true, swingOnly: true },
      3: { x: 25, y: 50, angle: -20, swingOnly: 'ya' },
    },
  };
  const errs = validateAnchors(bad, counts);
  expect(errs.length).toBeGreaterThanOrEqual(2);
  expect(validateAnchors(handAnchors, counts)).toEqual([]);
});

test('heldItem E2b: createSwingState dan stepSwingState klik singkat menyelesaikan siklus penuh', () => {
  const initial = createSwingState();
  expect(initial).toEqual({ active: false, elapsed: 0, cycle: 0 });
  const snap = { ...initial };

  const idle = stepSwingState(initial, { wantSwing: false, dtSec: 0.05, swingTime: 0.24 });
  expect(idle.state).toEqual({ active: false, elapsed: 0, cycle: 0 });
  expect(idle.started).toBe(false);
  expect(idle.completed).toBe(false);

  const s1 = stepSwingState(initial, { wantSwing: true, dtSec: 0.016, swingTime: 0.24 });
  expect(s1.started).toBe(true);
  expect(s1.completed).toBe(false);
  expect(s1.state.active).toBe(true);
  expect(s1.state.cycle).toBe(1);
  expect(s1.progress).toBe(0);
  expect(initial).toEqual(snap);

  const s2 = stepSwingState(s1.state, { wantSwing: false, dtSec: 0.12, swingTime: 0.24 });
  expect(s2.started).toBe(false);
  expect(s2.completed).toBe(false);
  expect(s2.state.active).toBe(true);
  expect(s2.progress).toBeCloseTo(0.5);

  const s3 = stepSwingState(s2.state, { wantSwing: false, dtSec: 0.12, swingTime: 0.24 });
  expect(s3.started).toBe(false);
  expect(s3.completed).toBe(true);
  expect(s3.state.active).toBe(false);
  expect(s3.state.elapsed).toBe(0);
  expect(s3.progress).toBe(1);
});

test('heldItem E2b: tombol ditahan menghasilkan siklus berulang, dtSec dibatasi, swingTime invalid aman', () => {
  for (const badTime of [0, -0.5, NaN, undefined]) {
    const r = stepSwingState(createSwingState(), { wantSwing: true, dtSec: 0.05, swingTime: badTime });
    expect(r.state.active).toBe(false);
    expect(r.started).toBe(false);
    expect(r.completed).toBe(false);
  }

  const start = stepSwingState(createSwingState(), { wantSwing: true, dtSec: 0.016, swingTime: 1.0 });
  const bigStep = stepSwingState(start.state, { wantSwing: false, dtSec: 10, swingTime: 1.0 });
  expect(bigStep.progress).toBeCloseTo(0.25);

  const s1 = stepSwingState(createSwingState(), { wantSwing: true, dtSec: 0.016, swingTime: 0.24 });
  const s2 = stepSwingState(s1.state, { wantSwing: true, dtSec: 0.24, swingTime: 0.24 });
  expect(s2.started).toBe(true);
  expect(s2.completed).toBe(true);
  expect(s2.state.active).toBe(true);
  expect(s2.state.cycle).toBe(2);
});

test('heldItem E2b: didCrossImpact akurat untuk langkah kecil, besar, nol, dan wrapped', () => {
  expect(didCrossImpact(0.1, 0.4, 0.5)).toBe(false);
  expect(didCrossImpact(0.4, 0.5, 0.5)).toBe(true);
  expect(didCrossImpact(0.49, 0.51, 0.5)).toBe(true);
  expect(didCrossImpact(0.5, 0.9, 0.5)).toBe(false);
  expect(didCrossImpact(0.5, 0.5, 0.5)).toBe(false);

  expect(didCrossImpact(0, 1, 0.5)).toBe(true);

  expect(didCrossImpact(0.8, 0.1, 0.5, { wrapped: true })).toBe(false);
  expect(didCrossImpact(0.4, 0.1, 0.5, { wrapped: true })).toBe(true);
  expect(didCrossImpact(0.8, 0.6, 0.5, { wrapped: true })).toBe(true);
});

test('heldItem E2b: simulasi klik singkat 60 ms menghasilkan tepat 1 started dan 1 impact', () => {
  const swingTime = 0.24;
  const dt = 0.016;
  let state = createSwingState();
  let startedCount = 0;
  let impactCount = 0;
  let impactEmitted = false;

  for (let i = 0; i < 40; i += 1) {
    const timeSec = i * dt;
    const wantSwing = timeSec < 0.06;
    const res = stepSwingState(state, { wantSwing, dtSec: dt, swingTime });
    state = res.state;
    if (res.started) {
      startedCount += 1;
      impactEmitted = false;
    }
    if (!impactEmitted && didCrossImpact(res.prevProgress, res.progress, 0.5, { wrapped: res.started && res.completed })) {
      impactEmitted = true;
      impactCount += 1;
    }
  }

  expect(startedCount).toBe(1);
  expect(impactCount).toBe(1);
  expect(state.active).toBe(false);
});

test('heldItem E2b: simulasi tahan 1 detik (swingTime 0.24) dan 1000 siklus acak', () => {
  const swingTime = 0.24;
  const dt = 0.016;
  let state = createSwingState();
  let impactCount = 0;
  let startedCount = 0;
  let impactEmitted = false;

  const steps = Math.floor(1.0 / dt);
  for (let i = 0; i < steps; i += 1) {
    const res = stepSwingState(state, { wantSwing: true, dtSec: dt, swingTime });
    state = res.state;
    const wrapped = res.started && res.completed;
    if (wrapped) {
      if (!impactEmitted && didCrossImpact(res.prevProgress, res.progress, 0.5, { wrapped: true })) {
        impactCount += 1;
      }
      startedCount += 1;
      impactEmitted = false;
      continue;
    }
    if (res.started) {
      startedCount += 1;
      impactEmitted = false;
    }
    if (!impactEmitted && didCrossImpact(res.prevProgress, res.progress, 0.5, { wrapped: false })) {
      impactEmitted = true;
      impactCount += 1;
    }
  }
  expect(impactCount).toBeGreaterThanOrEqual(4);
  expect(impactCount).toBeLessThanOrEqual(5);
  expect(impactCount).toBeLessThanOrEqual(startedCount);

  let rng = 42;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 0xffffffff;
  };
  let rState = createSwingState();
  let rImpacts = 0;
  let rExpected = 0;
  let rEmitted = false;
  while (rState.cycle < 1000) {
    const randDt = 0.005 + rand() * 0.05;
    const res = stepSwingState(rState, { wantSwing: true, dtSec: randDt, swingTime: 0.24 });
    rState = res.state;
    const wrapped = res.started && res.completed;
    if (wrapped) {
      if (!rEmitted && didCrossImpact(res.prevProgress, res.progress, 0.5, { wrapped: true })) {
        rImpacts += 1;
      }
      rExpected += 1;
      rEmitted = false;
      continue;
    }
    if (res.started) {
      rEmitted = false;
    }
    if (!rEmitted && didCrossImpact(res.prevProgress, res.progress, 0.5, { wrapped: false })) {
      rEmitted = true;
      rImpacts += 1;
    }
  }
  expect(rImpacts).toBe(rExpected);
});

test('heldItem: getEffectiveSwingTime memakai swingTime item atau DEFAULT_SWING_TIME', () => {
  expect(getEffectiveSwingTime(ITEMS.sword_copper)).toBe(ITEMS.sword_copper.swingTime);
  expect(getEffectiveSwingTime(ITEMS.dirt)).toBe(DEFAULT_SWING_TIME);
  expect(getEffectiveSwingTime(ITEMS.carrot_seed)).toBe(DEFAULT_SWING_TIME);
  expect(getEffectiveSwingTime(null)).toBe(DEFAULT_SWING_TIME);
  expect(getEffectiveSwingTime({ swingTime: 0 })).toBe(DEFAULT_SWING_TIME);
  expect(getEffectiveSwingTime({ swingTime: -1 })).toBe(DEFAULT_SWING_TIME);
});

test('heldItem: damage, knockback, tier alat, dan waktu gali tidak berubah untuk item non-senjata & tangan kosong', () => {
  const handProfile = getAttackProfile(null, ITEMS);
  for (const id of ['dirt', 'stone', 'wood', 'wood_block', 'carrot_seed', 'pumpkin_seed', 'gel', 'coin']) {
    expect(getAttackProfile(id, ITEMS)).toEqual(handProfile);
    const tool = getToolByItemId(id) ?? TOOLS.hand;
    expect(tool).toBe(TOOLS.hand);
    expect(getMineTime(0, tool)).toBe(getMineTime(0, TOOLS.hand));
    expect(canMine(2, tool)).toBe(false);
  }
  expect(getAttackProfile('sword_copper', ITEMS).damage).toBe(12);
  expect(getAttackProfile('pickaxe_copper', ITEMS).damage).toBe(4);
});
