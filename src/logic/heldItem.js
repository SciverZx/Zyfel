import {
  HELD_TOOL_SCALE,
  HELD_ITEM_SCALE,
  HELD_REST_ANGLE_DEG,
  SWING_START_DEG,
  SWING_END_DEG,
  PLACE_POKE_DEG,
} from '../config.js';

/**
 * Progres ayunan 0..1 berulang selama tombol aksi ditahan.
 */
export function getSwingProgress(elapsed, swingTime) {
  if (!swingTime || swingTime <= 0 || !elapsed || elapsed <= 0) return 0;
  return (elapsed % swingTime) / swingTime;
}

/**
 * Sudut ayunan (derajat) dengan easing ease-out pada 0..0.7 (maju start -> end)
 * lalu kembali halus lebih cepat pada 0.7..1.0 (end -> start).
 */
export function getSwingAngleDeg(progress, startDeg = SWING_START_DEG, endDeg = SWING_END_DEG) {
  const p = Math.max(0, Math.min(1, progress ?? 0));
  if (p <= 0.7) {
    const t = Math.max(0, Math.min(1, p / 0.7));
    const easeOut = 1 - (1 - t) * (1 - t);
    return startDeg + (endDeg - startDeg) * easeOut;
  }
  const t = Math.max(0, Math.min(1, (p - 0.7) / 0.3));
  const easeReturn = t * t;
  return endDeg + (startDeg - endDeg) * easeReturn;
}

/**
 * Cek apakah item harus mengayun saat ini.
 * True hanya untuk 'tool'/'weapon' saat klik kiri ditahan, tidak di atas UI,
 * panel tertutup, dan tidak sedang memegang item inventory (drag).
 */
export function shouldSwing({ style, leftDown, overUI, panelOpen, holdingItem }) {
  return (
    (style === 'tool' || style === 'weapon') &&
    Boolean(leftDown) &&
    !overUI &&
    !panelOpen &&
    !holdingItem
  );
}

/**
 * Hitung pose tampilan item di tangan: { angleDeg, flipX, scale }.
 * facing = 1 (kanan) atau -1 (kiri); saat -1, flipX true dan sudut dicerminkan.
 */
export function getHeldPose({
  style,
  facing = 1,
  swinging = false,
  poking = false,
  progress = 0,
  restDeg = HELD_REST_ANGLE_DEG,
  startDeg = SWING_START_DEG,
  endDeg = SWING_END_DEG,
  pokeDeg = PLACE_POKE_DEG,
  toolScale = HELD_TOOL_SCALE,
  itemScale = HELD_ITEM_SCALE,
}) {
  const isToolOrWeapon = style === 'tool' || style === 'weapon';
  const scale = isToolOrWeapon ? toolScale : itemScale;
  let rawAngle = 0;

  if (isToolOrWeapon) {
    rawAngle = swinging ? getSwingAngleDeg(progress, startDeg, endDeg) : restDeg;
  } else if (poking) {
    const p = Math.max(0, Math.min(1, progress ?? 0));
    rawAngle = pokeDeg * Math.sin(p * Math.PI);
  }

  const flipX = facing < 0;
  const angleDeg = flipX ? -rawAngle : rawAngle;
  return {
    angleDeg: angleDeg === 0 ? 0 : angleDeg,
    flipX,
    scale,
  };
}
