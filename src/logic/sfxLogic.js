import { TILE_BY_ID } from '../data/tiles.js';
import {
  SFX_LAND_MIN_SPEED,
  SFX_LAND_MAX_SPEED,
  SFX_STEP_DISTANCE_PX,
  CRAWL_SPEED_FACTOR,
} from '../config.js';

const HIT_NAMES = {
  dirt: 'hit_dirt',
  stone: 'hit_stone',
  ore: 'hit_ore',
  wood: 'hit_wood',
};

const BREAK_NAMES = {
  dirt: 'break_dirt',
  stone: 'break_stone',
  ore: 'break_ore',
  wood: 'break_wood',
};

const STEP_NAMES = {
  dirt: 'step_dirt',
  stone: 'step_stone',
  wood: 'step_wood',
  ore: 'step_stone',
};

/**
 * Ambil material audio tile dari TILE_BY_ID. Leaves dan udara (-1) -> null.
 */
export function getTileMaterial(tileId) {
  if (tileId === null || tileId === undefined || tileId < 0) return null;
  return TILE_BY_ID[tileId]?.material ?? null;
}

export function getHitSoundName(material) {
  if (!material) return null;
  return HIT_NAMES[material] ?? null;
}

export function getBreakSoundName(material) {
  if (!material) return null;
  return BREAK_NAMES[material] ?? null;
}

export function getStepSoundName(material) {
  if (!material) return 'step_dirt';
  return STEP_NAMES[material] ?? 'step_stone';
}

/**
 * Rasio nada acak di sekitar centerRatio +/- spread.
 */
export function pickPitch(rng, centerRatio = 1, spread = 0.08) {
  const r = typeof rng === 'function' ? rng() : Math.random();
  return centerRatio + (r * 2 - 1) * spread;
}

/**
 * Throttle per nama suara. minIntervalMs bisa berupa angka atau peta { [name]: ms }.
 */
export function createThrottle(minIntervalMs = 0) {
  const lastPlayed = new Map();
  const isMap = typeof minIntervalMs === 'object' && minIntervalMs !== null;

  return {
    allow(name, nowMs) {
      const interval = isMap ? (minIntervalMs[name] ?? 0) : minIntervalMs;
      if (interval <= 0) {
        lastPlayed.set(name, nowMs);
        return true;
      }
      const prev = lastPlayed.get(name);
      if (prev !== undefined && nowMs - prev < interval) {
        return false;
      }
      lastPlayed.set(name, nowMs);
      return true;
    },
  };
}

/**
 * Jarak piksel antar langkah kaki. Lebih panjang saat crouch/crawl.
 */
export function getStepInterval({
  stance = 'stand',
  baseDistancePx = SFX_STEP_DISTANCE_PX,
  crawlFactor = CRAWL_SPEED_FACTOR,
}) {
  if (stance === 'crouch') {
    const factor = crawlFactor > 0 ? Math.min(1, crawlFactor) : 0.45;
    return baseDistancePx / factor;
  }
  return baseDistancePx;
}

/**
 * Akumulasi jarak tempuh horizontal. Mengembalikan { acc, stepped }.
 */
export function stepAccumulator(acc, dx, interval) {
  if (!interval || interval <= 0) {
    return { acc: 0, stepped: false };
  }
  const next = acc + Math.abs(dx);
  if (next >= interval) {
    return { acc: next % interval, stepped: true };
  }
  return { acc: next, stepped: false };
}

/**
 * Volume suara mendarat berdasarkan kecepatan jatuh vertikal.
 */
export function getLandVolume(
  fallSpeed,
  minSpeed = SFX_LAND_MIN_SPEED,
  maxSpeed = SFX_LAND_MAX_SPEED
) {
  if (!Number.isFinite(fallSpeed) || fallSpeed <= minSpeed) return 0;
  if (fallSpeed >= maxSpeed) return 1;
  return (fallSpeed - minSpeed) / (maxSpeed - minSpeed);
}

/**
 * Step kenaikan nada saat pickup item beruntun dalam windowMs.
 */
export function getPickupPitchStep(timeSinceLastPickupMs, prevStep, maxStep, windowMs) {
  if (timeSinceLastPickupMs !== null && timeSinceLastPickupMs !== undefined && timeSinceLastPickupMs <= windowMs) {
    return Math.min(maxStep, prevStep + 1);
  }
  return 0;
}
