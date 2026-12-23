import { test, expect } from '@playwright/test';
import {
  getFellResult,
  buildTreeTrunkLayout,
  getFellDirection,
  getOrphanedTrunkEntries,
  TRUNK_BASE_FRAMES,
  getTrunkBaseVariant,
  getTrunkBaseFrame,
} from '../src/logic/trees.js';
import { TILES } from '../src/data/tiles.js';
import { TILE_AIR } from '../src/logic/worldgen.js';

const TRUNK = TILES.trunk.id;
const LEAVES = TILES.leaves.id;
const isTrunk = (id) => id === TRUNK;
const isLeaf = (id) => id === LEAVES;

function createEmptyWorld(w, h) {
  return Array.from({ length: h }, () => Array(w).fill(TILE_AIR));
}

function sortCoords(list) {
  return [...list].sort((a, b) => a.row - b.row || a.col - b.col);
}

test('trees: menebang bukan batang mengembalikan daftar kosong', () => {
  const world = createEmptyWorld(8, 8);
  world[4][4] = LEAVES;
  expect(getFellResult(world, 4, 4, isTrunk, isLeaf, 2)).toEqual({ trunks: [], leaves: [] });
  expect(getFellResult(world, 0, 0, isTrunk, isLeaf, 2)).toEqual({ trunks: [], leaves: [] });
  expect(getFellResult(world, -1, 0, isTrunk, isLeaf, 2)).toEqual({ trunks: [], leaves: [] });
});

test('trees: menebang batang bawah menghapus seluruh batang dan daun tak tertopang', () => {
  const world = createEmptyWorld(10, 10);
  for (let r = 5; r <= 8; r += 1) world[r][5] = TRUNK;
  world[4][4] = LEAVES;
  world[4][5] = LEAVES;
  world[4][6] = LEAVES;
  world[3][5] = LEAVES;

  const res = getFellResult(world, 5, 8, isTrunk, isLeaf, 2);
  expect(sortCoords(res.trunks)).toEqual([
    { col: 5, row: 5 },
    { col: 5, row: 6 },
    { col: 5, row: 7 },
    { col: 5, row: 8 },
  ]);
  expect(sortCoords(res.leaves)).toEqual([
    { col: 5, row: 3 },
    { col: 4, row: 4 },
    { col: 5, row: 4 },
    { col: 6, row: 4 },
  ]);
});

test('trees: menebang batang tengah hanya menghapus bagian atas ke atasnya', () => {
  const world = createEmptyWorld(10, 10);
  for (let r = 4; r <= 8; r += 1) world[r][5] = TRUNK;
  world[3][5] = LEAVES;
  world[4][4] = LEAVES;
  world[4][6] = LEAVES;

  const res = getFellResult(world, 5, 6, isTrunk, isLeaf, 2);
  expect(sortCoords(res.trunks)).toEqual([
    { col: 5, row: 4 },
    { col: 5, row: 5 },
    { col: 5, row: 6 },
  ]);
  expect(sortCoords(res.leaves)).toEqual([
    { col: 5, row: 3 },
    { col: 4, row: 4 },
    { col: 6, row: 4 },
  ]);
});

test('trees: dua pohon berjarak 4 kolom dengan tajuk bersentuhan tidak menghapus daun milik pohon tetangga', () => {
  const world = createEmptyWorld(14, 10);
  for (let r = 4; r <= 8; r += 1) world[r][3] = TRUNK;
  for (let r = 4; r <= 8; r += 1) world[r][7] = TRUNK;

  world[4][2] = LEAVES;
  world[4][4] = LEAVES;
  world[4][5] = LEAVES;
  world[4][6] = LEAVES;
  world[4][8] = LEAVES;

  const res = getFellResult(world, 3, 8, isTrunk, isLeaf, 2);
  expect(sortCoords(res.trunks)).toEqual([
    { col: 3, row: 4 },
    { col: 3, row: 5 },
    { col: 3, row: 6 },
    { col: 3, row: 7 },
    { col: 3, row: 8 },
  ]);
  expect(sortCoords(res.leaves)).toEqual([
    { col: 2, row: 4 },
    { col: 4, row: 4 },
  ]);
});

test('trees: world input tidak dimutasi', () => {
  const world = createEmptyWorld(10, 10);
  world[5][5] = TRUNK;
  world[6][5] = TRUNK;
  world[4][5] = LEAVES;
  const snapshot = JSON.stringify(world);

  getFellResult(world, 5, 6, isTrunk, isLeaf, 2);
  expect(JSON.stringify(world)).toBe(snapshot);
});

