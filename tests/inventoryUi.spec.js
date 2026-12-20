import { test, expect } from '@playwright/test';
import { createInventory, countItem } from '../src/logic/inventory.js';
import {
  leftClickSlot,
  rightClickSlot,
  returnHeldToInventory,
  getPanelLayout,
  hitTestPanel,
} from '../src/logic/inventoryUi.js';

function totalCount(inv, held, itemId) {
  return countItem(inv, itemId) + (held && held.itemId === itemId ? held.count : 0);
}

test('inventoryUi: leftClickSlot angkat, letakkan, gabung, tukar, alat maxStack 1, dan indeks invalid', () => {
  const inv = createInventory(36);
  inv.slots[0] = { itemId: 'dirt', count: 10 };

  // Angkat seluruh tumpukan
  let held = leftClickSlot(inv, null, 0);
  expect(held).toEqual({ itemId: 'dirt', count: 10 });
  expect(inv.slots[0]).toBeNull();

  // Letakkan semua ke slot kosong
  held = leftClickSlot(inv, held, 1);
  expect(held).toBeNull();
  expect(inv.slots[1]).toEqual({ itemId: 'dirt', count: 10 });

  // Gabung sampai maxStack (99) dengan sisa tetap di held
  inv.slots[2] = { itemId: 'dirt', count: 95 };
  held = leftClickSlot(inv, { itemId: 'dirt', count: 10 }, 2);
  expect(inv.slots[2]).toEqual({ itemId: 'dirt', count: 99 });
  expect(held).toEqual({ itemId: 'dirt', count: 6 });

  // Tukar item berbeda
  inv.slots[3] = { itemId: 'stone', count: 4 };
  held = leftClickSlot(inv, held, 3);
  expect(inv.slots[3]).toEqual({ itemId: 'dirt', count: 6 });
  expect(held).toEqual({ itemId: 'stone', count: 4 });

  // Alat dengan maxStack 1 tidak menumpuk
  inv.slots[4] = { itemId: 'pickaxe_wood', count: 1 };
  const heldTool = leftClickSlot(inv, { itemId: 'pickaxe_wood', count: 1 }, 4);
  expect(inv.slots[4]).toEqual({ itemId: 'pickaxe_wood', count: 1 });
  expect(heldTool).toEqual({ itemId: 'pickaxe_wood', count: 1 });

  // Indeks tidak valid -> tidak berubah
  expect(leftClickSlot(inv, held, -1)).toBe(held);
  expect(leftClickSlot(inv, held, 36)).toBe(held);
});

test('inventoryUi: rightClickSlot bagi setengah, letakkan 1, tambah 1, dan batas maxStack', () => {
  const inv = createInventory(36);

  // Jumlah genap (10 -> angkat 5, sisa 5)
  inv.slots[0] = { itemId: 'dirt', count: 10 };
  let held = rightClickSlot(inv, null, 0);
  expect(held).toEqual({ itemId: 'dirt', count: 5 });
  expect(inv.slots[0]).toEqual({ itemId: 'dirt', count: 5 });

  // Letakkan 1 di slot kosong
  held = rightClickSlot(inv, held, 1);
  expect(held).toEqual({ itemId: 'dirt', count: 4 });
  expect(inv.slots[1]).toEqual({ itemId: 'dirt', count: 1 });

  // Tambah 1 ke tumpukan sama
  held = rightClickSlot(inv, held, 1);
  expect(held).toEqual({ itemId: 'dirt', count: 3 });
  expect(inv.slots[1]).toEqual({ itemId: 'dirt', count: 2 });

  // Jumlah ganjil (5 -> angkat ceil 3, sisa floor 2)
  inv.slots[2] = { itemId: 'stone', count: 5 };
  const oddHeld = rightClickSlot(inv, null, 2);
  expect(oddHeld).toEqual({ itemId: 'stone', count: 3 });
  expect(inv.slots[2]).toEqual({ itemId: 'stone', count: 2 });

  // Tumpukan 1 -> angkat 1, slot jadi null
  inv.slots[3] = { itemId: 'wood', count: 1 };
  const singleHeld = rightClickSlot(inv, null, 3);
  expect(singleHeld).toEqual({ itemId: 'wood', count: 1 });
  expect(inv.slots[3]).toBeNull();

  // Tidak menambah melebihi maxStack
  inv.slots[4] = { itemId: 'dirt', count: 99 };
  held = rightClickSlot(inv, held, 4);
  expect(inv.slots[4]).toEqual({ itemId: 'dirt', count: 99 });
  expect(held).toEqual({ itemId: 'dirt', count: 3 });

  // Item berbeda tidak berubah
  inv.slots[5] = { itemId: 'stone', count: 2 };
  const unchanged = rightClickSlot(inv, held, 5);
  expect(inv.slots[5]).toEqual({ itemId: 'stone', count: 2 });
  expect(unchanged).toEqual({ itemId: 'dirt', count: 3 });
});

