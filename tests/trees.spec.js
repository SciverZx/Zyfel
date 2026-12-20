import { test, expect } from '@playwright/test';
import { getFellResult } from '../src/logic/trees.js';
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
  // Batang di kolom 5, baris 5..8
  for (let r = 5; r <= 8; r += 1) world[r][5] = TRUNK;
  // Tajuk daun di sekitar puncak (baris 4..5, kolom 3..7)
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
  // Batang di kolom 5, baris 4..8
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
  // Daun di baris 4 masih berjarak dy = 3 dari batang tersisa (baris 7), jadi ikut hilang
  expect(sortCoords(res.leaves)).toEqual([
    { col: 5, row: 3 },
    { col: 4, row: 4 },
    { col: 6, row: 4 },
  ]);
});

test('trees: dua pohon berjarak 4 kolom dengan tajuk bersentuhan tidak menghapus daun milik pohon tetangga', () => {
  const world = createEmptyWorld(14, 10);
  // Pohon A di kolom 3, baris 4..8
  for (let r = 4; r <= 8; r += 1) world[r][3] = TRUNK;
  // Pohon B di kolom 7 (jarak 4 kolom), baris 4..8
  for (let r = 4; r <= 8; r += 1) world[r][7] = TRUNK;

  // Daun di kolom 2..8 pada baris 4 (kolom 5 tepat di tengah: jarak 2 dari A dan 2 dari B)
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
  // Daun di kolom 5 berjarak 2 dari pohon B (kolom 7), jadi tetap tertopang!
  // Hanya daun kolom 2 dan 4 yang hilang.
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
