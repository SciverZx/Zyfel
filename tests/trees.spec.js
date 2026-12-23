import { test, expect } from '@playwright/test';
import { getFellResult, buildTreeTrunkLayout, getFellDirection } from '../src/logic/trees.js';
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
