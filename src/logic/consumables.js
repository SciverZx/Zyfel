import { ITEMS } from '../data/items.js';
import { heal } from './combat.js';

export function isConsumable(itemId, items = ITEMS) {
  const def = items?.[itemId];
  return Boolean(def && Number.isFinite(def.healAmount) && def.healAmount > 0);
}

export function canConsume(health, itemId, items = ITEMS) {
  if (!health || health.hp <= 0 || health.hp >= health.max) return false;
  return isConsumable(itemId, items);
}

export function applyConsumable(health, itemId, nowMs = 0, items = ITEMS) {
  const def = items?.[itemId];
  if (!canConsume(health, itemId, items)) {
    return { consumed: false, health, healed: 0, regenBonus: null };
  }
  const nextHealth = heal(health, def.healAmount);
  const healed = nextHealth.hp - health.hp;
  let regenBonus = null;
  if (def.regenBonus && Number.isFinite(def.regenBonus.perSec) && Number.isFinite(def.regenBonus.durationSec)) {
    regenBonus = {
      perSec: def.regenBonus.perSec,
      untilMs: nowMs + def.regenBonus.durationSec * 1000,
    };
  }
  return {
    consumed: true,
    health: nextHealth,
    healed,
    regenBonus,
  };
}
