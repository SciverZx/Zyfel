import { HAND_FALLBACK_ANCHOR, PLAYER_W, PLAYER_H } from '../config.js';

/**
 * Progres ayunan 0..1 berulang selama tombol aksi ditahan.
 */
export function getSwingProgress(elapsed, swingTime) {
  if (!swingTime || swingTime <= 0 || !elapsed || elapsed <= 0) return 0;
  return (elapsed % swingTime) / swingTime;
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
 * Ambil anchor tangan untuk sheet & frame tertentu.
 * Memakai fallback jika data tidak ada.
 */
export function getAnchor(data, sheetKey, frameIndex, fallback = HAND_FALLBACK_ANCHOR) {
  const raw = data?.[sheetKey]?.[String(frameIndex)];
  if (!raw) {
    return {
      x: fallback.x,
      y: fallback.y,
      angle: fallback.angle ?? 0,
      hidden: Boolean(fallback.hidden),
    };
  }
  return {
    x: typeof raw.x === 'number' ? raw.x : fallback.x,
    y: typeof raw.y === 'number' ? raw.y : fallback.y,
    angle: typeof raw.angle === 'number' ? raw.angle : (fallback.angle ?? 0),
    hidden: Boolean(raw.hidden),
  };
}

/**
 * Hitung transform dunia item yang menempel pada tangan karakter:
 * { x, y, angleDeg, flipX, originX, originY }.
 * Saat facing = -1 (menghadap kiri), x anchor dicerminkan (frameW - x),
 * sudut dikali -1, flipX true, dan originX = 1 - grip.x.
 */
export function getHeldTransform({
  frameLeft,
  frameTop,
  frameW = PLAYER_W,
  anchor,
  facing = 1,
  grip = { x: 0.5, y: 0.5 },
}) {
  const flipX = facing < 0;
  const ax = flipX ? frameW - anchor.x : anchor.x;
  const rawAngle = anchor.angle ?? 0;
  const angleDeg = flipX ? -rawAngle : rawAngle;
  return {
    x: frameLeft + ax,
    y: frameTop + anchor.y,
    angleDeg: angleDeg === 0 ? 0 : angleDeg,
    flipX,
    originX: flipX ? 1 - grip.x : grip.x,
    originY: grip.y,
  };
}

/**
 * Validasi struktur data handAnchors.json.
 * Mengembalikan array pesan error (kosong jika valid).
 */
export function validateAnchors(data, frameCounts) {
  const errors = [];
  if (!data || typeof data !== 'object') {
    errors.push('Data anchor harus berupa objek.');
    return errors;
  }

  for (const [sheetKey, frames] of Object.entries(data)) {
    if (!frames || typeof frames !== 'object') {
      errors.push(`${sheetKey}: data frame harus berupa objek.`);
      continue;
    }
    const maxFrames = frameCounts?.[sheetKey];
    for (const [frameKey, entry] of Object.entries(frames)) {
      const idx = Number(frameKey);
      if (!Number.isInteger(idx) || idx < 0 || (typeof maxFrames === 'number' && idx >= maxFrames)) {
        errors.push(`${sheetKey}[${frameKey}]: indeks frame di luar jangkauan.`);
      }
      if (!entry || typeof entry !== 'object') {
        errors.push(`${sheetKey}[${frameKey}]: entry harus berupa objek.`);
        continue;
      }
      if (typeof entry.x !== 'number' || Number.isNaN(entry.x) || entry.x < 0 || entry.x > PLAYER_W) {
        errors.push(`${sheetKey}[${frameKey}].x di luar batas 0..${PLAYER_W}.`);
      }
      if (typeof entry.y !== 'number' || Number.isNaN(entry.y) || entry.y < 0 || entry.y > PLAYER_H) {
        errors.push(`${sheetKey}[${frameKey}].y di luar batas 0..${PLAYER_H}.`);
      }
      if (typeof entry.angle !== 'number' || Number.isNaN(entry.angle) || entry.angle < -360 || entry.angle > 360) {
        errors.push(`${sheetKey}[${frameKey}].angle bukan angka valid (-360..360).`);
      }
    }
  }

  return errors;
}

/**
 * Hitung offset mengambang item di tangan saat diam.
 * dy > 0 berarti turun. dAngle memakai fase +pi/2.
 */
export function getFloatOffset(timeSec, amplitudePx, periodSec, angleDeg) {
  if (!periodSec || periodSec <= 0) {
    return { dy: 0, dAngle: 0 };
  }
  const phase = (2 * Math.PI * timeSec) / periodSec;
  const dy = Math.sin(phase) * amplitudePx;
  const dAngle = Math.sin(phase + Math.PI / 2) * angleDeg;
  return {
    dy: dy === 0 ? 0 : dy,
    dAngle: dAngle === 0 ? 0 : dAngle,
  };
}

/**
 * True jika player diam di tanah dan tidak sedang mengayun, poke, atau lompat.
 */
export function isFloatIdle({ onGround, speedX, swinging, poking, jumpAnimActive }) {
  return Boolean(onGround) && Math.abs(speedX ?? 0) < 1 && !swinging && !poking && !jumpAnimActive;
}

/**
 * Gerakkan weight mengambang (0..1) menuju 1 saat idle atau 0 saat tidak idle
 * dengan laju dt / blendTime.
 */
export function stepFloatWeight(weight, idle, dt, blendTime) {
  const target = idle ? 1 : 0;
  if (!blendTime || blendTime <= 0) return target;
  const step = Math.max(0, dt) / blendTime;
  if (idle) return Math.min(1, weight + step);
  return Math.max(0, weight - step);
}
