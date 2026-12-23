import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { ITEMS } from '../data/items.js';
import {
  canAddItem,
  addItem,
  countItem,
  removeItem,
} from './inventory.js';
import {
  getCoinCount,
  canAfford,
  spendCoins,
  earnCoins,
} from './coins.js';
import {
  getMultiplier,
  getTrend,
  getBuyPrice,
  getSellPrice,
  getBuyTotal,
  getSellTotal,
  listBuyableItems,
  listSellableItems,
  recordPurchase,
  recordSale,
} from './market.js';
import { getMerchantSellPrice } from './accessories.js';

export const SHOP_VISIBLE_ROWS = 5;
export const SHOP_PANEL_W = 420;
export const SHOP_PANEL_H = 264;
export const SHOP_HEADER_H = 28;
export const SHOP_TAB_H = 22;
export const SHOP_ROW_H = 34;
export const SHOP_ROW_GAP = 4;
export const SHOP_PADDING = 10;

export function formatTrendBadge(trend, mult = 1) {
  const pct = Math.round((Number.isFinite(mult) ? mult : 1) * 100);
  if (trend === 'up') {
    return { symbol: '▲', color: '#64d86b', label: `▲ ${pct}%` };
  }
  if (trend === 'down') {
    return { symbol: '▼', color: '#ff7070', label: `▼ ${pct}%` };
  }
  return { symbol: '•', color: '#b8b0a0', label: `• ${pct}%` };
}

export function clampShopScroll(scroll, totalRows, visibleRows = SHOP_VISIBLE_ROWS) {
  const maxScroll = Math.max(0, totalRows - visibleRows);
  if (!Number.isFinite(scroll)) return 0;
  return Math.max(0, Math.min(maxScroll, Math.trunc(scroll)));
}

export function getShopLayout(screenW = GAME_WIDTH, screenH = GAME_HEIGHT, opts = {}) {
  const visibleRows = opts.visibleRows ?? SHOP_VISIBLE_ROWS;
  const w = SHOP_PANEL_W;
  const h = SHOP_PANEL_H;
  const x = Math.round((screenW - w) / 2);
  const y = Math.round((screenH - h) / 2) - 14;

  const closeBtn = {
    x: x + w - SHOP_PADDING - 20,
    y: y + 6,
    w: 20,
    h: 18,
  };

  const tabY = y + SHOP_HEADER_H;
  const tabW = 76;
  const tabBuy = {
    x: x + SHOP_PADDING,
    y: tabY,
    w: tabW,
    h: SHOP_TAB_H,
  };
  const tabSell = {
    x: tabBuy.x + tabW + 6,
    y: tabY,
    w: tabW,
    h: SHOP_TAB_H,
  };

  const listX = x + SHOP_PADDING;
  const listY = tabY + SHOP_TAB_H + 6;
  const listW = w - SHOP_PADDING * 2;
  const rows = [];

  for (let i = 0; i < visibleRows; i += 1) {
    const ry = listY + i * (SHOP_ROW_H + SHOP_ROW_GAP);
    const actionW = 54;
    const actionH = 22;
    const actionBtn = {
      x: listX + listW - actionW - 6,
      y: ry + Math.round((SHOP_ROW_H - actionH) / 2),
      w: actionW,
      h: actionH,
    };
    rows.push({
      index: i,
      rect: { x: listX, y: ry, w: listW, h: SHOP_ROW_H },
      iconCenter: { x: listX + 18, y: ry + Math.round(SHOP_ROW_H / 2) },
      actionBtn,
    });
  }

  const footerY = y + h - 22;

  return {
    panel: { x, y, w, h },
    titlePos: { x: x + SHOP_PADDING, y: y + 7 },
    coinPos: { x: closeBtn.x - 10, y: y + 8 },
    closeBtn,
    tabBuy,
    tabSell,
    listRect: { x: listX, y: listY, w: listW, h: visibleRows * (SHOP_ROW_H + SHOP_ROW_GAP) - SHOP_ROW_GAP },
    rows,
    feedbackPos: { x: x + SHOP_PADDING, y: footerY },
    hintPos: { x: x + w - SHOP_PADDING, y: footerY },
  };
}

function pointInRect(px, py, rect) {
  return Boolean(
    rect &&
    px >= rect.x &&
    px < rect.x + rect.w &&
    py >= rect.y &&
    py < rect.y + rect.h
  );
}

export function hitTestShop(layout, px, py) {
  if (!layout || !layout.panel) {
    return { insidePanel: false, area: 'outside', rowIndex: -1 };
  }
  if (!pointInRect(px, py, layout.panel)) {
    return { insidePanel: false, area: 'outside', rowIndex: -1 };
  }
  if (pointInRect(px, py, layout.closeBtn)) {
    return { insidePanel: true, area: 'close', rowIndex: -1 };
  }
  if (pointInRect(px, py, layout.tabBuy)) {
    return { insidePanel: true, area: 'tab_buy', rowIndex: -1 };
  }
  if (pointInRect(px, py, layout.tabSell)) {
    return { insidePanel: true, area: 'tab_sell', rowIndex: -1 };
  }
  for (let i = 0; i < layout.rows.length; i += 1) {
    const row = layout.rows[i];
    if (pointInRect(px, py, row.actionBtn)) {
      return { insidePanel: true, area: 'row_action', rowIndex: i };
    }
    if (pointInRect(px, py, row.rect)) {
      return { insidePanel: true, area: 'row', rowIndex: i };
    }
  }
  return { insidePanel: true, area: 'panel', rowIndex: -1 };
}