test('inventoryUi: properti konservasi jumlah item setelah rangkaian klik acak', () => {
  const inv = createInventory(10);
  inv.slots[0] = { itemId: 'dirt', count: 50 };
  inv.slots[1] = { itemId: 'dirt', count: 60 };
  inv.slots[2] = { itemId: 'stone', count: 17 };
  inv.slots[3] = { itemId: 'pickaxe_wood', count: 1 };

  let held = null;
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  for (let step = 0; step < 200; step++) {
    const idx = Math.floor(rand() * 10);
    if (rand() < 0.5) {
      held = leftClickSlot(inv, held, idx);
    } else {
      held = rightClickSlot(inv, held, idx);
    }
    expect(totalCount(inv, held, 'dirt')).toBe(110);
    expect(totalCount(inv, held, 'stone')).toBe(17);
    expect(totalCount(inv, held, 'pickaxe_wood')).toBe(1);
  }
});

test('inventoryUi: returnHeldToInventory mengembalikan null jika masuk semua dan sisa jika penuh', () => {
  const inv = createInventory(2);
  inv.slots[0] = { itemId: 'dirt', count: 95 };
  inv.slots[1] = { itemId: 'stone', count: 10 };

  // Masuk semua
  expect(returnHeldToInventory(inv, { itemId: 'dirt', count: 3 })).toBeNull();
  expect(inv.slots[0]).toEqual({ itemId: 'dirt', count: 98 });

  // Sebagian tidak muat
  const leftover = returnHeldToInventory(inv, { itemId: 'dirt', count: 5 });
  expect(inv.slots[0]).toEqual({ itemId: 'dirt', count: 99 });
  expect(leftover).toEqual({ itemId: 'dirt', count: 4 });
});

test('inventoryUi: getPanelLayout dan hitTestPanel valid di layar 640x360', () => {
  const layout = getPanelLayout(640, 360);
  expect(layout.slots).toHaveLength(36);

  const p = layout.panel;
  expect(p.x).toBeGreaterThanOrEqual(0);
  expect(p.y).toBeGreaterThanOrEqual(0);
  expect(p.x + p.w).toBeLessThanOrEqual(640);
  expect(p.y + p.h).toBeLessThanOrEqual(360);

  for (let i = 0; i < layout.slots.length; i++) {
    const s = layout.slots[i];
    expect(s.x).toBeGreaterThanOrEqual(p.x);
    expect(s.y).toBeGreaterThanOrEqual(p.y);
    expect(s.x + s.w).toBeLessThanOrEqual(p.x + p.w);
    expect(s.y + s.h).toBeLessThanOrEqual(p.y + p.h);

    for (let j = i + 1; j < layout.slots.length; j++) {
      const o = layout.slots[j];
      const overlap =
        s.x < o.x + o.w && s.x + s.w > o.x && s.y < o.y + o.h && s.y + s.h > o.y;
      expect(overlap).toBe(false);
    }
  }

  // Urutan indeks: 0-8 baris 0 (y sama, x naik), 9 di bawah 0
  expect(layout.slots[0].y).toBe(layout.slots[8].y);
  expect(layout.slots[0].x).toBeLessThan(layout.slots[1].x);
  expect(layout.slots[9].x).toBe(layout.slots[0].x);
  expect(layout.slots[9].y).toBeGreaterThan(layout.slots[0].y + layout.slots[0].h);

  // hitTestPanel: di slot, di celah, di panel luar slot, di luar panel
  const s0 = layout.slots[0];
  expect(hitTestPanel(layout, s0.x + 5, s0.y + 5)).toEqual({ slot: 0, insidePanel: true });
  expect(hitTestPanel(layout, s0.x + s0.w + 1, s0.y + 5)).toEqual({ slot: -1, insidePanel: true });
  expect(hitTestPanel(layout, p.x + 2, p.y + 2)).toEqual({ slot: -1, insidePanel: true });
  expect(hitTestPanel(layout, p.x - 10, p.y - 10)).toEqual({ slot: -1, insidePanel: false });
});
