// Logika murni penebangan pohon (D5), tanpa Phaser dan tanpa memutasi input world.

/**
 * Hitung daftar tile batang (trunks) dan daun (leaves) yang akan hilang
 * saat tile batang pada (col, row) ditebang.
 *
 * - Jika (col, row) bukan batang, mengembalikan { trunks: [], leaves: [] }.
 * - `trunks`: tile (col, row) ditambah semua tile batang yang terhubung tepat di atasnya
 *   pada kolom yang sama (berhenti pada celah pertama).
 * - `leaves`: tile daun di dalam bounding box di sekitar batang yang terhapus (diperluas
 *   sebesar `supportRadius`) yang tidak lagi memiliki batang tersisa dalam jarak
 *   |dx| <= supportRadius && |dy| <= supportRadius setelah `trunks` dianggap terhapus.
 */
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
