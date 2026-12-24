import {
  TILE_SIZE,
  HEAVEN_PORTAL_WIDTH_TILES,
  HEAVEN_PORTAL_HEIGHT_TILES,
  HEAVEN_PORTAL_SPAWN_OFFSET_TILES,
  HEAVEN_PORTAL_SEARCH_RADIUS_X,
  HEAVEN_PORTAL_SEARCH_RADIUS_Y,
  HEAVEN_PORTAL_ACTIVE_RANGE_PX,
  HEAVEN_PORTAL_INTERACT_RANGE_PX,
  HEAVEN_PORTAL_AUDIO_RANGE_PX,
} from '../config.js';

/**
 * Cek apakah area 2x3 tile dengan kolom kiri `leftCol` dan baris lantai `floorRow`
 * valid untuk menempatkan Portal Surga:
 * - Kedua tile lantai (leftCol, floorRow) dan (leftCol + 1, floorRow) harus solid
 * - Seluruh area 2x3 di atasnya (floorRow - 3 .. floorRow - 1) harus tidak solid (kosong)
 */
export function isPortalSpotValid(world, leftCol, floorRow, isSolidTile) {
  if (!world || world.length === 0) return false;
  const h = world.length;
  const w = world[0]?.length ?? 0;
  const widthTiles = HEAVEN_PORTAL_WIDTH_TILES;
  const heightTiles = HEAVEN_PORTAL_HEIGHT_TILES;

  if (leftCol < 1 || leftCol + widthTiles > w - 1) return false;
  if (floorRow < heightTiles || floorRow >= h) return false;

  for (let dx = 0; dx < widthTiles; dx += 1) {
    const floorTile = world[floorRow][leftCol + dx];
    if (!isSolidTile(floorTile)) return false;
    for (let dy = 1; dy <= heightTiles; dy += 1) {
      const aboveTile = world[floorRow - dy][leftCol + dx];
      if (isSolidTile(aboveTile)) return false;
    }
  }
  return true;
}

/**
 * Cari lokasi tanah kosong terdekat untuk Portal Surga, mulai dari ~3 tile di depan
 * arah hadap pemain. Jika tidak rata atau terhalang blok, cari ke sekelilingnya.
 * Mengembalikan { leftCol, floorRow, x, y } di mana (x, y) adalah titik tengah bawah
 * portal (tepat di permukaan lantai, dibulatkan ke piksel), atau null jika tidak ketemu.
 */
export function findPortalSpawnSpot({
  world,
  playerCol,
  playerFootRow,
  facingDir = 1,
  isSolidTile,
  offsetTiles = HEAVEN_PORTAL_SPAWN_OFFSET_TILES,
  searchRadiusX = HEAVEN_PORTAL_SEARCH_RADIUS_X,
  searchRadiusY = HEAVEN_PORTAL_SEARCH_RADIUS_Y,
  tileSize = TILE_SIZE,
}) {
  if (!world || world.length === 0 || typeof isSolidTile !== 'function') return null;
  const dir = facingDir < 0 ? -1 : 1;
  // Target kolom kiri portal agar pusat portal ~offsetTiles di depan pemain
  const targetLeftCol = dir > 0
    ? playerCol + offsetTiles
    : playerCol - offsetTiles - (HEAVEN_PORTAL_WIDTH_TILES - 1);
  const targetFloorRow = playerFootRow;

  // Cek langsung di posisi ideal dulu, lalu perluas secara spiral/jarak Manhattan
  let best = null;
  let bestScore = Infinity;

  for (let dx = -searchRadiusX; dx <= searchRadiusX; dx += 1) {
    const col = targetLeftCol + dx;
    for (let dy = -searchRadiusY; dy <= searchRadiusY; dy += 1) {
      const row = targetFloorRow + dy;
      if (!isPortalSpotValid(world, col, row, isSolidTile)) continue;
      // Prioritaskan posisi dekat target horizontal & sejajar vertikal, sedikit preferensi di depan pemain
      const horizPenalty = Math.abs(dx) * 1.0;
      const vertPenalty = Math.abs(dy) * 1.35;
      const behindPenalty = ((col - playerCol) * dir < 0) ? 1.5 : 0;
      const score = horizPenalty + vertPenalty + behindPenalty;
      if (score < bestScore) {
        bestScore = score;
        best = {
          leftCol: col,
          floorRow: row,
          x: Math.round((col + HEAVEN_PORTAL_WIDTH_TILES / 2) * tileSize),
          y: Math.round(row * tileSize),
        };
      }
    }
  }

  return best;
}

/**
 * Hitung jarak pemain ke pusat portal dan status kedekatan (aktif, bisa interaksi, volume dengung).
 */
export function computePortalProximity({
  playerX,
  playerY,
  portalCenterX,
  portalCenterY,
  activeRange = HEAVEN_PORTAL_ACTIVE_RANGE_PX,
  interactRange = HEAVEN_PORTAL_INTERACT_RANGE_PX,
  audioRange = HEAVEN_PORTAL_AUDIO_RANGE_PX,
}) {
  const dx = playerX - portalCenterX;
  const dy = playerY - portalCenterY;
  const dist = Math.hypot(dx, dy);
  const isActive = dist <= activeRange;
  const canInteract = dist <= interactRange;
  const audioRatio = dist >= audioRange
    ? 0
    : Math.max(0, Math.min(1, 1 - dist / audioRange));
  // Kurva lembut supaya dengung makin terasa saat dekat
  const audioGain = audioRatio * audioRatio;
  // Intensitas cahaya pada pemain saat dekat portal (0..1)
  const glowOnPlayer = dist >= activeRange
    ? 0
    : Math.max(0, Math.min(1, 1 - dist / activeRange));

  return {
    dist,
    isActive,
    canInteract,
    audioGain,
    glowOnPlayer,
  };
}