test('trees: buildTreeTrunkLayout deterministik per seed dan membentuk base -> mid -> top', () => {
  const a = buildTreeTrunkLayout({ trunkCol: 20, baseRow: 40, topRow: 35, seed: 1337 });
  const b = buildTreeTrunkLayout({ trunkCol: 20, baseRow: 40, topRow: 35, seed: 1337 });
  const c = buildTreeTrunkLayout({ trunkCol: 21, baseRow: 40, topRow: 35, seed: 1337 });

  expect(a).toEqual(b);
  expect(a).not.toEqual(c);
  expect(a.length).toBe(6);
  expect(a[0].part).toBe('base');
  expect(a[0].row).toBe(40);
  expect(a[a.length - 1].part).toBe('top');
  expect(a[a.length - 1].row).toBe(35);

  const mids = a.slice(1, -1);
  expect(mids.length).toBe(4);
  for (const m of mids) {
    expect(m.part).toBe('mid');
    expect(m.frame).toBeGreaterThanOrEqual(0);
    expect(m.frame).toBeLessThanOrEqual(2);
  }
});

test('trees: buildTreeTrunkLayout tidak menaruh tunggul cabang (frame 2) bersebelahan dan menangani kasus tepi', () => {
  for (let col = 0; col < 30; col += 1) {
    const layout = buildTreeTrunkLayout({ trunkCol: col, baseRow: 42, topRow: 35, seed: 1337 });
    const mids = layout.slice(1, -1);
    for (let i = 1; i < mids.length; i += 1) {
      if (mids[i].frame === 2) {
        expect(mids[i - 1].frame).not.toBe(2);
      }
      if (mids[i].frame === 1) {
        expect(mids[i - 1].frame).not.toBe(1);
      }
    }
  }

  expect(buildTreeTrunkLayout({ trunkCol: 5, baseRow: 30, topRow: 32, seed: 1337 })).toEqual([]);
  const single = buildTreeTrunkLayout({ trunkCol: 5, baseRow: 30, topRow: 30, seed: 1337 });
  expect(single.length).toBe(1);
  expect(single[0].part).toBe('base');
});

test('trees: getFellDirection menjatuhkan pohon menjauh dari posisi pemain', () => {
  expect(getFellDirection(100, 200)).toBe(1);
  expect(getFellDirection(250, 200)).toBe(-1);
  expect(getFellDirection(200, 200)).toBe(1);
  expect(getFellDirection(NaN, 200)).toBe(1);
});

test('trees: getTrunkBaseVariant menangani tanah rata, tepi tebing, tanah naik, dan pijakan 1 tile', () => {
  const DIRT = TILES.dirt.id;
  const GRASS = TILES.grass.id;
  const isSolid = (id) => Boolean(id === DIRT || id === GRASS);

  // 1. Rata (ground on left, center, right)
  const flat = createEmptyWorld(5, 5);
  flat[3][1] = GRASS;
  flat[3][2] = GRASS;
  flat[3][3] = GRASS;
  expect(getTrunkBaseVariant(flat, 2, 2, isSolid)).toBe('both');
  expect(getTrunkBaseFrame('both')).toBe(TRUNK_BASE_FRAMES.both);

  // 2. Tepi tebing kanan (cliff on right -> root left only)
  const cliffRight = createEmptyWorld(5, 5);
  cliffRight[3][1] = GRASS;
  cliffRight[3][2] = GRASS;
  expect(getTrunkBaseVariant(cliffRight, 2, 2, isSolid)).toBe('left');
  expect(getTrunkBaseFrame('left')).toBe(TRUNK_BASE_FRAMES.left);

  // 3. Tepi tebing kiri (cliff on left -> root right only)
  const cliffLeft = createEmptyWorld(5, 5);
  cliffLeft[3][2] = GRASS;
  cliffLeft[3][3] = GRASS;
  expect(getTrunkBaseVariant(cliffLeft, 2, 2, isSolid)).toBe('right');
  expect(getTrunkBaseFrame('right')).toBe(TRUNK_BASE_FRAMES.right);

  // 4. Tanah naik di kanan (higher block on right -> root left only)
  const stepRight = createEmptyWorld(5, 5);
  stepRight[3][1] = GRASS;
  stepRight[3][2] = GRASS;
  stepRight[3][3] = DIRT;
  stepRight[2][3] = GRASS;
  expect(getTrunkBaseVariant(stepRight, 2, 2, isSolid)).toBe('left');

  // 5. Tanah naik di kiri (higher block on left -> root right only)
  const stepLeft = createEmptyWorld(5, 5);
  stepLeft[3][1] = DIRT;
  stepLeft[2][1] = GRASS;
  stepLeft[3][2] = GRASS;
  stepLeft[3][3] = GRASS;
  expect(getTrunkBaseVariant(stepLeft, 2, 2, isSolid)).toBe('right');

  // 6. Tanah naik di kedua sisi (both sides blocked -> no roots)
  const valley = createEmptyWorld(5, 5);
  valley[3][1] = DIRT;
  valley[2][1] = GRASS;
  valley[3][2] = GRASS;
  valley[3][3] = DIRT;
  valley[2][3] = GRASS;
  expect(getTrunkBaseVariant(valley, 2, 2, isSolid)).toBe('none');
  expect(getTrunkBaseFrame('none')).toBe(TRUNK_BASE_FRAMES.none);

  // 7. Pijakan 1 tile (no ground on left or right -> no roots)
  const pillar = createEmptyWorld(5, 5);
  pillar[3][2] = GRASS;
  expect(getTrunkBaseVariant(pillar, 2, 2, isSolid)).toBe('none');
});

