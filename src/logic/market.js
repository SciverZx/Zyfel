import {
  MARKET_MIN_MULT,
  MARKET_MAX_MULT,
  MARKET_BASE_MULT,
  MARKET_SELL_IMPACT,
  MARKET_RECOVERY_PER_MIN,
  MARKET_SPREAD,
  ZYFEL_CORE_ITEM_ID,
  ZYFEL_CORE_PRICE,
} from '../config.js';
import { ITEMS } from '../data/items.js';

export {
  MARKET_MIN_MULT,
  MARKET_MAX_MULT,
  MARKET_BASE_MULT,
  MARKET_SELL_IMPACT,
  MARKET_RECOVERY_PER_MIN,
  MARKET_SPREAD,
  ZYFEL_CORE_ITEM_ID,
  ZYFEL_CORE_PRICE,
};

const TREND_EPSILON = 0.005;
const MULT_PRECISION = 10000;
const MS_PER_MINUTE = 60000;

export const MARKET_PRICES = {
  dirt: { sell: 1, buy: null },
  stone: { sell: 2, buy: null },
  wood: { sell: 3, buy: null },
  copper_ore: { sell: 8, buy: null },
  wood_block: { sell: 1, buy: null },
  gel: { sell: 4, buy: null },
  bat_wing: { sell: 10, buy: null },
  carrot: { sell: 12, buy: null },
  pumpkin: { sell: 35, buy: null },
  carrot_seed: { sell: 2, buy: 4 },
  pumpkin_seed: { sell: 5, buy: 10 },
  pickaxe_wood: { sell: 6, buy: null },
  pickaxe_copper: { sell: 34, buy: null },
  axe: { sell: 12, buy: null },
  hoe: { sell: 14, buy: null },
  sword_wood: { sell: 4, buy: null },
  sword_copper: { sell: 24, buy: null },
  stick: { sell: 1, buy: null },
  workbench: { sell: 4, buy: null },
  furnace: { sell: 20, buy: null },
  copper_ingot: { sell: 12, buy: null },
  carrot_soup: { sell: 18, buy: null },
  coal: { sell: 4, buy: null },
  canned_food: { sell: 14, buy: null },
  golden_carrot: { sell: 295, buy: null },
  torch: { sell: 2, buy: null },
  coal_block: { sell: 18, buy: null },
  quartz_block: { sell: 24, buy: null },
  gold_block: { sell: 280, buy: null },
  iron_fence: { sell: 6, buy: null },
  silver_bandage: { sell: 22, buy: null },
  mining_bomb: { sell: 26, buy: null },
  fertilizer: { sell: 10, buy: null },
  regen_charm: { sell: 95, buy: null },
  merchant_ring: { sell: 150, buy: null },
  grappling_hook: { sell: 320, buy: null },
  tin_ore: { sell: 9, buy: null },
  iron_ore: { sell: 16, buy: null },
  bronze_ingot: { sell: 14, buy: null },
  iron_ingot: { sell: 22, buy: null },
  pickaxe_bronze: { sell: 62, buy: null },
  sword_bronze: { sell: 58, buy: null },
  pickaxe_iron: { sell: 90, buy: null },
  sword_iron: { sell: 82, buy: null },
  iron_bucket: { sell: 48, buy: null },
  helmet_bronze: { sell: 75, buy: null },
  chestplate_bronze: { sell: 118, buy: null },
  leggings_bronze: { sell: 104, buy: null },
  helmet_iron: { sell: 116, buy: null },
  chestplate_iron: { sell: 184, buy: null },
  leggings_iron: { sell: 162, buy: null },
  boots_bronze: { sell: 60, buy: null },
  boots_iron: { sell: 94, buy: null },
  sulfur: { sell: 12, buy: null },
  quartz: { sell: 14, buy: null },
  silver_ore: { sell: 24, buy: null },
  gold_ore: { sell: 32, buy: null },
  lapis: { sell: 14, buy: null },
  pickaxe_silver: { sell: 130, buy: null },
  sword_silver: { sell: 120, buy: null },
  ruby: { sell: 50, buy: null },
  diamond: { sell: 70, buy: null },
  pickaxe_diamond: { sell: 290, buy: null },
  titanium_ore: { sell: 75, buy: null },
  damage_pendant: { sell: 220, buy: null },
  red_lantern: { sell: 95, buy: null },
  drill_diamond: { sell: 340, buy: null },
  helmet_gold: { sell: 140, buy: null },
  chestplate_gold: { sell: 220, buy: null },
  leggings_gold: { sell: 190, buy: null },
  boots_gold: { sell: 110, buy: null },
  helmet_titanium: { sell: 320, buy: null },
  chestplate_titanium: { sell: 520, buy: null },
  leggings_titanium: { sell: 440, buy: null },
  boots_titanium: { sell: 260, buy: null },
  [ZYFEL_CORE_ITEM_ID]: { sell: null, buy: ZYFEL_CORE_PRICE },
  coin: { sell: null, buy: null },
};

