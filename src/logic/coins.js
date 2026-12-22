import { COIN_ITEM_ID, COIN_COMPACT_THRESHOLD } from '../config.js';
import { countItem, canAddItem, addItem, removeItem } from './inventory.js';

function isValidInventory(inv) {
  return Boolean(inv && Array.isArray(inv.slots));
}

export function getCoinCount(inv) {
  if (!isValidInventory(inv)) return 0;
  return countItem(inv, COIN_ITEM_ID);
}

export function canAfford(inv, price) {
  if (!Number.isInteger(price) || price < 0) return false;
  return getCoinCount(inv) >= price;
}

export function spendCoins(inv, price) {
  if (!isValidInventory(inv) || !Number.isInteger(price) || price < 0) {
    return { ok: false, spent: 0 };
  }
  if (price === 0) {
    return { ok: true, spent: 0 };
  }
  if (getCoinCount(inv) < price) {
    return { ok: false, spent: 0 };
  }
  const ok = removeItem(inv, COIN_ITEM_ID, price);
  return { ok, spent: ok ? price : 0 };
}

export function canEarnCoins(inv, amount) {
  if (!isValidInventory(inv) || !Number.isInteger(amount) || amount < 0) {
    return false;
  }
  if (amount === 0) return true;
  return canAddItem(inv, COIN_ITEM_ID, amount);
}

export function earnCoins(inv, amount) {
  if (!isValidInventory(inv) || !Number.isInteger(amount) || amount <= 0) {
    return { added: 0, remainder: 0 };
  }
  const remainder = addItem(inv, COIN_ITEM_ID, amount);
  return {
    added: amount - remainder,
    remainder,
  };
}

export function formatCoins(n, compactThreshold = COIN_COMPACT_THRESHOLD) {
  if (!Number.isFinite(n) || n < 0) return '0';
  const val = Math.floor(n);
  const threshold = Number.isFinite(compactThreshold) && compactThreshold > 0
    ? compactThreshold
    : COIN_COMPACT_THRESHOLD;

  if (val >= threshold) {
    const rounded = Math.round((val / 1000000) * 10) / 10;
    if (Number.isInteger(rounded)) {
      return `${rounded} jt`;
    }
    return `${rounded.toFixed(1).replace('.', ',')} jt`;
  }

  return String(val).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function diffCoins(prev, next) {
  if (!Number.isFinite(prev) || !Number.isFinite(next)) return 0;
  return Math.floor(next) - Math.floor(prev);
}

export function createPopupState() {
  return { pending: 0, firstMs: null, lastMs: null };
}

export function addPopupDelta(state, delta, nowMs, mergeMs) {
  const base = state && typeof state === 'object' && Number.isFinite(state.pending)
    ? {
        pending: Math.trunc(state.pending),
        firstMs: Number.isFinite(state.firstMs) ? state.firstMs : null,
        lastMs: Number.isFinite(state.lastMs) ? state.lastMs : null,
      }
    : createPopupState();

  if (!Number.isFinite(delta) || !Number.isFinite(nowMs)) {
    return { state: base, flush: [] };
  }
  const d = Math.trunc(delta);
  if (d === 0) {
    return { state: base, flush: [] };
  }

  if (base.pending === 0 || base.firstMs === null) {
    return {
      state: { pending: d, firstMs: nowMs, lastMs: nowMs },
      flush: [],
    };
  }

  const sameSign = (base.pending > 0 && d > 0) || (base.pending < 0 && d < 0);
  const windowMs = Number.isFinite(mergeMs) && mergeMs >= 0 ? mergeMs : 0;
  const withinWindow = nowMs - base.firstMs <= windowMs;

  if (sameSign && withinWindow) {
    return {
      state: {
        pending: base.pending + d,
        firstMs: base.firstMs,
        lastMs: nowMs,
      },
      flush: [],
    };
  }

  return {
    state: { pending: d, firstMs: nowMs, lastMs: nowMs },
    flush: [{ delta: base.pending }],
  };
}

export function flushDuePopups(state, nowMs, mergeMs) {
  const base = state && typeof state === 'object' && Number.isFinite(state.pending)
    ? {
        pending: Math.trunc(state.pending),
        firstMs: Number.isFinite(state.firstMs) ? state.firstMs : null,
        lastMs: Number.isFinite(state.lastMs) ? state.lastMs : null,
      }
    : createPopupState();

  if (base.pending === 0 || base.firstMs === null || !Number.isFinite(nowMs)) {
    return { state: base, flush: [] };
  }

  const windowMs = Number.isFinite(mergeMs) && mergeMs >= 0 ? mergeMs : 0;
  if (nowMs - base.firstMs >= windowMs) {
    return {
      state: createPopupState(),
      flush: [{ delta: base.pending }],
    };
  }

  return { state: base, flush: [] };
}
