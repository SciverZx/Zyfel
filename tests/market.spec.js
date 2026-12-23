import { test, expect } from '@playwright/test';
import { ITEMS } from '../src/data/items.js';
import {
  MARKET_MIN_MULT,
  MARKET_MAX_MULT,
  MARKET_BASE_MULT,
  MARKET_SELL_IMPACT,
  MARKET_RECOVERY_PER_MIN,
  MARKET_PRICES,
  clampMultiplier,
  createMarketState,
  getMultiplier,
  getTrend,
  getSellPrice,
  getBuyPrice,
  getSellTotal,
  getBuyTotal,
  recoverMarket,
  recordSale,
  recordPurchase,
  listSellableItems,
  listBuyableItems,
  serializeMarket,
  deserializeMarket,
  validateMarketPrices,
} from '../src/logic/market.js';

test.describe('market logic (F3)', () => {
  test('tabel harga sinkron dengan items.js, tanpa pickaxe_stone, dan sesuai GDD', () => {
    expect(validateMarketPrices(ITEMS)).toEqual([]);
    expect(ITEMS.pickaxe_stone).toBeUndefined();
    expect(MARKET_PRICES.pickaxe_stone).toBeUndefined();
    expect(ITEMS.coin.iconFrame).toBe(18);
    expect(MARKET_PRICES.coin).toEqual({ sell: null, buy: null });

    expect(MARKET_PRICES.carrot.sell).toBe(12);
    expect(MARKET_PRICES.pumpkin.sell).toBe(35);
    expect(MARKET_PRICES.carrot_seed.buy).toBe(4);
    expect(MARKET_PRICES.pumpkin_seed.buy).toBe(10);
    expect(MARKET_PRICES.zyfel_core.buy).toBe(3000);
    expect(MARKET_PRICES.zyfel_core.sell).toBeNull();

    // Balancing batch 2: stick, torch, coal, axe, hoe
    expect(MARKET_PRICES.stick.sell).toBe(1);
    expect(MARKET_PRICES.torch.sell).toBe(1);
    expect(MARKET_PRICES.coal.sell).toBe(4);
    expect(MARKET_PRICES.axe.sell).toBe(6);
    expect(MARKET_PRICES.hoe.sell).toBe(7);
  });

  test('pengali selalu di-clamp antara 0.6 sampai 1.4', () => {
    expect(clampMultiplier(0.1)).toBe(MARKET_MIN_MULT);
    expect(clampMultiplier(2.5)).toBe(MARKET_MAX_MULT);
    expect(clampMultiplier(NaN)).toBe(MARKET_BASE_MULT);
    expect(clampMultiplier(1.23456)).toBe(1.2346);
  });

  test('harga jual turun saat item dijual dan berhenti di batas minimum 0.6', () => {
    let state = createMarketState(0);
    expect(getMultiplier(state, 'carrot')).toBe(1.0);
    expect(getSellPrice(state, 'carrot')).toBe(12);
    expect(getTrend(state, 'carrot')).toBe('flat');

    state = recordSale(state, 'carrot', 1, 0);
    expect(getMultiplier(state, 'carrot')).toBeCloseTo(1.0 - MARKET_SELL_IMPACT, 4);
    expect(getTrend(state, 'carrot')).toBe('down');

    state = recordSale(state, 'carrot', 50, 0);
    expect(getMultiplier(state, 'carrot')).toBe(MARKET_MIN_MULT);
    expect(getSellPrice(state, 'carrot')).toBe(Math.round(12 * MARKET_MIN_MULT));

    // Item lain tidak ikut terpengaruh
    expect(getMultiplier(state, 'pumpkin')).toBe(1.0);
    expect(getSellPrice(state, 'pumpkin')).toBe(35);
  });

  test('pengali pulih seiring waktu memakai game clock (tidak mundur jika clock stagnan)', () => {
    let state = createMarketState(10000);
    state = recordSale(state, 'carrot', 10, 10000); // 1.0 - 0.3 = 0.7
    expect(getMultiplier(state, 'carrot')).toBeCloseTo(0.7, 4);

    // Waktu tidak bertambah / mundur -> tidak berubah
    const same = recoverMarket(state, 5000);
    expect(getMultiplier(same, 'carrot')).toBeCloseTo(0.7, 4);
    expect(same.lastUpdateMs).toBe(10000);

    // Lewat 10 menit -> pulih +0.10 menjadi 0.8
    state = recoverMarket(state, 10000 + 10 * 60000);
    expect(getMultiplier(state, 'carrot')).toBeCloseTo(0.7 + 10 * MARKET_RECOVERY_PER_MIN, 4);

    // Lewat 60 menit -> berhenti tepat di 1.0 (tidak overshoot)
    state = recoverMarket(state, state.lastUpdateMs + 60 * 60000);
    expect(getMultiplier(state, 'carrot')).toBe(1.0);
    expect(getTrend(state, 'carrot')).toBe('flat');
    expect(state.multipliers.carrot).toBeUndefined();
  });

  test('pengali di atas 1.0 juga perlahan kembali ke 1.0', () => {
    let state = createMarketState(0, { pumpkin: 1.3 });
    expect(getTrend(state, 'pumpkin')).toBe('up');
    expect(getSellPrice(state, 'pumpkin')).toBe(Math.round(35 * 1.3));

    state = recoverMarket(state, 5 * 60000);
    expect(getMultiplier(state, 'pumpkin')).toBeCloseTo(1.25, 4);

    state = recoverMarket(state, 60 * 60000);
    expect(getMultiplier(state, 'pumpkin')).toBe(1.0);
    expect(getTrend(state, 'pumpkin')).toBe('flat');
  });

  test('harga beli selalu lebih tinggi dari harga jual (tidak ada exploit bolak-balik)', () => {
    for (const itemId of listBuyableItems()) {
      const lowState = createMarketState(0, { [itemId]: MARKET_MIN_MULT });
      const baseState = createMarketState(0);
      const highState = createMarketState(0, { [itemId]: MARKET_MAX_MULT });

      for (const st of [lowState, baseState, highState]) {
        const buy = getBuyPrice(st, itemId);
        const sell = getSellPrice(st, itemId);
        expect(buy).toBeGreaterThan(0);
        if (sell !== null) {
          expect(buy).toBeGreaterThan(sell);
        }
      }
    }

    // recordPurchase tidak mengubah multiplier, tetapi memperbarui clock
    let state = createMarketState(0, { carrot: 0.8 });
    state = recordPurchase(state, 'carrot_seed', 5, 5 * 60000);
    expect(getMultiplier(state, 'carrot')).toBeCloseTo(0.85, 4);
    expect(getMultiplier(state, 'carrot_seed')).toBe(1.0);
  });

  test('total beli/jual, daftar item, dan input tidak valid aman', () => {
    const state = createMarketState(0);
    expect(getSellTotal(state, 'carrot', 3)).toBe(36);
    expect(getBuyTotal(state, 'carrot_seed', 4)).toBe(16);
    expect(getSellTotal(state, 'zyfel_core', 1)).toBeNull();
    expect(getBuyTotal(state, 'carrot', 1)).toBeNull();
    expect(getSellTotal(state, 'carrot', 0)).toBeNull();
    expect(getBuyTotal(state, 'carrot_seed', -2)).toBeNull();
    expect(getSellTotal(state, 'unknown', 1)).toBeNull();

    expect(listBuyableItems()).toEqual(['carrot_seed', 'pumpkin_seed', 'zyfel_core']);
    expect(listSellableItems()).not.toContain('coin');
    expect(listSellableItems()).not.toContain('zyfel_core');
  });

  test('serialisasi dan deserialisasi mempertahankan state dengan aman', () => {
    let state = createMarketState(5000);
    state = recordSale(state, 'carrot', 4, 5000);
    state = recordSale(state, 'pumpkin', 2, 10000);

    const payload = serializeMarket(state);
    const json = JSON.stringify(payload);
    const restored = deserializeMarket(json);

    expect(restored.lastUpdateMs).toBe(10000);
    expect(getMultiplier(restored, 'carrot')).toBeCloseTo(getMultiplier(state, 'carrot'), 4);
    expect(getMultiplier(restored, 'pumpkin')).toBeCloseTo(getMultiplier(state, 'pumpkin'), 4);

    // Input rusak kembali ke state default aman
    expect(deserializeMarket(null)).toEqual(createMarketState(0));
    expect(deserializeMarket('{bukan-json')).toEqual(createMarketState(0));
    expect(deserializeMarket({ lastUpdateMs: -5, multipliers: { fake: 2, carrot: 99 } })).toEqual({
      lastUpdateMs: 0,
      multipliers: { carrot: MARKET_MAX_MULT },
    });
  });
});
