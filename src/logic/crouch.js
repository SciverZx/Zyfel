const STAND_EPS = 0.5;

/**
 * Cek apakah kotak hitbox berdiri (lebar standW, tinggi standH, dasar di feetBottomY,
 * terpusat di feetCenterX) tidak tumpang tindih dengan tile solid mana pun.
 * Kotak dikecilkan 0.5 px di semua sisi agar tepat menyentuh langit-langit tidak dianggap tumpang tindih.
 * Di luar batas dunia dianggap solid.
 */
export function canStand(world, feetCenterX, feetBottomY, standW, standH, tileSize, isSolid) {
  if (!world || world.length === 0 || !world[0]) return false;
  const height = world.length;
  const width = world[0].length;

  const minX = feetCenterX - standW / 2 + STAND_EPS;
  const maxX = feetCenterX + standW / 2 - STAND_EPS;
  const minY = feetBottomY - standH + STAND_EPS;
  const maxY = feetBottomY - STAND_EPS;

  const colStart = Math.floor(minX / tileSize);
  const colEnd = Math.floor(maxX / tileSize);
  const rowStart = Math.floor(minY / tileSize);
  const rowEnd = Math.floor(maxY / tileSize);

  for (let row = rowStart; row <= rowEnd; row++) {
    for (let col = colStart; col <= colEnd; col++) {
      if (col < 0 || col >= width || row < 0 || row >= height) {
        return false;
      }
      if (isSolid(world[row][col])) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Tentukan stance berikutnya ('stand' atau 'crouch').
 * - 'stand' -> 'crouch' hanya jika onGround && crouchHeld.
 * - 'crouch' -> 'stand' hanya jika !crouchHeld && canStand.
 * - Selain itu stance tidak berubah.
 */
export function nextStance({ stance, onGround, crouchHeld, canStand: standAllowed }) {
  if (stance === 'stand') {
    return onGround && crouchHeld ? 'crouch' : 'stand';
  }
  if (stance === 'crouch') {
    return !crouchHeld && standAllowed ? 'stand' : 'crouch';
  }
  return 'stand';
}

/**
 * Hitung kecepatan gerak horizontal sesuai stance.
 */
export function getMoveSpeed(stance, baseSpeed, crawlFactor) {
  return stance === 'crouch' ? baseSpeed * crawlFactor : baseSpeed;
}

/**
 * Lompat hanya diizinkan saat stance 'stand' dan berada di tanah.
 */
export function canJump(stance, onGround) {
  return stance === 'stand' && Boolean(onGround);
}
