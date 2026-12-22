import { test, expect } from '@playwright/test';
import {
  getDeathPenalty,
  applyDeathPenalty,
  getEnemiesToClear,
  formatKilledBy,
  formatCoinLoss,
  canAcceptGameOverInput,
} from '../src/logic/death.js';
import { createInventory, addItem, countItem } from '../src/logic/inventory.js';

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test.describe('death logic (E6)', () => {
  test('getDeathPenalty menghitung floor(count * rate) dan aman terhadap input invalid', () => {
    expect(getDeathPenalty(100, 0.2)).toBe(20);
    expect(getDeathPenalty(80, 0.2)).toBe(16);
    expect(getDeathPenalty(4, 0.2)).toBe(0);
    expect(getDeathPenalty(5, 0.2)).toBe(1);
    expect(getDeathPenalty(1, 0.2)).toBe(0);
    expect(getDeathPenalty(0, 0.2)).toBe(0);
    expect(getDeathPenalty(99, 0)).toBe(0);
    expect(getDeathPenalty(99, -0.5)).toBe(0);
    expect(getDeathPenalty(-10, 0.2)).toBe(0);
    expect(getDeathPenalty(50, 1.5)).toBe(50);
    expect(getDeathPenalty(10.9, 0.5)).toBe(5);
    expect(getDeathPenalty(NaN, 0.2)).toBe(0);
    expect(getDeathPenalty(100, NaN)).toBe(0);
    expect(getDeathPenalty(undefined, 0.2)).toBe(0);
    expect(getDeathPenalty(100, undefined)).toBe(0);
    expect(getDeathPenalty(Infinity, 0.2)).toBe(0);
    expect(getDeathPenalty(100, Infinity)).toBe(0);
  });

  test('applyDeathPenalty hanya mengurangi koin di satu atau banyak slot', () => {
    const inv = createInventory(9);
    inv.slots[0] = { itemId: 'coin', count: 40 };
    inv.slots[1] = { itemId: 'gel', count: 15 };
    inv.slots[2] = { itemId: 'coin', count: 60 };
    inv.slots[3] = { itemId: 'pickaxe', count: 1 };

    const res = applyDeathPenalty(inv, 'coin', 0.2);
    expect(res).toEqual({ lost: 20, remaining: 80 });
    expect(countItem(inv, 'coin')).toBe(80);
    expect(countItem(inv, 'gel')).toBe(15);
    expect(countItem(inv, 'pickaxe')).toBe(1);
  });

  test('applyDeathPenalty tidak mengubah inventory jika lost 0', () => {
    const inv = createInventory(6);
    inv.slots[0] = { itemId: 'coin', count: 4 };
    inv.slots[1] = { itemId: 'gel', count: 7 };
    const before = JSON.parse(JSON.stringify(inv));

    const res = applyDeathPenalty(inv, 'coin', 0.2);
    expect(res).toEqual({ lost: 0, remaining: 4 });
    expect(inv).toEqual(before);

    const emptyInv = createInventory(4);
    const emptyBefore = JSON.parse(JSON.stringify(emptyInv));
    expect(applyDeathPenalty(emptyInv, 'coin', 0.2)).toEqual({ lost: 0, remaining: 0 });
    expect(emptyInv).toEqual(emptyBefore);
  });

  test('applyDeathPenalty aman terhadap input invalid', () => {
    expect(applyDeathPenalty(null, 'coin', 0.2)).toEqual({ lost: 0, remaining: 0 });
    expect(applyDeathPenalty({}, 'coin', 0.2)).toEqual({ lost: 0, remaining: 0 });
    const inv = createInventory(4);
    addItem(inv, 'coin', 50);
    expect(applyDeathPenalty(inv, '', 0.2)).toEqual({ lost: 0, remaining: 0 });
    expect(applyDeathPenalty(inv, 'coin', NaN)).toEqual({ lost: 0, remaining: 50 });
    expect(countItem(inv, 'coin')).toBe(50);
  });

  test('property test: 500 inventory acak hanya mengurangi koin sesuai floor(coin * rate)', () => {
    const rng = makeRng(20261222);
    const otherItems = ['gel', 'bat_wing', 'dirt', 'stone', 'wood'];

    for (let i = 0; i < 500; i += 1) {
      const slotCount = 5 + Math.floor(rng() * 10);
      const inv = createInventory(slotCount);
      const coinTarget = Math.floor(rng() * 500);
      let leftCoins = coinTarget;
      while (leftCoins > 0) {
        const chunk = Math.min(leftCoins, 1 + Math.floor(rng() * 80));
        const idx = inv.slots.findIndex((s) => s === null);
        if (idx === -1) break;
        inv.slots[idx] = { itemId: 'coin', count: chunk };
        leftCoins -= chunk;
      }

      const otherBefore = {};
      for (const id of otherItems) {
        const amt = Math.floor(rng() * 20);
        if (amt > 0) {
          addItem(inv, id, amt);
        }
        otherBefore[id] = countItem(inv, id);
      }

      const coinBefore = countItem(inv, 'coin');
      const rate = Math.round(rng() * 100) / 100;
      const expectedLost = Math.floor(coinBefore * rate);
      const expectedRemaining = coinBefore - expectedLost;

      const res = applyDeathPenalty(inv, 'coin', rate);
      expect(res.lost).toBe(expectedLost);
      expect(res.remaining).toBe(expectedRemaining);
      expect(countItem(inv, 'coin')).toBe(expectedRemaining);
      for (const id of otherItems) {
        expect(countItem(inv, id)).toBe(otherBefore[id]);
      }
    }
  });

  test('getEnemiesToClear memfilter alive, radius inklusif, dummy, dan noAutoDespawn', () => {
    const enemies = [
      { id: 1, kind: 'slime', x: 100, y: 100, alive: true },
      { id: 2, kind: 'cave_bat', x: 200, y: 100, alive: true },
      { id: 3, kind: 'slime', x: 201, y: 100, alive: true },
      { id: 4, kind: 'slime', x: 110, y: 100, alive: false },
      { id: 5, kind: 'dummy', x: 105, y: 100, alive: true },
      { id: 6, kind: 'slime', x: 105, y: 100, alive: true, noAutoDespawn: true },
      { id: 7, kind: 'slime', x: NaN, y: 100, alive: true },
      null,
    ];

    expect(getEnemiesToClear(enemies, { x: 100, y: 100 }, 100)).toEqual([1, 2]);
    expect(getEnemiesToClear(null, { x: 0, y: 0 }, 100)).toEqual([]);
    expect(getEnemiesToClear(enemies, undefined, 100)).toEqual([]);
    expect(getEnemiesToClear(enemies, { x: 0, y: 0 }, -1)).toEqual([]);
    expect(getEnemiesToClear(enemies, { x: 0, y: 0 }, NaN)).toEqual([]);
  });

  test('formatKilledBy dan formatCoinLoss menghasilkan teks Indonesia sesuai kontrak', () => {
    expect(formatKilledBy('slime')).toBe('Dikalahkan oleh Slime');
    expect(formatKilledBy('cave_bat')).toBe('Dikalahkan oleh Kelelawar Gua');
    expect(formatKilledBy('unknown')).toBe('Kamu pingsan');
    expect(formatKilledBy(null)).toBe('Kamu pingsan');
    expect(formatKilledBy(undefined)).toBe('Kamu pingsan');
    expect(formatKilledBy('dragon', { dragon: 'Naga' })).toBe('Dikalahkan oleh Naga');

    expect(formatCoinLoss(20)).toBe('Kehilangan 20 koin');
    expect(formatCoinLoss(1)).toBe('Kehilangan 1 koin');
    expect(formatCoinLoss(0)).toBe('Tidak ada koin yang hilang');
    expect(formatCoinLoss(-5)).toBe('Tidak ada koin yang hilang');
    expect(formatCoinLoss(NaN)).toBe('Tidak ada koin yang hilang');
  });

  test('canAcceptGameOverInput menolak input sebelum jeda dan aman terhadap NaN', () => {
    expect(canAcceptGameOverInput(1599, 1000, 600)).toBe(false);
    expect(canAcceptGameOverInput(1600, 1000, 600)).toBe(true);
    expect(canAcceptGameOverInput(2500, 1000, 600)).toBe(true);
    expect(canAcceptGameOverInput(NaN, 1000, 600)).toBe(false);
    expect(canAcceptGameOverInput(1600, undefined, 600)).toBe(false);
    expect(canAcceptGameOverInput(1600, 1000, NaN)).toBe(false);
  });
});
