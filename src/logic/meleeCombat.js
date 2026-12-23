import { rectsOverlap } from './building.js';
import { getAttackDamage } from './combat.js';
import {
  HAND_DAMAGE,
  HAND_REACH_PX,
  HAND_HIT_HEIGHT_PX,
  HAND_KNOCKBACK,
} from '../config.js';

export { rectsOverlap };

const HITBOX_VERTICAL_MARGIN_PX = 8;

export function getAimDirection({ anchorX, anchorY, targetX, targetY, fallbackFacing = 1 }) {
  if (
    !Number.isFinite(anchorX) ||
    !Number.isFinite(anchorY) ||
    !Number.isFinite(targetX) ||
    !Number.isFinite(targetY)
  ) {
    return fallbackFacing < 0 ? 'left' : 'right';
  }
  const dx = targetX - anchorX;
  const dy = targetY - anchorY;
  if (dx === 0 && dy === 0) {
    return fallbackFacing < 0 ? 'left' : 'right';
  }
  if (Math.abs(dy) > Math.abs(dx)) {
    return dy < 0 ? 'up' : 'down';
  }
  return dx < 0 ? 'left' : 'right';
}

export function getAttackHitbox({ bodyRect, facing = 1, aimDir = null, reachPx = 0, hitHeightPx = 0 }) {
  if (!bodyRect) {
    return { x: 0, y: 0, w: 0, h: 0 };
  }
  const reach = Number.isFinite(reachPx) && reachPx > 0 ? reachPx : 0;
  const maxSpan = bodyRect.h + HITBOX_VERTICAL_MARGIN_PX * 2;
  const rawSpan = Number.isFinite(hitHeightPx) && hitHeightPx > 0 ? hitHeightPx : 0;
  const span = Math.min(rawSpan, Math.max(0, maxSpan));
  const centerX = bodyRect.x + bodyRect.w / 2;
  const centerY = bodyRect.y + bodyRect.h / 2;
  const dir = aimDir ?? (facing < 0 ? 'left' : 'right');

  if (dir === 'up') {
    return {
      x: centerX - span / 2,
      y: bodyRect.y - reach,
      w: span,
      h: reach,
    };
  }
  if (dir === 'down') {
    return {
      x: centerX - span / 2,
      y: bodyRect.y + bodyRect.h,
      w: span,
      h: reach,
    };
  }
  if (dir === 'left') {
    return {
      x: bodyRect.x - reach,
      y: centerY - span / 2,
      w: reach,
      h: span,
    };
  }
  return {
    x: bodyRect.x + bodyRect.w,
    y: centerY - span / 2,
    w: reach,
    h: span,
  };
}

export function createSwingHitTracker() {
  return {
    swingId: 0,
    hitBySwing: new Map(),
  };
}

export function startSwing(tracker) {
  if (!tracker) return tracker;
  tracker.swingId += 1;
  tracker.hitBySwing.clear();
  return tracker;
}

export function canHit(tracker, enemyId) {
  if (!tracker || enemyId === undefined || enemyId === null) return false;
  return tracker.hitBySwing.get(enemyId) !== tracker.swingId;
}

export function markHit(tracker, enemyId) {
  if (!tracker || enemyId === undefined || enemyId === null) return tracker;
  tracker.hitBySwing.set(enemyId, tracker.swingId);
  return tracker;
}

export function selectHits({ hitbox, enemies, tracker, maxTargets = 3 }) {
  if (!hitbox || !Array.isArray(enemies) || enemies.length === 0 || maxTargets <= 0) {
    return [];
  }
  const hcx = hitbox.x + hitbox.w / 2;
  const hcy = hitbox.y + hitbox.h / 2;

  const hits = [];
  for (const enemy of enemies) {
    if (!enemy || !enemy.alive || !enemy.rect) continue;
    if (tracker && !canHit(tracker, enemy.id)) continue;
    if (!rectsOverlap(hitbox, enemy.rect)) continue;
    const ecx = enemy.rect.x + enemy.rect.w / 2;
    const ecy = enemy.rect.y + enemy.rect.h / 2;
    const dx = ecx - hcx;
    const dy = ecy - hcy;
    hits.push({ enemy, distSq: dx * dx + dy * dy });
  }

  hits.sort((a, b) => a.distSq - b.distSq);
  return hits.slice(0, maxTargets).map((entry) => entry.enemy);
}

export function getEnemyKnockback({
  enemyX,
  playerX,
  speed = 0,
  speedY = 0,
  fallbackDir = 1,
  knockbackResist = 1,
}) {
  const diff = Number.isFinite(enemyX) && Number.isFinite(playerX) ? enemyX - playerX : 0;
  let dir;
  if (diff > 0) {
    dir = 1;
  } else if (diff < 0) {
    dir = -1;
  } else {
    dir = fallbackDir < 0 ? -1 : 1;
  }
  const resist = Number.isFinite(knockbackResist)
    ? Math.max(0, Math.min(1, knockbackResist))
    : 1;
  const rawVx = dir * (Number.isFinite(speed) ? speed : 0) * resist;
  const rawVy = -(Number.isFinite(speedY) ? speedY : 0) * resist;
  return {
    vx: rawVx === 0 ? 0 : rawVx,
    vy: rawVy === 0 ? 0 : rawVy,
  };
}

export function formatDamageText(amount, { crit = false } = {}) {
  if (!Number.isFinite(amount) || amount <= 0) {
    return '';
  }
  const val = Math.max(1, Math.round(amount));
  return crit ? `${val}` : `${val}`;
}

export function getAttackProfile(itemId, items, config = {}) {
  const handDamage = config.HAND_DAMAGE ?? HAND_DAMAGE;
  const handReachPx = config.HAND_REACH_PX ?? HAND_REACH_PX;
  const handHitHeightPx = config.HAND_HIT_HEIGHT_PX ?? HAND_HIT_HEIGHT_PX;
  const handKnockback = config.HAND_KNOCKBACK ?? HAND_KNOCKBACK;

  const def = itemId && items ? items[itemId] : null;
  const hasWeaponDamage = Boolean(def && Number.isFinite(def.damage) && def.damage > 0);
  if (!hasWeaponDamage) {
    return {
      damage: handDamage,
      reachPx: handReachPx,
      hitHeightPx: handHitHeightPx,
      knockback: handKnockback,
    };
  }

  return {
    damage: getAttackDamage(itemId, items, handDamage),
    reachPx: Number.isFinite(def.reachPx) && def.reachPx > 0 ? def.reachPx : handReachPx,
    hitHeightPx: Number.isFinite(def.hitHeightPx) && def.hitHeightPx > 0 ? def.hitHeightPx : handHitHeightPx,
    knockback: Number.isFinite(def.knockback) && def.knockback >= 0 ? def.knockback : handKnockback,
  };
}
