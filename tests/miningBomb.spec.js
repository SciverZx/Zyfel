import { test, expect } from '@playwright/test';
import { TILES } from '../src/data/tiles.js';
import { MARKET_PRICES } from '../src/logic/market.js';
import {
  BOMB_FUSE_MS,
  BOMB_RADIUS_TILES,
  BOMB_DAMAGE,
  createThrownBomb,
  isBombReady,
  canBombBreakTile,
  resolveBombExplosion,
} from '../src/logic/miningBomb.js';

test('mining_bomb: fuse 1.2s, radius 2, respect pickaxe tier & protected tiles, 25 area damage', () => {
  expect(MARKET_PRICES.mining_bomb.sell).toBe(26);
  const bomb = createThrownBomb({ tx: 10, ty: 10, nowMs: 1000, pickaxeTier: 1 });
  expect(bomb.detonateAtMs).toBe(1000 + BOMB_FUSE_MS);
  expect(isBombReady(bomb, 2199)).toBe(false);
  expect(isBombReady(bomb, 2200)).toBe(true);
  expect(BOMB_RADIUS_TILES).toBe(2);
  expect(BOMB_DAMAGE).toBe(25);

  expect(canBombBreakTile(TILES.stone, 1)).toBe(true);
  expect(canBombBreakTile(TILES.gold_block, 1)).toBe(false);
  expect(canBombBreakTile(TILES.gold_block, 2)).toBe(true);
  expect(canBombBreakTile(TILES.workbench, 5)).toBe(false);
  expect(canBombBreakTile(TILES.furnace, 5)).toBe(false);
  expect(canBombBreakTile(TILES.leaves, 5)).toBe(false);

  const grid = new Map([
    ['10,10', TILES.stone],
    ['11,10', TILES.workbench],
    ['10,11', TILES.gold_block],
    ['12,10', TILES.dirt],
    ['13,10', TILES.dirt],
  ]);

  const res = resolveBombExplosion(bomb, {
    getTileDef: (tx, ty) => grid.get(`${tx},${ty}`) ?? null,
    entities: [
      { id: 'slime_in', tx: 11.5, ty: 10 },
      { id: 'slime_out', tx: 13, ty: 10 },
    ],
  });

  expect(res.brokenTiles).toEqual([
    { tx: 10, ty: 10, drop: 'stone' },
    { tx: 12, ty: 10, drop: 'dirt' },
  ]);
  expect(res.damagedEntities.map((e) => ({ id: e.id, damage: e.damage }))).toEqual([
    { id: 'slime_in', damage: 25 },
  ]);
});
