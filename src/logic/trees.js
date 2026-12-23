import { createRng } from './worldgen.js';

export function getFellResult(world, col, row, isTrunk, isLeaf, supportRadius = 2) {
  const height = world.length;
  const width = height > 0 ? world[0].length : 0;

  if (row < 0 || row >= height || col < 0 || col >= width) {
    return { trunks: [], leaves: [] };
  }
  if (!isTrunk(world[row][col])) {
    return { trunks: [], leaves: [] };
  }

  const trunks = [];
  const removedTrunkKeys = new Set();

  let topRow = row;
  for (let r = row; r >= 0; r -= 1) {
    if (!isTrunk(world[r][col])) break;
    trunks.push({ col, row: r });
    removedTrunkKeys.add(`${col},${r}`);
    topRow = r;
  }

  const minCol = Math.max(0, col - supportRadius);
  const maxCol = Math.min(width - 1, col + supportRadius);
  const minRow = Math.max(0, topRow - supportRadius);
  const maxRow = Math.min(height - 1, row + supportRadius);

  const leaves = [];
  for (let r = minRow; r <= maxRow; r += 1) {
    for (let c = minCol; c <= maxCol; c += 1) {
      if (!isLeaf(world[r][c])) continue;

      let supported = false;
      const sMinR = Math.max(0, r - supportRadius);
      const sMaxR = Math.min(height - 1, r + supportRadius);
      const sMinC = Math.max(0, c - supportRadius);
      const sMaxC = Math.min(width - 1, c + supportRadius);

      for (let sr = sMinR; sr <= sMaxR && !supported; sr += 1) {
        for (let sc = sMinC; sc <= sMaxC; sc += 1) {
          if (removedTrunkKeys.has(`${sc},${sr}`)) continue;
          if (isTrunk(world[sr][sc])) {
            supported = true;
            break;
          }
        }
      }

      if (!supported) {
        leaves.push({ col: c, row: r });
      }
    }
  }

  return { trunks, leaves };
}

export function buildTreeTrunkLayout({
  trunkCol,
  baseRow,
  topRow,
  seed = 1337,
  tileSize = 32,
} = {}) {
  if (!Number.isInteger(trunkCol) || !Number.isInteger(baseRow) || !Number.isInteger(topRow)) {
    return [];
  }
  if (baseRow < topRow) {
    return [];
  }

  const treeSeed = (
    (seed >>> 0) ^
    Math.imul(trunkCol + 23, 73856093) ^
    Math.imul(baseRow + 41, 83492791)
  ) >>> 0;
  const rng = createRng(treeSeed);
  const cx = trunkCol * tileSize + tileSize / 2;
  const segments = [];

  let prevMidFrame = -1;
  for (let row = baseRow; row >= topRow; row -= 1) {
    const flipX = rng() < 0.5;
    if (row === baseRow) {
      segments.push({
        id: `${trunkCol},${row}:base`,
        part: 'base',
        frame: 0,
        col: trunkCol,
        row,
        x: cx,
        y: row * tileSize,
        originX: 0.5,
        originY: 0,
        flipX,
      });
    } else if (row === topRow) {
      segments.push({
        id: `${trunkCol},${row}:top`,
        part: 'top',
        frame: 0,
        col: trunkCol,
        row,
        x: cx,
        y: (row + 1) * tileSize,
        originX: 0.5,
        originY: 1,
        flipX,
      });
    } else {
      const roll = rng();
      let frame = 0;
      if (roll >= 0.75 && prevMidFrame !== 2) {
        frame = 2; // branch stub (avoid two stubs back-to-back)
      } else if (roll >= 0.5 && prevMidFrame !== 1) {
        frame = 1; // knot (avoid two identical knots back-to-back)
      } else if (roll >= 0.75 && prevMidFrame === 2) {
        frame = 1;
      }
      prevMidFrame = frame;
      segments.push({
        id: `${trunkCol},${row}:mid`,
        part: 'mid',
        frame,
        col: trunkCol,
        row,
        x: cx,
        y: row * tileSize,
        originX: 0.5,
        originY: 0,
        flipX,
      });
    }
  }

  return segments;
}

export function getFellDirection(chopperX, treeX) {
  if (!Number.isFinite(chopperX) || !Number.isFinite(treeX)) return 1;
  return chopperX <= treeX ? 1 : -1;
}
