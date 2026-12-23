import { createRng } from './worldgen.js';

export function isBodyInLeaves(world, bodyRect, leafId = 7, tileSize = 32) {
  if (!world || world.length === 0 || !bodyRect || tileSize <= 0) return false;
  const height = world.length;
  const width = world[0]?.length ?? 0;
  if (width === 0) return false;

  const c0 = Math.max(0, Math.floor(bodyRect.x / tileSize));
  const c1 = Math.min(width - 1, Math.floor((bodyRect.x + bodyRect.w) / tileSize));
  const r0 = Math.max(0, Math.floor(bodyRect.y / tileSize));
  const r1 = Math.min(height - 1, Math.floor((bodyRect.y + bodyRect.h) / tileSize));

  for (let r = r0; r <= r1; r += 1) {
    const row = world[r];
    if (!row) continue;
    for (let c = c0; c <= c1; c += 1) {
      if (row[c] === leafId) return true;
    }
  }
  return false;
}

export function getLeafMovementFactors({
  inLeaves = false,
  moveFactor = 0.75,
  jumpFactor = 0.85,
  fallFactor = 0.6,
} = {}) {
  if (!inLeaves) {
    return { move: 1, jump: 1, fall: 1 };
  }
  return {
    move: Number.isFinite(moveFactor) ? moveFactor : 0.75,
    jump: Number.isFinite(jumpFactor) ? jumpFactor : 0.85,
    fall: Number.isFinite(fallFactor) ? fallFactor : 0.6,
  };
}

export function shouldTriggerLeafRustle({ wasInside = false, isInside = false, isMoving = false } = {}) {
  if (wasInside !== isInside) return true;
  if (isInside && isMoving) return true;
  return false;
}

export function getLeafTargetAlpha(isNear = false, nearAlpha = 0.45) {
  if (!isNear) return 1;
  return Number.isFinite(nearAlpha) ? Math.max(0.1, Math.min(1, nearAlpha)) : 0.45;
}

export function buildTreeCanopyLayout({
  trunkCol,
  topRow,
  seed = 1337,
  tileSize = 32,
}) {
  const treeSeed = ((seed >>> 0) ^ Math.imul(trunkCol + 17, 73856093) ^ Math.imul(topRow + 31, 19349663)) >>> 0;
  const rng = createRng(treeSeed);
  const cx = trunkCol * tileSize + tileSize / 2;
  const cy = topRow * tileSize + tileSize / 2;

  const jitter = (amp) => Math.round((rng() * 2 - 1) * amp);
  const pickFrame = () => Math.floor(rng() * 3);

  // Overlapping lush layout:
  // - 3 large clumps (72x72, inner 64x64) form the solid rounded crown core
  // - 6 small clumps (40x40, inner 32x32) fill outer shoulders, top tuft & lower puffs
  const clumps = [
    // Back/outer small side puffs for irregular protruding edges
    { kind: 'small', ox: -54, oy: 10, jx: 5, jy: 5 },
    { kind: 'small', ox: 54, oy: 10, jx: 5, jy: 5 },
    { kind: 'small', ox: -40, oy: 26, jx: 5, jy: 4 },
    { kind: 'small', ox: 40, oy: 26, jx: 5, jy: 4 },
    // Core large 64x64 clumps overlapping tightly (zero holes, no boxy grid)
    { kind: 'large', ox: -28, oy: 6, jx: 4, jy: 4 },
    { kind: 'large', ox: 28, oy: 6, jx: 4, jy: 4 },
    { kind: 'large', ox: 0, oy: -14, jx: 5, jy: 4 },
    // Front detail small puffs on crown & shoulder
    { kind: 'small', ox: -16, oy: -32, jx: 6, jy: 4 },
    { kind: 'small', ox: 18, oy: -28, jx: 6, jy: 4 },
  ];

  return clumps.map((spec, idx) => ({
    id: `${trunkCol},${topRow}:${idx}`,
    kind: spec.kind,
    frame: pickFrame(),
    x: cx + spec.ox + jitter(spec.jx),
    y: cy + spec.oy + jitter(spec.jy),
    phase: rng() * Math.PI * 2,
    flipX: rng() < 0.5,
  }));
}