function roundMult(value) {
  return Math.round(value * MULT_PRECISION) / MULT_PRECISION;
}

function safeTimestamp(nowMs, fallback = 0) {
  return Number.isFinite(nowMs) && nowMs >= 0 ? nowMs : fallback;
}

export function clampMultiplier(mult, min = MARKET_MIN_MULT, max = MARKET_MAX_MULT) {
  if (!Number.isFinite(mult)) return MARKET_BASE_MULT;
  if (mult < min) return min;
  if (mult > max) return max;
  return roundMult(mult);
}

export function createMarketState(nowMs = 0, initialMultipliers = null) {
  const multipliers = {};
  if (initialMultipliers && typeof initialMultipliers === 'object') {
    for (const [itemId, val] of Object.entries(initialMultipliers)) {
      if (!Object.prototype.hasOwnProperty.call(MARKET_PRICES, itemId)) continue;
      if (MARKET_PRICES[itemId].sell === null) continue;
      multipliers[itemId] = clampMultiplier(val);
    }
  }
  return {
    multipliers,
    lastUpdateMs: safeTimestamp(nowMs, 0),
  };
}

export function getPriceEntry(itemId) {
  if (!itemId || !Object.prototype.hasOwnProperty.call(MARKET_PRICES, itemId)) {
    return null;
  }
  return MARKET_PRICES[itemId];
}

export function getMultiplier(state, itemId) {
  if (!state || !state.multipliers) return MARKET_BASE_MULT;
  const val = state.multipliers[itemId];
  if (!Number.isFinite(val)) return MARKET_BASE_MULT;
  return clampMultiplier(val);
}

export function getTrend(state, itemId) {
  const mult = getMultiplier(state, itemId);
  if (mult > MARKET_BASE_MULT + TREND_EPSILON) return 'up';
  if (mult < MARKET_BASE_MULT - TREND_EPSILON) return 'down';
  return 'flat';
}

export function getSellPrice(state, itemId) {
  const entry = getPriceEntry(itemId);
  if (!entry || entry.sell === null) return null;
  const mult = getMultiplier(state, itemId);
  return Math.max(1, Math.round(entry.sell * mult));
}

export function getBuyPrice(state, itemId) {
  const entry = getPriceEntry(itemId);
  if (!entry || entry.buy === null) return null;
  const sellPrice = getSellPrice(state, itemId);
  if (sellPrice === null) return entry.buy;
  return Math.max(entry.buy, sellPrice + 1);
}

export function getSellTotal(state, itemId, count = 1) {
  if (!Number.isInteger(count) || count <= 0) return null;
  const unit = getSellPrice(state, itemId);
  if (unit === null) return null;
  return unit * count;
}

export function getBuyTotal(state, itemId, count = 1) {
  if (!Number.isInteger(count) || count <= 0) return null;
  const unit = getBuyPrice(state, itemId);
  if (unit === null) return null;
  return unit * count;
}

export function recoverMarket(state, nowMs, opts = {}) {
  const baseState = state && typeof state === 'object' ? state : createMarketState(0);
  const lastMs = safeTimestamp(baseState.lastUpdateMs, 0);
  const nextMs = safeTimestamp(nowMs, lastMs);
  const elapsedMs = nextMs - lastMs;

  if (elapsedMs <= 0) {
    return {
      multipliers: { ...(baseState.multipliers ?? {}) },
      lastUpdateMs: lastMs,
    };
  }

  const ratePerMin = Number.isFinite(opts.ratePerMin) && opts.ratePerMin >= 0
    ? opts.ratePerMin
    : MARKET_RECOVERY_PER_MIN;
  const recovery = (elapsedMs / MS_PER_MINUTE) * ratePerMin;
  const nextMults = {};

  for (const [itemId, rawVal] of Object.entries(baseState.multipliers ?? {})) {
    if (!Object.prototype.hasOwnProperty.call(MARKET_PRICES, itemId)) continue;
    let mult = clampMultiplier(rawVal);
    if (mult < MARKET_BASE_MULT) {
      mult = Math.min(MARKET_BASE_MULT, mult + recovery);
    } else if (mult > MARKET_BASE_MULT) {
      mult = Math.max(MARKET_BASE_MULT, mult - recovery);
    }
    const rounded = roundMult(mult);
    if (rounded !== MARKET_BASE_MULT) {
      nextMults[itemId] = rounded;
    }
  }

  return {
    multipliers: nextMults,
    lastUpdateMs: nextMs,
  };
}

