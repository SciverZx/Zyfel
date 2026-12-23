import { test, expect } from '@playwright/test';
import {
  findMerchantSpawnPos,
  isPlayerNearMerchant,
  canInteractWithMerchant,
  getMerchantAvoidRects,
} from '../src/logic/merchant.js';
import { canPlace } from '../src/logic/building.js';

function makeFlatWorld(width = 30, height = 20, surfaceRow = 10) {
  const world = [];
  for (let r = 0; r < height; r += 1) {
    const row = new Array(width).fill(r >= surfaceRow ? 1 : -1);
    world.push(row);
  }
  return world;
}

test('merchant: findMerchantSpawnPos menempatkan pedagang di permukaan dekat spawn', () => {
  const world = makeFlatWorld(32, 20, 10);
  const pos = findMerchantSpawnPos({
    world,
    spawnCol: 16,
    offsetTilesX: 3,
    tileSize: 32,
    bodyH: 56,
    bodyOffsetY: 8,
    height: 64,
    findSurfaceRowFn: () => 10,
  });
  expect(pos.col).toBe(19);
  expect(pos.row).toBe(10);
  expect(pos.x).toBe(19 * 32 + 16);
  const feetY = pos.y + (8 + 56 - 32);
  expect(feetY).toBe(10 * 32);
});

test('merchant: findMerchantSpawnPos membatasi kolom dalam batas dunia dan aman untuk dunia kosong', () => {
  const world = makeFlatWorld(10, 10, 6);
  const right = findMerchantSpawnPos({
    world,
    spawnCol: 9,
    offsetTilesX: 5,
    findSurfaceRowFn: () => 6,
  });
  expect(right.col).toBe(8);

  const left = findMerchantSpawnPos({
    world,
    spawnCol: 0,
    offsetTilesX: -5,
    findSurfaceRowFn: () => 6,
  });
  expect(left.col).toBe(1);

  expect(findMerchantSpawnPos({ world: [] })).toEqual({ col: 0, row: 0, x: 0, y: 0 });
});

test('merchant: isPlayerNearMerchant memakai radius inklusif dan aman terhadap input null', () => {
  const merchantRect = { x: 100, y: 100, w: 24, h: 56 };
  const exactEdge = { x: 164, y: 100, w: 24, h: 56 };
  const tooFar = { x: 165, y: 100, w: 24, h: 56 };

  expect(isPlayerNearMerchant(exactEdge, merchantRect, 64)).toBe(true);
  expect(isPlayerNearMerchant(tooFar, merchantRect, 64)).toBe(false);
  expect(isPlayerNearMerchant(null, merchantRect, 64)).toBe(false);
  expect(isPlayerNearMerchant(exactEdge, null, 64)).toBe(false);
  expect(isPlayerNearMerchant(exactEdge, merchantRect, -1)).toBe(false);
});

test('merchant: canInteractWithMerchant memblokir saat mati, dead flow, atau panel terbuka', () => {
  expect(canInteractWithMerchant({ near: true })).toBe(true);
  expect(canInteractWithMerchant({ near: false })).toBe(false);
  expect(canInteractWithMerchant({ near: true, isDead: true })).toBe(false);
  expect(canInteractWithMerchant({ near: true, panelOpen: true })).toBe(false);
  expect(canInteractWithMerchant({ near: true, isDeadFlow: true })).toBe(false);
});

test('merchant: getMerchantAvoidRects mencegah pemasangan blok menimpa pedagang', () => {
  const world = makeFlatWorld(10, 10, 6);
  const merchantRect = { x: 3 * 32 + 4, y: 4 * 32 + 8, w: 24, h: 56 };
  const merchant = { destroyed: false, getRect: () => merchantRect };

  const rects = getMerchantAvoidRects(merchant);
  expect(rects).toEqual([merchantRect]);
  expect(canPlace(world, 3, 5, rects, 32)).toBe(false);
  expect(canPlace(world, 5, 5, rects, 32)).toBe(true);

  expect(getMerchantAvoidRects({ destroyed: true, getRect: () => merchantRect })).toEqual([]);
  expect(getMerchantAvoidRects(null)).toEqual([]);
});
