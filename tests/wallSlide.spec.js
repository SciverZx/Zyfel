import { test, expect } from '@playwright/test';
import {
  createWallSlideState,
  resetWallSlideState,
  canStartOrContinueWallSlide,
  getWallSlideMaxFallSpeed,
  stepWallSlide,
  getWallSlideSpriteCenterX,
  getWallSlideDustPoint,
} from '../src/logic/wallSlide.js';
import { createFallState } from '../src/logic/fallDamage.js';
import { TILE_SIZE, FALL_SAFE_TILES, FALL_DAMAGE_PER_TILE } from '../src/config.js';

const BASE = {
  tileSize: TILE_SIZE,
  safeTiles: FALL_SAFE_TILES,
  damagePerTile: FALL_DAMAGE_PER_TILE,
  baseMaxFallSpeed: 450,
  slideSpeedFactor: 0.2,
};

test('wallSlide: kecepatan turun dikurangi 80% (sisa 20% dari maks)', () => {
  expect(getWallSlideMaxFallSpeed(450, 0.2)).toBe(90);
  expect(getWallSlideMaxFallSpeed(500, 0.2)).toBe(100);
});

test('wallSlide: syarat aktif/lepas (arah dilepas, tekan S, tembok habis, atau tanah)', () => {
  expect(canStartOrContinueWallSlide({
    onGround: false, velY: 200, crouchHeld: false, moveDir: 1, touchingRight: true,
  })).toBe(1);
  expect(canStartOrContinueWallSlide({
    onGround: false, velY: 200, crouchHeld: false, moveDir: -1, touchingLeft: true,
  })).toBe(-1);
  // Naik ke atas tidak wall slide
  expect(canStartOrContinueWallSlide({
    onGround: false, velY: -50, crouchHeld: false, moveDir: 1, touchingRight: true,
  })).toBe(0);
  // Arah dilepas
  expect(canStartOrContinueWallSlide({
    onGround: false, velY: 200, crouchHeld: false, moveDir: 0, touchingRight: true,
  })).toBe(0);
  // Tekan S
  expect(canStartOrContinueWallSlide({
    onGround: false, velY: 200, crouchHeld: true, moveDir: 1, touchingRight: true,
  })).toBe(0);
  // Tembok habis
  expect(canStartOrContinueWallSlide({
    onGround: false, velY: 200, crouchHeld: false, moveDir: 1, touchingRight: false,
  })).toBe(0);
  // Di tanah
  expect(canStartOrContinueWallSlide({
    onGround: true, velY: 200, crouchHeld: false, moveDir: 1, touchingRight: true,
  })).toBe(0);
});

test('wallSlide: jatuh pendek lalu pegangan tidak kena damage', () => {
  const wallState = createWallSlideState();
  const fallState = createFallState();

  // Jatuh 4 tile (di bawah batas aman 6 tile)
  stepWallSlide({ wallState, fallState, onGround: false, velY: 200, moveDir: 0, feetY: 100, ...BASE });
  const grab = stepWallSlide({
    wallState,
    fallState,
    onGround: false,
    velY: 320,
    moveDir: 1,
    touchingRight: true,
    feetY: 100 + 4 * TILE_SIZE,
    ...BASE,
  });

  expect(grab.active).toBe(true);
  expect(grab.grabbed).toBe(true);
  expect(grab.grabDamage).toBe(0);
  expect(grab.clampedVelY).toBe(90);
  expect(fallState.active).toBe(false);
});

test('wallSlide: jatuh jauh lalu pegangan menghitung damage dari puncak sampai titik pegangan', () => {
  const wallState = createWallSlideState();
  const fallState = createFallState();

  stepWallSlide({ wallState, fallState, onGround: false, velY: 100, moveDir: 0, feetY: 100, ...BASE });
  // Jatuh 9 tile -> lebih 3 tile -> 24 HP saat mulai pegangan
  const grab = stepWallSlide({
    wallState,
    fallState,
    onGround: false,
    velY: 420,
    moveDir: -1,
    touchingLeft: true,
    feetY: 100 + 9 * TILE_SIZE,
    ...BASE,
  });

  expect(grab.active).toBe(true);
  expect(grab.grabbed).toBe(true);
  expect(grab.wallDir).toBe(-1);
  expect(grab.grabDamage).toBe(24);
  expect(grab.clampedVelY).toBe(90);
  expect(fallState.active).toBe(false);
});