export function recordSale(state, itemId, count = 1, nowMs = state?.lastUpdateMs ?? 0, opts = {}) {
  const recovered = recoverMarket(state, nowMs, opts);
  const entry = getPriceEntry(itemId);
  if (!entry || entry.sell === null || !Number.isInteger(count) || count <= 0) {
    return recovered;
  }

  const impact = Number.isFinite(opts.sellImpact) && opts.sellImpact >= 0
    ? opts.sellImpact
    : MARKET_SELL_IMPACT;
  const current = getMultiplier(recovered, itemId);
  const updated = clampMultiplier(current - impact * count);

  const nextMults = { ...recovered.multipliers };
  if (updated === MARKET_BASE_MULT) {
    delete nextMults[itemId];
  } else {
    nextMults[itemId] = updated;
  }

  return {
    multipliers: nextMults,
    lastUpdateMs: recovered.lastUpdateMs,
  };
}

export function recordPurchase(state, _itemId, _count = 1, nowMs = state?.lastUpdateMs ?? 0, opts = {}) {
  return recoverMarket(state, nowMs, opts);
}

export function listSellableItems() {
  return Object.keys(MARKET_PRICES).filter((id) => MARKET_PRICES[id].sell !== null);
}

export function listBuyableItems() {
  return Object.keys(MARKET_PRICES).filter((id) => MARKET_PRICES[id].buy !== null);
}

export function serializeMarket(state) {
  const baseState = state && typeof state === 'object' ? state : createMarketState(0);
  const multipliers = {};
  for (const [itemId, rawVal] of Object.entries(baseState.multipliers ?? {})) {
    if (!Object.prototype.hasOwnProperty.call(MARKET_PRICES, itemId)) continue;
    const clamped = clampMultiplier(rawVal);
    if (clamped !== MARKET_BASE_MULT) {
      multipliers[itemId] = clamped;
    }
  }
  return {
    v: 1,
    lastUpdateMs: safeTimestamp(baseState.lastUpdateMs, 0),
    multipliers,
  };
}

export function deserializeMarket(raw) {
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return createMarketState(0);
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return createMarketState(0);
  }
  const lastUpdateMs = safeTimestamp(data.lastUpdateMs, 0);
  return createMarketState(lastUpdateMs, data.multipliers);
}

export function validateMarketPrices(items = ITEMS) {
  const errors = [];
  if (Object.prototype.hasOwnProperty.call(MARKET_PRICES, 'pickaxe_stone')) {
    errors.push('pickaxe_stone tidak boleh ada di MARKET_PRICES');
  }
  for (const id of Object.keys(items)) {
    if (!Object.prototype.hasOwnProperty.call(MARKET_PRICES, id)) {
      errors.push(`Item "${id}" belum ada di MARKET_PRICES`);
    }
  }
  for (const [id, entry] of Object.entries(MARKET_PRICES)) {
    if (!Object.prototype.hasOwnProperty.call(items, id)) {
      errors.push(`MARKET_PRICES memiliki item tak dikenal "${id}"`);
    }
    if (entry.sell !== null && (!Number.isInteger(entry.sell) || entry.sell <= 0)) {
      errors.push(`Harga jual "${id}" tidak valid: ${entry.sell}`);
    }
    if (entry.buy !== null && (!Number.isInteger(entry.buy) || entry.buy <= 0)) {
      errors.push(`Harga beli "${id}" tidak valid: ${entry.buy}`);
    }
    if (entry.sell !== null && entry.buy !== null) {
      const maxSell = Math.max(1, Math.round(entry.sell * MARKET_MAX_MULT));
      if (entry.buy <= maxSell) {
        errors.push(`Harga beli "${id}" (${entry.buy}) harus > harga jual maks (${maxSell})`);
      }
    }
  }
  return errors;
}
