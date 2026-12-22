import { test, expect } from '@playwright/test';
import { COIN_ITEM_ID, COIN_COMPACT_THRESHOLD } from '../src/config.js';
import { ITEMS } from '../src/data/items.js';
import { createInventory, addItem, countItem } from '../src/logic/inventory.js';
import {
  getCoinCount,
  canAfford,
  spendCoins,
  canEarnCoins,
  earnCoins,
  formatCoins,
  diffCoins,
  createPopupState,
  addPopupDelta,
  flushDuePopups,
} from '../src/logic/coins.js';

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test.describe('coins data & logic (F1)', () => {
  test('data item coin dan COIN_ITEM_ID valid', () => {
    const def = ITEMS[COIN_ITEM_ID];
    expect(def).toBeTruthy();
    expect(COIN_ITEM_ID).toBe('coin');
    expect(def.maxStack).toBe(9999);
    expect(def.iconFrame).toBe(18);
  });

  test('getCoinCount membaca nol, satu slot, beberapa slot, dan aman terhadap inv invalid', () => {
    expect(getCoinCount(null)).toBe(0);
    expect(getCoinCount(undefined)).toBe(0);
    expect(getCoinCount({})).toBe(0);

    const inv = createInventory(6);
    expect(getCoinCount(inv)).toBe(0);

    inv.slots[0] = { itemId: 'coin', count: 120 };
    expect(getCoinCount(inv)).toBe(120);

    inv.slots[3] = { itemId: 'coin', count: 480 };
    inv.slots[4] = { itemId: 'stone', count: 15 };
    expect(getCoinCount(inv)).toBe(600);
  });

  test('canAfford memvalidasi kecukupan dan menolak nilai tidak valid', () => {
    const inv = createInventory(4);
    inv.slots[0] = { itemId: 'coin', count: 50 };

    expect(canAfford(inv, 50)).toBe(true);
    expect(canAfford(inv, 49)).toBe(true);
    expect(canAfford(inv, 51)).toBe(false);
    expect(canAfford(inv, 0)).toBe(true);
    expect(canAfford(inv, -1)).toBe(false);
    expect(canAfford(inv, 1.5)).toBe(false);
    expect(canAfford(inv, NaN)).toBe(false);
    expect(canAfford(inv, undefined)).toBe(false);
    expect(canAfford(null, 0)).toBe(true);
    expect(canAfford(null, 1)).toBe(false);
  });

  test('spendCoins bersifat atomik dan tidak menyentuh item non-koin', () => {
    const inv = createInventory(6);
    inv.slots[0] = { itemId: 'coin', count: 40 };
    inv.slots[1] = { itemId: 'stone', count: 12 };
    inv.slots[2] = { itemId: 'coin', count: 60 };
    inv.slots[3] = { itemId: 'gel', count: 5 };

    expect(spendCoins(inv, 0)).toEqual({ ok: true, spent: 0 });
    expect(getCoinCount(inv)).toBe(100);

    const beforeFail = JSON.parse(JSON.stringify(inv));
    expect(spendCoins(inv, 101)).toEqual({ ok: false, spent: 0 });
    expect(inv).toEqual(beforeFail);

    expect(spendCoins(inv, -5)).toEqual({ ok: false, spent: 0 });
    expect(spendCoins(inv, 2.5)).toEqual({ ok: false, spent: 0 });
    expect(spendCoins(inv, NaN)).toEqual({ ok: false, spent: 0 });
    expect(inv).toEqual(beforeFail);

    expect(spendCoins(inv, 75)).toEqual({ ok: true, spent: 75 });
    expect(getCoinCount(inv)).toBe(25);
    expect(countItem(inv, 'stone')).toBe(12);
    expect(countItem(inv, 'gel')).toBe(5);
  });

  test('earnCoins dan canEarnCoins menangani tumpukan, maxStack 9999, tas penuh, dan input invalid', () => {
    const inv = createInventory(2);
    expect(canEarnCoins(inv, 0)).toBe(true);
    expect(canEarnCoins(inv, -1)).toBe(false);
    expect(canEarnCoins(inv, 1.5)).toBe(false);
    expect(canEarnCoins(inv, NaN)).toBe(false);
    expect(canEarnCoins(inv, 9999 * 2)).toBe(true);
    expect(canEarnCoins(inv, 9999 * 2 + 1)).toBe(false);

    expect(earnCoins(inv, 0)).toEqual({ added: 0, remainder: 0 });
    expect(earnCoins(inv, -10)).toEqual({ added: 0, remainder: 0 });
    expect(earnCoins(inv, 3.2)).toEqual({ added: 0, remainder: 0 });
    expect(earnCoins(inv, NaN)).toEqual({ added: 0, remainder: 0 });

    expect(earnCoins(inv, 5000)).toEqual({ added: 5000, remainder: 0 });
    expect(inv.slots[0]).toEqual({ itemId: 'coin', count: 5000 });
    expect(inv.slots[1]).toBeNull();

    expect(earnCoins(inv, 6000)).toEqual({ added: 6000, remainder: 0 });
    expect(inv.slots[0]).toEqual({ itemId: 'coin', count: 9999 });
    expect(inv.slots[1]).toEqual({ itemId: 'coin', count: 1001 });

    expect(earnCoins(inv, 10000)).toEqual({ added: 8998, remainder: 1002 });
    expect(getCoinCount(inv)).toBe(9999 * 2);
  });

  test('property test: 500 urutan acak earn dan spend menjaga invarian total koin', () => {
    const rng = makeRng(20261223);
    const inv = createInventory(6);
    addItem(inv, 'stone', 10);
    const initial = getCoinCount(inv);
    let totalEarned = 0;
    let totalSpent = 0;

    for (let i = 0; i < 500; i += 1) {
      if (rng() < 0.55) {
        const amt = 1 + Math.floor(rng() * 5000);
        const res = earnCoins(inv, amt);
        expect(res.added + res.remainder).toBe(amt);
        totalEarned += res.added;
      } else {
        const price = Math.floor(rng() * 4000);
        const before = getCoinCount(inv);
        const res = spendCoins(inv, price);
        if (before >= price) {
          expect(res.ok).toBe(true);
          expect(res.spent).toBe(price);
          totalSpent += res.spent;
        } else {
          expect(res.ok).toBe(false);
          expect(res.spent).toBe(0);
        }
      }
      const cur = getCoinCount(inv);
      expect(cur).toBeGreaterThanOrEqual(0);
      expect(cur).toBe(initial + totalEarned - totalSpent);
    }
  });

  test('formatCoins memformat pemisah titik, bentuk ringkas jt, dan input invalid', () => {
    expect(formatCoins(0)).toBe('0');
    expect(formatCoins(7)).toBe('7');
    expect(formatCoins(999)).toBe('999');
    expect(formatCoins(1000)).toBe('1.000');
    expect(formatCoins(1250)).toBe('1.250');
    expect(formatCoins(12500)).toBe('12.500');
    expect(formatCoins(999999)).toBe('999.999');
    expect(formatCoins(1000000, COIN_COMPACT_THRESHOLD)).toBe('1 jt');
    expect(formatCoins(1250000, COIN_COMPACT_THRESHOLD)).toBe('1,3 jt');
    expect(formatCoins(15000000, COIN_COMPACT_THRESHOLD)).toBe('15 jt');
    expect(formatCoins(-10)).toBe('0');
    expect(formatCoins(NaN)).toBe('0');
    expect(formatCoins(undefined)).toBe('0');
    expect(formatCoins('1000')).toBe('0');
  });

  test('diffCoins menghitung selisih bulat dan aman terhadap input invalid', () => {
    expect(diffCoins(100, 150)).toBe(50);
    expect(diffCoins(150, 100)).toBe(-50);
    expect(diffCoins(10, 10)).toBe(0);
    expect(diffCoins(NaN, 10)).toBe(0);
    expect(diffCoins(10, undefined)).toBe(0);
  });

  test('addPopupDelta dan flushDuePopups menggabung dalam jendela, memisah beda tanda, dan immutable', () => {
    const s0 = createPopupState();
    const s0Copy = JSON.parse(JSON.stringify(s0));

    const rIgnore = addPopupDelta(s0, 0, 1000, 400);
    expect(rIgnore.flush).toEqual([]);
    expect(rIgnore.state).toEqual(s0);

    const r1 = addPopupDelta(s0, 10, 1000, 400);
    expect(s0).toEqual(s0Copy);
    expect(r1.flush).toEqual([]);
    expect(r1.state.pending).toBe(10);

    const r2 = addPopupDelta(r1.state, 25, 1200, 400);
    expect(r1.state.pending).toBe(10);
    expect(r2.flush).toEqual([]);
    expect(r2.state.pending).toBe(35);

    const r3 = addPopupDelta(r2.state, -5, 1300, 400);
    expect(r3.flush).toEqual([{ delta: 35 }]);
    expect(r3.state.pending).toBe(-5);

    const rNotDue = flushDuePopups(r3.state, 1500, 400);
    expect(rNotDue.flush).toEqual([]);
    expect(rNotDue.state.pending).toBe(-5);

    const rDue = flushDuePopups(r3.state, 1700, 400);
    expect(rDue.flush).toEqual([{ delta: -5 }]);
    expect(rDue.state.pending).toBe(0);

    const rLate = addPopupDelta(r1.state, 7, 1500, 400);
    expect(rLate.flush).toEqual([{ delta: 10 }]);
    expect(rLate.state.pending).toBe(7);
  });
});
