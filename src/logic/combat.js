
const REGEN_MAX_DT_SEC = 0.25;

export function createHealth(max) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 0;
  return {
    hp: safeMax,
    max: safeMax,
    invulnUntilMs: 0,
    lastDamageMs: -Infinity,
    regenCarry: 0,
  };
}

export function isDead(h) {
  return !h || h.hp <= 0;
}

export function calculateDamage(base, defense = 0) {
  if (!Number.isFinite(base) || base <= 0) {
    return 0;
  }
  const safeDefense = Number.isFinite(defense) ? defense : 0;
  return Math.max(1, Math.floor(base - safeDefense));
}

export function canTakeDamage(h, nowMs) {
  if (!h || h.hp <= 0) return false;
  if (!Number.isFinite(nowMs)) return false;
  return nowMs >= h.invulnUntilMs;
}

export function applyDamage(h, amount, nowMs, { invulnMs = 0 } = {}) {
  if (
    !h ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !canTakeDamage(h, nowMs)
  ) {
    return { health: h, dealt: 0, killed: false, blocked: true };
  }

  const dealt = Math.min(amount, h.hp);
  const nextHp = Math.max(0, h.hp - dealt);
  const safeInvuln = Number.isFinite(invulnMs) && invulnMs > 0 ? invulnMs : 0;
  const killed = nextHp <= 0;

  return {
    health: {
      ...h,
      hp: nextHp,
      lastDamageMs: nowMs,
      invulnUntilMs: nowMs + safeInvuln,
      regenCarry: 0,
    },
    dealt,
    killed,
    blocked: false,
  };
}

export function heal(h, amount) {
  if (!h || h.hp <= 0 || !Number.isFinite(amount) || amount <= 0) {
    return h;
  }
  const nextHp = Math.min(h.max, h.hp + amount);
  if (nextHp === h.hp) return h;
  return {
    ...h,
    hp: nextHp,
  };
}

export function stepRegen(h, nowMs, dtSec, { delayMs = 0, perSec = 0 } = {}) {
  if (!h || h.hp <= 0 || h.hp >= h.max) return h;
  if (!Number.isFinite(nowMs) || !Number.isFinite(dtSec) || dtSec <= 0) return h;
  if (!Number.isFinite(perSec) || perSec <= 0) return h;
  if (nowMs - h.lastDamageMs < delayMs) return h;

  const clampedDt = Math.min(REGEN_MAX_DT_SEC, dtSec);
  const carry = (Number.isFinite(h.regenCarry) ? h.regenCarry : 0) + perSec * clampedDt;
  const gain = Math.floor(carry);
  const nextCarry = carry - gain;
  const nextHp = gain > 0 ? Math.min(h.max, h.hp + gain) : h.hp;

  if (nextHp === h.hp && nextCarry === h.regenCarry) {
    return h;
  }

  return {
    ...h,
    hp: nextHp,
    regenCarry: nextHp >= h.max ? 0 : nextCarry,
  };
}

export function getKnockback({ sourceX, targetX, speedX, speedY, fallbackDir = 1 }) {
  const diff = Number.isFinite(sourceX) && Number.isFinite(targetX) ? targetX - sourceX : 0;
  let dir;
  if (diff > 0) {
    dir = 1;
  } else if (diff < 0) {
    dir = -1;
  } else {
    dir = fallbackDir < 0 ? -1 : 1;
  }
  const vx = dir * (Number.isFinite(speedX) ? speedX : 0);
  const vy = -(Number.isFinite(speedY) ? speedY : 0);
  return { vx, vy };
}

export function isBlinkVisible(nowMs, invulnUntilMs, periodMs) {
  if (!Number.isFinite(nowMs) || !Number.isFinite(invulnUntilMs) || nowMs >= invulnUntilMs) {
    return true;
  }
  const safePeriod = Number.isFinite(periodMs) && periodMs > 0 ? periodMs : 80;
  const bucket = Math.floor(nowMs / safePeriod);
  return bucket % 2 === 1;
}

export function getHpRatio(h) {
  if (!h || !Number.isFinite(h.max) || h.max <= 0) return 0;
  return Math.max(0, Math.min(1, h.hp / h.max));
}

export function getHpLevel(ratio) {
  if (ratio > 0.5) return 'high';
  if (ratio > 0.25) return 'mid';
  return 'low';
}

export function getAttackDamage(itemId, items, handDamage = 1, targetType = null) {
  const def = itemId && items ? items[itemId] : null;
  if (def && Number.isFinite(def.damage) && def.damage > 0) {
    const mult = def.bonusVsEnemies && targetType && Number.isFinite(def.bonusVsEnemies[targetType])
      ? def.bonusVsEnemies[targetType]
      : 1;
    return Math.round(def.damage * mult);
  }
  return handDamage;
}
