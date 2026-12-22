import { test, expect } from '@playwright/test';
import { rectsOverlap, canPlace } from '../src/logic/building.js';

function makeEmptyWorld(w = 10, h = 10) {
  return Array.from({ length: h }, () => new Array(w).fill(-1));
}

test('building: rectsOverlap membedakan tumpang tindih dan hanya menyentuh tepi', () => {
  const a = { x: 32, y: 32, w: 32, h: 32 };
  expect(rectsOverlap(a, { x: 40, y: 40, w: 16, h: 16 })).toBe(true);
  expect(rectsOverlap(a, { x: 64, y: 32, w: 32, h: 32 })).toBe(false);
  expect(rectsOverlap(a, { x: 32, y: 64, w: 32, h: 32 })).toBe(false);
  expect(rectsOverlap(a, { x: 100, y: 100, w: 16, h: 16 })).toBe(false);
});

test('building: canPlace false di luar batas dunia', () => {
  const world = makeEmptyWorld(10, 10);
  world[0][0] = 2;
  expect(canPlace(world, -1, 0, [], 32)).toBe(false);
  expect(canPlace(world, 0, -1, [], 32)).toBe(false);
  expect(canPlace(world, 10, 0, [], 32)).toBe(false);
  expect(canPlace(world, 0, 10, [], 32)).toBe(false);
});

test('building: canPlace false pada tile non-udara', () => {
  const world = makeEmptyWorld(10, 10);
  world[5][5] = 0;
  world[5][6] = 2;
  expect(canPlace(world, 5, 5, [], 32)).toBe(false);
});

test('building: canPlace false jika tidak ada tetangga non-udara (melayang)', () => {
  const world = makeEmptyWorld(10, 10);
  world[0][0] = 2;
  expect(canPlace(world, 5, 5, [], 32)).toBe(false);
});

test('building: canPlace true jika ada minimal satu tetangga non-udara', () => {
  const world = makeEmptyWorld(10, 10);
  world[6][5] = 2;
  expect(canPlace(world, 5, 5, [], 32)).toBe(true);
});

test('building: canPlace menghormati rectsToAvoid (halangi overlap, izinkan bersebelahan)', () => {
  const world = makeEmptyWorld(10, 10);
  world[6][5] = 2;

  const overlappingPlayer = { x: 5 * 32 + 8, y: 4 * 32, w: 16, h: 64 };
  expect(canPlace(world, 5, 5, [overlappingPlayer], 32)).toBe(false);

  const jumpingPlayer = { x: 5 * 32 + 8, y: 3 * 32, w: 16, h: 64 };
  expect(canPlace(world, 5, 5, [jumpingPlayer], 32)).toBe(true);
});

test('building: canPlace false pada sel yang diblokir tanaman', () => {
  const world = makeEmptyWorld(10, 10);
  world[6][5] = 5;

  expect(canPlace(world, 5, 5, [], 32)).toBe(true);

  expect(canPlace(world, 5, 5, [], 32, (c, r) => c === 5 && r === 5)).toBe(false);
  expect(canPlace(world, 5, 5, [], 32, (c, r) => c === 4 && r === 5)).toBe(true);

  const blocked = new Set(['5,5']);
  expect(canPlace(world, 5, 5, [], 32, blocked)).toBe(false);
  expect(canPlace(world, 4, 5, [], 32, blocked)).toBe(false);
});