test('wallSlide: merosot panjang tidak menambah damage saat mendarat', () => {
  const wallState = createWallSlideState();
  const fallState = createFallState();

  // Mulai pegangan di y=200
  stepWallSlide({
    wallState, fallState, onGround: false, velY: 200, moveDir: 1, touchingRight: true, feetY: 200, ...BASE,
  });
  // Merosot sejauh 15 tile
  for (let i = 1; i <= 15; i += 1) {
    const slide = stepWallSlide({
      wallState, fallState, onGround: false, velY: 200, moveDir: 1, touchingRight: true, feetY: 200 + i * TILE_SIZE, ...BASE,
    });
    expect(slide.active).toBe(true);
    expect(slide.grabDamage).toBe(0);
    expect(fallState.active).toBe(false);
  }
  // Sampai tanah setelah merosot 15 tile
  const land = stepWallSlide({
    wallState, fallState, onGround: true, velY: 90, moveDir: 1, touchingRight: true, feetY: 200 + 16 * TILE_SIZE, ...BASE,
  });
  expect(land.active).toBe(false);
  expect(land.landDamage).toBe(0);
});

test('wallSlide: lepas lalu jatuh lagi dihitung baru dari titik lepas', () => {
  const wallState = createWallSlideState();
  const fallState = createFallState();

  // Pegangan dan merosot panjang
  stepWallSlide({
    wallState, fallState, onGround: false, velY: 200, moveDir: 1, touchingRight: true, feetY: 100, ...BASE,
  });
  stepWallSlide({
    wallState, fallState, onGround: false, velY: 200, moveDir: 1, touchingRight: true, feetY: 500, ...BASE,
  });

  // Lepas tembok di y=500
  const rel = stepWallSlide({
    wallState, fallState, onGround: false, velY: 150, moveDir: 0, touchingRight: false, feetY: 500, ...BASE,
  });
  expect(rel.released).toBe(true);
  expect(rel.active).toBe(false);
  expect(fallState.peakY).toBe(500);

  // Jatuh 8 tile dari titik lepas (y=500 -> y=500+256) -> lebih 2 tile -> 16 HP
  const land = stepWallSlide({
    wallState, fallState, onGround: true, velY: 400, moveDir: 0, touchingRight: false, feetY: 500 + 8 * TILE_SIZE, ...BASE,
  });
  expect(land.landDamage).toBe(16);

  resetWallSlideState(wallState);
  expect(wallState.active).toBe(false);
  expect(wallState.wallDir).toBe(0);
});

test('wallSlide: posisi sprite dan titik partikel debu menempel pas di kedua sisi tembok', () => {
  // Right wall (flipX=false): pixel 25 harus jatuh tepat di bodyRight - 1
  const rightCenter = getWallSlideSpriteCenterX({
    bodyLeft: 100,
    bodyRight: 116,
    wallDir: 1,
    frameW: 32,
    contactX: 25,
  });
  // Sprite topLeft = rightCenter - 16; pixel 25 ada di topLeft + 25 = 115 (tepat bodyRight - 1)
  expect((rightCenter - 16) + 25).toBe(115);

  const rightDust = getWallSlideDustPoint({
    bodyLeft: 100,
    bodyRight: 116,
    spriteTopY: 200,
    wallDir: 1,
    footY: 50,
  });
  expect(rightDust).toEqual({ x: 116, y: 250 });

  // Left wall (flipX=true): pixel 25 dicerminkan ke 31-25=6, jatuh tepat di bodyLeft
  const leftCenter = getWallSlideSpriteCenterX({
    bodyLeft: 100,
    bodyRight: 116,
    wallDir: -1,
    frameW: 32,
    contactX: 25,
  });
  // Sprite topLeft = leftCenter - 16; pixel 6 ada di topLeft + 6 = 100 (tepat bodyLeft)
  expect((leftCenter - 16) + 6).toBe(100);

  const leftDust = getWallSlideDustPoint({
    bodyLeft: 100,
    bodyRight: 116,
    spriteTopY: 200,
    wallDir: -1,
    footY: 50,
  });
  expect(leftDust).toEqual({ x: 100, y: 250 });
});