test('trees: buildTreeTrunkLayout memakai frame varian base tanpa flipX', () => {
  for (const variant of ['both', 'left', 'right', 'none']) {
    const layout = buildTreeTrunkLayout({
      trunkCol: 10,
      baseRow: 20,
      topRow: 15,
      seed: 1337,
      baseVariant: variant,
    });
    expect(layout[0].part).toBe('base');
    expect(layout[0].variant).toBe(variant);
    expect(layout[0].frame).toBe(TRUNK_BASE_FRAMES[variant]);
    expect(layout[0].flipX).toBe(false);
  }
});

test('trees: buildTreeTrunkLayout tidak membalik horizontal segmen mana pun agar shading kiri-atas konsisten', () => {
  for (let col = 0; col < 30; col += 1) {
    const layout = buildTreeTrunkLayout({
      trunkCol: col,
      baseRow: 42,
      topRow: 35,
      seed: 1337,
      baseVariant: ['both', 'left', 'right', 'none'][col % 4],
    });
    for (const seg of layout) {
      expect(seg.flipX).toBe(false);
    }
  }
});

test('trees: mata kayu dan tunggul cabang muncul jarang dan tidak berulang rapat', () => {
  let totalMids = 0;
  let totalFeatures = 0;
  for (let col = 0; col < 50; col += 1) {
    const layout = buildTreeTrunkLayout({ trunkCol: col, baseRow: 42, topRow: 35, seed: 1337 });
    const mids = layout.slice(1, -1);
    for (let i = 0; i < mids.length; i += 1) {
      totalMids += 1;
      if (mids[i].frame !== 0) {
        totalFeatures += 1;
        if (i > 0) {
          expect(mids[i - 1].frame).toBe(0);
        }
      }
    }
  }
  const featureRatio = totalFeatures / totalMids;
  expect(featureRatio).toBeLessThan(0.3);
  expect(featureRatio).toBeGreaterThan(0);
});

test('trees: tebang di pangkal, tengah, dan puncak tidak menyisakan sprite batang di tile kosong', () => {
  const simulateFellAndSync = (fellRow) => {
    const world = createEmptyWorld(12, 12);
    const col = 5;
    const baseRow = 9;
    const topRow = 5;
    for (let r = topRow; r <= baseRow; r += 1) world[r][col] = TRUNK;
    world[topRow - 1][col] = LEAVES;
    world[topRow][col - 1] = LEAVES;
    world[topRow][col + 1] = LEAVES;

    const layout = buildTreeTrunkLayout({ trunkCol: col, baseRow, topRow, seed: 1337 });
    const fell = getFellResult(world, col, fellRow, isTrunk, isLeaf, 2);

    for (const t of fell.trunks) world[t.row][t.col] = TILE_AIR;
    for (const l of fell.leaves) world[l.row][l.col] = TILE_AIR;

    const orphaned = getOrphanedTrunkEntries(layout, world, isTrunk);
    const orphanedKeys = new Set(orphaned.map((e) => `${e.col},${e.row}`));
    const remaining = layout.filter((e) => !orphanedKeys.has(`${e.col},${e.row}`));

    expect(getOrphanedTrunkEntries(remaining, world, isTrunk)).toEqual([]);
    return { fell, remaining, world };
  };

  // 1. Tebang di pangkal: semua batang (termasuk base/akar & top/cabang) dan daun hilang
  const atBase = simulateFellAndSync(9);
  expect(atBase.fell.trunks.length).toBe(5);
  expect(atBase.remaining).toEqual([]);
  expect(atBase.fell.leaves.length).toBe(3);

  // 2. Tebang di tengah: bagian atas + cabang + daun hilang; tunggul bawah + akar tetap ada
  const atMid = simulateFellAndSync(7);
  expect(atMid.fell.trunks.length).toBe(3);
  expect(atMid.remaining.map((e) => e.part)).toEqual(['base', 'mid']);
  expect(atMid.remaining.some((e) => e.part === 'top')).toBe(false);
  expect(atMid.fell.leaves.length).toBe(3);

  // 3. Tebang di puncak: hanya top/cabang atas dan daun tak tertopang hilang; batang & akar tetap utuh
  const atTop = simulateFellAndSync(5);
  expect(atTop.fell.trunks.length).toBe(1);
  expect(atTop.remaining.map((e) => e.part)).toEqual(['base', 'mid', 'mid', 'mid']);
  expect(atTop.remaining.some((e) => e.part === 'top')).toBe(false);
});