export function getShopRows(tab, inventory, marketState, items = ITEMS) {
  const coins = getCoinCount(inventory);
  if (tab === 'sell') {
    const ids = listSellableItems();
    const rows = [];
    for (const itemId of ids) {
      const def = items[itemId];
      if (!def) continue;
      const owned = countItem(inventory, itemId);
      if (owned <= 0) continue;
      const price = getSellPrice(marketState, itemId);
      if (price === null) continue;
      const mult = getMultiplier(marketState, itemId);
      const trend = getTrend(marketState, itemId);
      rows.push({
        itemId,
        name: def.name,
        iconFrame: def.iconFrame,
        price,
        mult,
        trend,
        trendBadge: formatTrendBadge(trend, mult),
        owned,
        canExecute: owned >= 1,
      });
    }
    return rows;
  }

  const ids = listBuyableItems();
  const rows = [];
  for (const itemId of ids) {
    const def = items[itemId];
    if (!def) continue;
    const price = getBuyPrice(marketState, itemId);
    if (price === null) continue;
    const mult = getMultiplier(marketState, itemId);
    const trend = getTrend(marketState, itemId);
    const owned = countItem(inventory, itemId);
    rows.push({
      itemId,
      name: def.name,
      iconFrame: def.iconFrame,
      price,
      mult,
      trend,
      trendBadge: formatTrendBadge(trend, mult),
      owned,
      canExecute: coins >= price && canAddItem(inventory, itemId, 1),
      canAfford: coins >= price,
      hasSpace: canAddItem(inventory, itemId, 1),
    });
  }
  return rows;
}

export function buyItem({
  inventory,
  marketState,
  itemId,
  count = 1,
  nowMs = 0,
  spendCoinsFn = null,
  earnCoinsFn = null,
} = {}) {
  if (!inventory || !Number.isInteger(count) || count <= 0) {
    return { ok: false, reason: 'invalid', marketState };
  }
  const total = getBuyTotal(marketState, itemId, count);
  if (total === null || total <= 0) {
    return { ok: false, reason: 'not_buyable', marketState };
  }
  if (!canAfford(inventory, total)) {
    return {
      ok: false,
      reason: 'insufficient_coins',
      needed: total,
      have: getCoinCount(inventory),
      marketState,
    };
  }
  if (!canAddItem(inventory, itemId, count)) {
    return {
      ok: false,
      reason: 'inventory_full',
      marketState,
    };
  }

  const spendRes = typeof spendCoinsFn === 'function'
    ? spendCoinsFn(total)
    : spendCoins(inventory, total);
  if (!spendRes || !spendRes.ok) {
    return {
      ok: false,
      reason: 'insufficient_coins',
      needed: total,
      have: getCoinCount(inventory),
      marketState,
    };
  }

  const remaining = addItem(inventory, itemId, count);
  if (remaining !== 0) {
    const actuallyAdded = count - remaining;
    if (actuallyAdded > 0) {
      removeItem(inventory, itemId, actuallyAdded);
    }
    if (typeof earnCoinsFn === 'function') {
      earnCoinsFn(total);
    } else {
      earnCoins(inventory, total);
    }
    return {
      ok: false,
      reason: 'inventory_full',
      marketState,
    };
  }

  const nextMarket = recordPurchase(marketState, itemId, count, nowMs);
  return {
    ok: true,
    itemId,
    count,
    total,
    marketState: nextMarket,
  };
}

export function sellItem({
  inventory,
  marketState,
  itemId,
  count = 1,
  nowMs = 0,
  earnCoinsFn = null,
} = {}) {
  if (!inventory || !Number.isInteger(count) || count <= 0) {
    return { ok: false, reason: 'invalid', marketState };
  }
  const unitSell = getSellPrice(marketState, itemId);
  const unitBuy = getBuyPrice(marketState, itemId);
  const equipped = countItem(inventory, 'merchant_ring') > 0 ? ['merchant_ring'] : [];
  const adjustedUnit = getMerchantSellPrice(unitSell, unitBuy, equipped);
  const total = adjustedUnit !== null ? adjustedUnit * count : getSellTotal(marketState, itemId, count);
  if (total === null || total <= 0) {
    return { ok: false, reason: 'not_sellable', marketState };
  }
  if (countItem(inventory, itemId) < count) {
    return { ok: false, reason: 'insufficient_items', marketState };
  }

  const removedOk = removeItem(inventory, itemId, count);
  if (!removedOk) {
    return { ok: false, reason: 'insufficient_items', marketState };
  }

  const coinRes = typeof earnCoinsFn === 'function'
    ? earnCoinsFn(total)
    : earnCoins(inventory, total);
  const nextMarket = recordSale(marketState, itemId, count, nowMs);
  return {
    ok: true,
    itemId,
    count,
    total,
    addedCoins: coinRes?.added ?? total,
    remainderCoins: coinRes?.remainder ?? 0,
    marketState: nextMarket,
  };
}
