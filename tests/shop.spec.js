import { test, expect } from '@playwright/test';
import { ITEMS } from '../src/data/items.js';
import { createInventory, addItem, countItem } from '../src/logic/inventory.js';
import { getCoinCount, spendCoins, earnCoins } from '../src/logic/coins.js';
import { createMarketState, getMultiplier, recordSale } from '../src/logic/market.js';
import {
  SHOP_VISIBLE_ROWS,
  formatTrendBadge,
  clampShopScroll,
  getShopLayout,
  hitTestShop,
  getShopRows,
  buyItem,
  sellItem,
} from '../src/logic/shop.js';

test.describe('shop logic & layout (F4)', () => {
  test('formatTrendBadge dan clampShopScroll bekerja benar', () => {
    expect(formatTrendBadge('up', 1.2)).toEqual({ symbol: '▲', color: '#64d86b', label: '▲ 120%' });
    expect(formatTrendBadge('down', 0.85)).toEqual({ symbol: '▼', color: '#ff7070', label: '▼ 85%' });
    expect(formatTrendBadge('flat', 1.0)).toEqual({ symbol: '•', color: '#b8b0a0', label: '• 100%' });

    expect(clampShopScroll(-3, 10, 5)).toBe(0);
    expect(clampShopScroll(2, 10, 5)).toBe(2);
    expect(clampShopScroll(99, 10, 5)).toBe(5);
    expect(clampShopScroll(2, 3, 5)).toBe(0);
  });

  test('getShopLayout dan hitTestShop mendeteksi panel, tab, tombol tutup, dan aksi baris', () => {
    const layout = getShopLayout(640, 360);
    expect(layout.rows.length).toBe(SHOP_VISIBLE_ROWS);

    const outside = hitTestShop(layout, 5, 5);
    expect(outside.insidePanel).toBe(false);
    expect(outside.area).toBe('outside');

    const closeHit = hitTestShop(layout, layout.closeBtn.x + 2, layout.closeBtn.y + 2);
    expect(closeHit).toEqual({ insidePanel: true, area: 'close', rowIndex: -1 });

    const buyTabHit = hitTestShop(layout, layout.tabBuy.x + 4, layout.tabBuy.y + 4);
    expect(buyTabHit).toEqual({ insidePanel: true, area: 'tab_buy', rowIndex: -1 });

    const sellTabHit = hitTestShop(layout, layout.tabSell.x + 4, layout.tabSell.y + 4);
    expect(sellTabHit).toEqual({ insidePanel: true, area: 'tab_sell', rowIndex: -1 });

    const btn = layout.rows[1].actionBtn;
    const actionHit = hitTestShop(layout, btn.x + 2, btn.y + 2);
    expect(actionHit).toEqual({ insidePanel: true, area: 'row_action', rowIndex: 1 });
  });

  test('getShopRows menampilkan daftar beli & jual sesuai items.js tanpa pickaxe_stone', () => {
    const inv = createInventory(6);
    addItem(inv, 'coin', 20);
    addItem(inv, 'carrot', 3);
    const market = recordSale(createMarketState(0), 'carrot', 5, 0);

    const buyRows = getShopRows('buy', inv, market, ITEMS);
    expect(buyRows.map((r) => r.itemId)).toEqual(['carrot_seed', 'pumpkin_seed', 'zyfel_core']);
    expect(buyRows.find((r) => r.itemId === 'pickaxe_stone')).toBeUndefined();
    expect(buyRows[0].canExecute).toBe(true); // 20 >= 4
    expect(buyRows[2].canExecute).toBe(false); // 20 < 1000

    const sellRows = getShopRows('sell', inv, market, ITEMS);
    expect(sellRows.map((r) => r.itemId)).toEqual(['carrot']);
    expect(sellRows[0].owned).toBe(3);
    expect(sellRows[0].trend).toBe('down');
    expect(sellRows[0].trendBadge.symbol).toBe('▼');
  });

  test('buyItem atomik: sukses memotong koin & menambah item; gagal jika koin kurang atau tas penuh', () => {
    const inv = createInventory(2);
    addItem(inv, 'coin', 10);
    const market = createMarketState(1000);

    const spentLog = [];
    const okRes = buyItem({
      inventory: inv,
      marketState: market,
      itemId: 'carrot_seed',
      count: 2,
      nowMs: 2000,
      spendCoinsFn: (amt) => {
        spentLog.push(amt);
        return spendCoins(inv, amt);
      },
      earnCoinsFn: (amt) => earnCoins(inv, amt),
    });
    expect(okRes.ok).toBe(true);
    expect(spentLog).toEqual([8]);
    expect(getCoinCount(inv)).toBe(2);
    expect(countItem(inv, 'carrot_seed')).toBe(2);
    expect(okRes.marketState.lastUpdateMs).toBe(2000);

    // Koin kurang -> tidak ada yang berubah
    const failCoins = buyItem({
      inventory: inv,
      marketState: okRes.marketState,
      itemId: 'pumpkin_seed',
      count: 1,
      nowMs: 3000,
    });
    expect(failCoins.ok).toBe(false);
    expect(failCoins.reason).toBe('insufficient_coins');
    expect(getCoinCount(inv)).toBe(2);
    expect(countItem(inv, 'pumpkin_seed')).toBe(0);

    // Tas penuh (2 slot sudah terisi coin + carrot_seed) -> koin tidak boleh berkurang
    addItem(inv, 'coin', 50);
    const coinsBefore = getCoinCount(inv);
    const failFull = buyItem({
      inventory: inv,
      marketState: okRes.marketState,
      itemId: 'pumpkin_seed',
      count: 1,
      nowMs: 4000,
    });
    expect(failFull.ok).toBe(false);
    expect(failFull.reason).toBe('inventory_full');
    expect(getCoinCount(inv)).toBe(coinsBefore);
    expect(countItem(inv, 'pumpkin_seed')).toBe(0);
  });

  test('sellItem atomik: sukses menjual, menambah koin via earnCoinsFn, dan menurunkan pengali', () => {
    const inv = createInventory(4);
    addItem(inv, 'carrot', 3);
    const market = createMarketState(0);

    const earnedLog = [];
    const okRes = sellItem({
      inventory: inv,
      marketState: market,
      itemId: 'carrot',
      count: 2,
      nowMs: 5000,
      earnCoinsFn: (amt) => {
        earnedLog.push(amt);
        return earnCoins(inv, amt);
      },
    });
    expect(okRes.ok).toBe(true);
    expect(earnedLog).toEqual([24]);
    expect(countItem(inv, 'carrot')).toBe(1);
    expect(getCoinCount(inv)).toBe(24);
    expect(getMultiplier(okRes.marketState, 'carrot')).toBeCloseTo(0.94, 4);

    // Item kurang -> tidak ada yang berubah
    const failRes = sellItem({
      inventory: inv,
      marketState: okRes.marketState,
      itemId: 'carrot',
      count: 5,
      nowMs: 6000,
      earnCoinsFn: (amt) => {
        earnedLog.push(amt);
        return earnCoins(inv, amt);
      },
    });
    expect(failRes.ok).toBe(false);
    expect(failRes.reason).toBe('insufficient_items');
    expect(earnedLog).toEqual([24]);
    expect(countItem(inv, 'carrot')).toBe(1);
    expect(getCoinCount(inv)).toBe(24);
    expect(getMultiplier(failRes.marketState, 'carrot')).toBeCloseTo(0.94, 4);
  });
});
