import { HAND_FALLBACK_ANCHOR, PLAYER_W, PLAYER_H } from '../config.js';

export function getSwingProgress(elapsed, swingTime) {
  if (!swingTime || swingTime <= 0 || !elapsed || elapsed <= 0) return 0;
  return (elapsed % swingTime) / swingTime;
}

export const DEFAULT_SWING_TIME = 0.35;

export function getEffectiveSwingTime(itemDef, fallback = DEFAULT_SWING_TIME) {
  return Number.isFinite(itemDef?.swingTime) && itemDef.swingTime > 0
    ? itemDef.swingTime
    : fallback;
}

export function shouldSwing({ leftDown, overUI, panelOpen, holdingItem }) {
  return Boolean(leftDown) && !overUI && !panelOpen && !holdingItem;
}

export function getAnchor(data, sheetKey, frameIndex, fallback = HAND_FALLBACK_ANCHOR) {
  const raw = data?.[sheetKey]?.[String(frameIndex)];
  if (!raw) {
    return {
      x: fallback.x,
      y: fallback.y,
      angle: fallback.angle ?? 0,
      hidden: Boolean(fallback.hidden),
      swingOnly: Boolean(fallback.swingOnly),
    };
  }
  return {
    x: typeof raw.x === 'number' ? raw.x : fallback.x,
    y: typeof raw.y === 'number' ? raw.y : fallback.y,
    angle: typeof raw.angle === 'number' ? raw.angle : (fallback.angle ?? 0),
    hidden: Boolean(raw.hidden),
    swingOnly: Boolean(raw.swingOnly),
  };
}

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
      if (entry.hidden !== undefined && typeof entry.hidden !== 'boolean') {
        errors.push(`${sheetKey}[${frameKey}].hidden harus berupa boolean.`);
      }
      if (entry.swingOnly !== undefined && typeof entry.swingOnly !== 'boolean') {
        errors.push(`${sheetKey}[${frameKey}].swingOnly harus berupa boolean.`);
      }
      if (entry.hidden === true && entry.swingOnly === true) {
        errors.push(`${sheetKey}[${frameKey}]: hidden dan swingOnly tidak boleh keduanya true.`);
      }
    }
  }

  return errors;
}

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

export function isFloatIdle({ onGround, speedX, swinging, poking, jumpAnimActive }) {
  return Boolean(onGround) && Math.abs(speedX ?? 0) < 1 && !swinging && !poking && !jumpAnimActive;
}

export function stepFloatWeight(weight, idle, dt, blendTime) {
  const target = idle ? 1 : 0;
  if (!blendTime || blendTime <= 0) return target;
  const step = Math.max(0, dt) / blendTime;
  if (idle) return Math.min(1, weight + step);
  return Math.max(0, weight - step);
}

export function getSwingAngleDeg(progress, startDeg, endDeg) {
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  return startDeg + (endDeg - startDeg) * p;
}

export function shouldShowHeld({ anchor, swinging = false, poking = false }) {
  if (!anchor) return true;
  if (anchor.hidden) return false;
  if (anchor.swingOnly) return Boolean(swinging || poking);
  return true;
}

export function getCrouchSwingTransform({
  progress = 0,
  facing = 1,
  startDeg = -45,
  endDeg = 60,
  thrustPx = 5,
}) {
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const dir = facing < 0 ? -1 : 1;
  const rawAngle = getSwingAngleDeg(p, startDeg, endDeg);
  const dAngleDeg = dir < 0 ? -rawAngle : rawAngle;
  const thrust = Math.sin(p * Math.PI) * thrustPx;
  const dx = thrust * dir;
  const dy = -thrust * 0.5;
  return {
    dAngleDeg: dAngleDeg === 0 ? 0 : dAngleDeg,
    dx: dx === 0 ? 0 : dx,
    dy: dy === 0 ? 0 : dy,
  };
}

export function didCrossSwingImpact(prevProgress, nowProgress, impactAt = 0.5) {
  if (
    !Number.isFinite(prevProgress) ||
    !Number.isFinite(nowProgress) ||
    !Number.isFinite(impactAt)
  ) {
    return false;
  }
  if (nowProgress === prevProgress) return false;
  if (nowProgress > prevProgress) {
    return prevProgress < impactAt && nowProgress >= impactAt;
  }
  return prevProgress < impactAt || nowProgress >= impactAt;
}

const MAX_SWING_DT_SEC = 0.25;

export function createSwingState() {
  return {
    active: false,
    elapsed: 0,
    cycle: 0,
  };
}

export function stepSwingState(state, { wantSwing = false, dtSec = 0, swingTime = 0 } = {}) {
  const base = state ?? createSwingState();
  const safeDt = Number.isFinite(dtSec) && dtSec > 0 ? Math.min(dtSec, MAX_SWING_DT_SEC) : 0;

  if (!Number.isFinite(swingTime) || swingTime <= 0) {
    return {
      state: { active: false, elapsed: 0, cycle: base.cycle ?? 0 },
      started: false,
      completed: false,
      progress: 0,
      prevProgress: 0,
    };
  }

  if (!base.active) {
    if (wantSwing) {
      return {
        state: { active: true, elapsed: 0, cycle: (base.cycle ?? 0) + 1 },
        started: true,
        completed: false,
        progress: 0,
        prevProgress: 0,
      };
    }
    return {
      state: { active: false, elapsed: 0, cycle: base.cycle ?? 0 },
      started: false,
      completed: false,
      progress: 0,
      prevProgress: 0,
    };
  }

  const prevProgress = Math.max(0, Math.min(1, (base.elapsed ?? 0) / swingTime));
  const nextElapsed = (base.elapsed ?? 0) + safeDt;

  if (nextElapsed >= swingTime) {
    if (wantSwing) {
      const wrappedElapsed = (nextElapsed - swingTime) % swingTime;
      return {
        state: { active: true, elapsed: wrappedElapsed, cycle: (base.cycle ?? 0) + 1 },
        started: true,
        completed: true,
        progress: Math.min(1, wrappedElapsed / swingTime),
        prevProgress,
      };
    }
    return {
      state: { active: false, elapsed: 0, cycle: base.cycle ?? 0 },
      started: false,
      completed: true,
      progress: 1,
      prevProgress,
    };
  }

  return {
    state: { active: true, elapsed: nextElapsed, cycle: base.cycle ?? 0 },
    started: false,
    completed: false,
    progress: Math.min(1, nextElapsed / swingTime),
    prevProgress,
  };
}

export function didCrossImpact(prevProgress, nowProgress, impactAt = 0.5, { wrapped = false } = {}) {
  if (
    !Number.isFinite(prevProgress) ||
    !Number.isFinite(nowProgress) ||
    !Number.isFinite(impactAt)
  ) {
    return false;
  }
  if (wrapped) {
    return prevProgress < impactAt || impactAt <= nowProgress;
  }
  return prevProgress < impactAt && impactAt <= nowProgress;
}
