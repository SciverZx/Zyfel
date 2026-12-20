import { test, expect } from '@playwright/test';
import {
  getSwingProgress,
  getSwingAngleDeg,
  getHeldPose,
  shouldSwing,
} from '../src/logic/heldItem.js';
import { ITEMS } from '../src/data/items.js';
import { HELD_TOOL_SCALE, HELD_ITEM_SCALE } from '../src/config.js';

test('heldItem: getSwingProgress mulai dari 0, loop setelah 1 siklus, tidak negatif', () => {
  expect(getSwingProgress(0, 0.4)).toBe(0);
  expect(getSwingProgress(-0.5, 0.4)).toBe(0);
  expect(getSwingProgress(0.2, 0.4)).toBeCloseTo(0.5);
  expect(getSwingProgress(0.4, 0.4)).toBeCloseTo(0);
  expect(getSwingProgress(0.5, 0.4)).toBeCloseTo(0.25);
  expect(getSwingProgress(0.1, 0)).toBe(0);
});

test('heldItem: getSwingAngleDeg mulai di start, mencapai end sekitar 0.7, kembali ke start di 1.0', () => {
  const start = -80;
  const end = 70;
  expect(getSwingAngleDeg(0, start, end)).toBeCloseTo(start);
  expect(getSwingAngleDeg(0.7, start, end)).toBeCloseTo(end);
  expect(getSwingAngleDeg(1.0, start, end)).toBeCloseTo(start);

  for (let i = 0; i <= 20; i += 1) {
    const p = i / 20;
    const angle = getSwingAngleDeg(p, start, end);
    expect(angle).toBeGreaterThanOrEqual(start);
    expect(angle).toBeLessThanOrEqual(end);
  }
});

test('heldItem: getHeldPose simetris kiri/kanan, skala sesuai style, block/item tidak berayun, poke benar', () => {
  const rightRest = getHeldPose({
    style: 'tool',
    facing: 1,
    swinging: false,
    restDeg: -10,
  });
  const leftRest = getHeldPose({
    style: 'tool',
    facing: -1,
    swinging: false,
    restDeg: -10,
  });
  expect(rightRest.flipX).toBe(false);
  expect(leftRest.flipX).toBe(true);
  expect(rightRest.angleDeg).toBe(-10);
  expect(leftRest.angleDeg).toBe(10);
  expect(rightRest.scale).toBe(HELD_TOOL_SCALE);
  expect(leftRest.scale).toBe(HELD_TOOL_SCALE);

  const rightSwing = getHeldPose({
    style: 'weapon',
    facing: 1,
    swinging: true,
    progress: 0.7,
    startDeg: -80,
    endDeg: 70,
  });
  const leftSwing = getHeldPose({
    style: 'weapon',
    facing: -1,
    swinging: true,
    progress: 0.7,
    startDeg: -80,
    endDeg: 70,
  });
  expect(rightSwing.angleDeg).toBeCloseTo(-leftSwing.angleDeg);
  expect(rightSwing.scale).toBe(HELD_TOOL_SCALE);

  // block dan item tidak pernah berayun
  const blockSwing = getHeldPose({
    style: 'block',
    facing: 1,
    swinging: true,
    progress: 0.5,
  });
  const itemSwing = getHeldPose({
    style: 'item',
    facing: 1,
    swinging: true,
    progress: 0.5,
  });
  expect(blockSwing.angleDeg).toBe(0);
  expect(blockSwing.scale).toBe(HELD_ITEM_SCALE);
  expect(itemSwing.angleDeg).toBe(0);
  expect(itemSwing.scale).toBe(HELD_ITEM_SCALE);

  // poke: 0 di awal/akhir, pokeDeg di tengah
  const pokeStart = getHeldPose({ style: 'block', facing: 1, poking: true, progress: 0, pokeDeg: 25 });
  const pokeMid = getHeldPose({ style: 'block', facing: 1, poking: true, progress: 0.5, pokeDeg: 25 });
  const pokeEnd = getHeldPose({ style: 'block', facing: 1, poking: true, progress: 1, pokeDeg: 25 });
  expect(pokeStart.angleDeg).toBeCloseTo(0);
  expect(pokeMid.angleDeg).toBeCloseTo(25);
  expect(pokeEnd.angleDeg).toBeCloseTo(0);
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

test('items: setiap item punya heldStyle valid dan tool/weapon punya swingTime > 0', () => {
  const validStyles = new Set(['tool', 'weapon', 'block', 'item']);
  for (const item of Object.values(ITEMS)) {
    expect(validStyles.has(item.heldStyle)).toBe(true);
    if (item.heldStyle === 'tool' || item.heldStyle === 'weapon') {
      expect(typeof item.swingTime).toBe('number');
      expect(item.swingTime).toBeGreaterThan(0);
    }
  }
});
