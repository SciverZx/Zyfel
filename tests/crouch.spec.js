import { test, expect } from '@playwright/test';
import { canStand, nextStance, getMoveSpeed, canJump } from '../src/logic/crouch.js';

const TILE_SIZE = 32;
const STAND_W = 16;
const STAND_H = 51;
const isSolid = (id) => id !== -1;

function makeEmptyWorld(w = 10, h = 10) {
  return Array.from({ length: h }, () => new Array(w).fill(-1));
}

test('crouch: canStand true di ruang terbuka', () => {
  const world = makeEmptyWorld(10, 10);
  // Lantai di row 5 (y=160..191), kaki di y=160
  world[5][5] = 0;
  expect(canStand(world, 5 * TILE_SIZE + 16, 5 * TILE_SIZE, STAND_W, STAND_H, TILE_SIZE, isSolid)).toBe(true);
});

test('crouch: canStand membedakan tepat menyentuh langit-langit vs menembus 1 px', () => {
  const world = makeEmptyWorld(10, 10);
  // Langit-langit solid di row 2 (y=64..95 -> dasar tile langit-langit di y=96)
  world[2][5] = 2;

  // Tepat menyentuh bagian atas hitbox berdiri (feetBottomY = 96 + 51 = 147, top = 96) -> true (dikecilkan 0.5 px)
  expect(canStand(world, 5 * TILE_SIZE + 16, 96 + STAND_H, STAND_W, STAND_H, TILE_SIZE, isSolid)).toBe(true);

  // Menembus langit-langit 1 px (top = 95) -> false
  expect(canStand(world, 5 * TILE_SIZE + 16, 95 + STAND_H, STAND_W, STAND_H, TILE_SIZE, isSolid)).toBe(false);
});

test('crouch: canStand false di tepi atas dunia', () => {
  const world = makeEmptyWorld(10, 10);
  // Kaki di y=40, tinggi berdiri 51 -> top = -11 (keluar batas atas dunia)
  expect(canStand(world, 5 * TILE_SIZE + 16, 40, STAND_W, STAND_H, TILE_SIZE, isSolid)).toBe(false);
});

test('crouch: nextStance mengikuti aturan transisi stand/crouch', () => {
  // stand -> crouch hanya jika di tanah dan tombol ditahan
  expect(nextStance({ stance: 'stand', onGround: true, crouchHeld: true, canStand: true })).toBe('crouch');
  // Tidak mulai jongkok saat di udara
  expect(nextStance({ stance: 'stand', onGround: false, crouchHeld: true, canStand: true })).toBe('stand');
  expect(nextStance({ stance: 'stand', onGround: true, crouchHeld: false, canStand: true })).toBe('stand');

  // crouch tetap crouch saat tombol dilepas tapi canStand false
  expect(nextStance({ stance: 'crouch', onGround: true, crouchHeld: false, canStand: false })).toBe('crouch');
  expect(nextStance({ stance: 'crouch', onGround: true, crouchHeld: true, canStand: true })).toBe('crouch');

  // crouch -> stand saat tombol dilepas dan canStand true
  expect(nextStance({ stance: 'crouch', onGround: true, crouchHeld: false, canStand: true })).toBe('stand');
  expect(nextStance({ stance: 'crouch', onGround: false, crouchHeld: false, canStand: true })).toBe('stand');
});

test('crouch: getMoveSpeed dan canJump sesuai aturan', () => {
  expect(getMoveSpeed('stand', 140, 0.45)).toBe(140);
  expect(getMoveSpeed('crouch', 140, 0.45)).toBeCloseTo(63);

  expect(canJump('stand', true)).toBe(true);
  expect(canJump('stand', false)).toBe(false);
  expect(canJump('crouch', true)).toBe(false);
  expect(canJump('crouch', false)).toBe(false);
});
