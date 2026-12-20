import { test, expect } from '@playwright/test';
import {
  createInventory,
  addItem,
  canAddItem,
  removeItem,
  countItem,
  removeFromSlot,
  moveSlot,
  serializeInventory,
  deserializeInventory,
} from '../src/logic/inventory.js';

test('inventory: addItem mengisi hotbar dulu, menggabung tumpukan, dan memecah saat lewat maxStack', () => {
  const inv = createInventory(4);
  expect(addItem(inv, 'dirt', 50)).toBe(0);
  expect(inv.slots[0]).toEqual({ itemId: 'dirt', count: 50 });

  // Tambah 70 lagi -> 49 masuk slot 0 (jadi 99), sisa 21 ke slot 1
  expect(addItem(inv, 'dirt', 70)).toBe(0);
  expect(inv.slots[0]).toEqual({ itemId: 'dirt', count: 99 });
  expect(inv.slots[1]).toEqual({ itemId: 'dirt', count: 21 });

  // Item tidak dikenal ditolak seluruhnya
  expect(addItem(inv, 'barang_gaib', 5)).toBe(5);
  expect(inv.slots[2]).toBeNull();

  // Penuhi slot tersisa dengan batu, lalu tambah 90 dirt (slot 1 hanya muat 78 lagi -> sisa 12)
  expect(addItem(inv, 'stone', 99)).toBe(0);
  expect(addItem(inv, 'stone', 99)).toBe(0);
  expect(addItem(inv, 'dirt', 90)).toBe(12);
  expect(inv.slots[1]).toEqual({ itemId: 'dirt', count: 99 });
});

test('inventory: canAddItem tidak mengubah inventory', () => {
  const inv = createInventory(2);
  addItem(inv, 'dirt', 90);
  const snapshot = JSON.stringify(inv);

  expect(canAddItem(inv, 'dirt', 108)).toBe(true);
  expect(canAddItem(inv, 'dirt', 109)).toBe(false);
  expect(canAddItem(inv, 'tidak_ada', 1)).toBe(false);
  expect(JSON.stringify(inv)).toBe(snapshot);
});

test('inventory: removeItem lintas slot, ambil dari indeks tinggi dulu, gagal tanpa mengubah jika kurang', () => {
  const inv = createInventory(4);
  addItem(inv, 'dirt', 99); // slot 0
  addItem(inv, 'dirt', 50); // slot 1

  // Stok kurang -> false dan inventory tidak berubah
  const before = JSON.stringify(inv);
  expect(removeItem(inv, 'dirt', 200)).toBe(false);
  expect(JSON.stringify(inv)).toBe(before);

  // Kurangi 60 -> ambil 50 dari slot 1 (jadi null), lalu 10 dari slot 0 (sisa 89)
  expect(removeItem(inv, 'dirt', 60)).toBe(true);
  expect(inv.slots[1]).toBeNull();
  expect(inv.slots[0]).toEqual({ itemId: 'dirt', count: 89 });
  expect(countItem(inv, 'dirt')).toBe(89);
});

test('inventory: removeFromSlot mengurangi tepat dari slot yang dipilih', () => {
  const inv = createInventory(3);
  addItem(inv, 'stone', 5);
  expect(removeFromSlot(inv, 0, 6)).toBe(false);
  expect(removeFromSlot(inv, -1, 1)).toBe(false);
  expect(removeFromSlot(inv, 0, 2)).toBe(true);
  expect(inv.slots[0]).toEqual({ itemId: 'stone', count: 3 });
  expect(removeFromSlot(inv, 0, 3)).toBe(true);
  expect(inv.slots[0]).toBeNull();
});

test('inventory: moveSlot untuk pindah, gabung, tukar, dan input tidak valid', () => {
  const inv = createInventory(4);
  inv.slots[0] = { itemId: 'dirt', count: 60 };
  inv.slots[1] = { itemId: 'dirt', count: 50 };
  inv.slots[2] = { itemId: 'stone', count: 10 };

  // Pindah ke slot kosong
  moveSlot(inv, 2, 3);
  expect(inv.slots[2]).toBeNull();
  expect(inv.slots[3]).toEqual({ itemId: 'stone', count: 10 });

  // Gabung item sama sampai maxStack (sisa 11 tetap di asal)
  moveSlot(inv, 0, 1);
  expect(inv.slots[1]).toEqual({ itemId: 'dirt', count: 99 });
  expect(inv.slots[0]).toEqual({ itemId: 'dirt', count: 11 });

  // Tukar item berbeda
  moveSlot(inv, 0, 3);
  expect(inv.slots[0]).toEqual({ itemId: 'stone', count: 10 });
  expect(inv.slots[3]).toEqual({ itemId: 'dirt', count: 11 });

  // Input tidak valid / from === to tidak melempar error
  const before = JSON.stringify(inv);
  moveSlot(inv, 0, 0);
  moveSlot(inv, -1, 2);
  moveSlot(inv, 1, 99);
  expect(JSON.stringify(inv)).toBe(before);
});

test('inventory: alat (maxStack 1) tidak pernah menumpuk', () => {
  const inv = createInventory(3);
  expect(addItem(inv, 'pickaxe_wood', 2)).toBe(0);
  expect(inv.slots[0]).toEqual({ itemId: 'pickaxe_wood', count: 1 });
  expect(inv.slots[1]).toEqual({ itemId: 'pickaxe_wood', count: 1 });
  expect(inv.slots[2]).toBeNull();
});

test('inventory: serialize & deserialize identik dan tahan data rusak', () => {
  const inv = createInventory(5);
  addItem(inv, 'dirt', 12);
  addItem(inv, 'pickaxe_copper', 1);

  const json = JSON.parse(JSON.stringify(serializeInventory(inv)));
  const restored = deserializeInventory(json);
  expect(restored).toEqual(inv);

  // Data rusak tidak melempar error, buang item tak dikenal, potong jumlah > maxStack
  const broken = {
    size: 4,
    slots: [
      { itemId: 'dirt', count: 999 },
      { itemId: 'palsu', count: 5 },
      { itemId: 'stone', count: -3 },
      'rusak',
    ],
  };
  const safe = deserializeInventory(broken);
  expect(safe.slots[0]).toEqual({ itemId: 'dirt', count: 99 });
  expect(safe.slots[1]).toBeNull();
  expect(safe.slots[2]).toBeNull();
  expect(safe.slots[3]).toBeNull();

  // Null/undefined/angka -> inventory kosong
  expect(deserializeInventory(null).slots.length).toBe(36);
  expect(deserializeInventory(123).slots.every((s) => s === null)).toBe(true);
});
