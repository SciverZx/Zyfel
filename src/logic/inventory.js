import { INVENTORY_SIZE } from '../config.js';
import { ITEMS } from '../data/items.js';

/**
 * Buat inventory kosong berukuran size (default 36: slot 0-8 hotbar, 9-35 tas utama).
 */
export function createInventory(size = INVENTORY_SIZE) {
  return {
    slots: new Array(size).fill(null),
  };
}

/**
 * Hitung total jumlah itemId di seluruh slot inventory.
 */
export function countItem(inv, itemId) {
  let total = 0;
  for (const slot of inv.slots) {
    if (slot && slot.itemId === itemId) {
      total += slot.count;
    }
  }
  return total;
}

/**
 * Cek apakah count itemId bisa masuk seluruhnya tanpa mengubah inventory.
 */
export function canAddItem(inv, itemId, count) {
  const itemDef = ITEMS[itemId];
  if (!itemDef) return false;
  if (count <= 0) return true;

  let capacity = 0;
  for (const slot of inv.slots) {
    if (!slot) {
      capacity += itemDef.maxStack;
    } else if (slot.itemId === itemId && slot.count < itemDef.maxStack) {
      capacity += itemDef.maxStack - slot.count;
    }
    if (capacity >= count) return true;
  }
  return false;
}

/**
 * Tambahkan itemId sejumlah count ke inventory.
 * Isi tumpukan yang sudah ada dulu, lalu slot kosong mulai dari indeks 0 (hotbar).
 * Mengembalikan sisa yang tidak muat (0 jika semua masuk).
 */
export function addItem(inv, itemId, count) {
  const itemDef = ITEMS[itemId];
  if (!itemDef) return count;
  if (count <= 0) return 0;

  let remaining = count;

  // 1) Gabung ke tumpukan yang sudah ada dan belum penuh
  for (let i = 0; i < inv.slots.length && remaining > 0; i++) {
    const slot = inv.slots[i];
    if (slot && slot.itemId === itemId && slot.count < itemDef.maxStack) {
      const add = Math.min(remaining, itemDef.maxStack - slot.count);
      slot.count += add;
      remaining -= add;
    }
  }

  // 2) Isi slot kosong mulai dari indeks 0 (hotbar) ke atas
  for (let i = 0; i < inv.slots.length && remaining > 0; i++) {
    if (!inv.slots[i]) {
      const add = Math.min(remaining, itemDef.maxStack);
      inv.slots[i] = { itemId, count: add };
      remaining -= add;
    }
  }

  return remaining;
}

/**
 * Kurangi itemId sejumlah count dari inventory, mengambil dari slot indeks tinggi dulu.
 * Jika stok tidak cukup, inventory TIDAK berubah dan mengembalikan false.
 */
export function removeItem(inv, itemId, count) {
  if (count <= 0) return true;
  if (countItem(inv, itemId) < count) return false;

  let remaining = count;
  for (let i = inv.slots.length - 1; i >= 0 && remaining > 0; i--) {
    const slot = inv.slots[i];
    if (!slot || slot.itemId !== itemId) continue;

    if (slot.count <= remaining) {
      remaining -= slot.count;
      inv.slots[i] = null;
    } else {
      slot.count -= remaining;
      remaining = 0;
    }
  }

  return true;
}

/**
 * Kurangi item dari satu slot tertentu.
 * Mengembalikan true jika berhasil, false jika indeks tidak valid atau jumlah kurang.
 */
export function removeFromSlot(inv, slotIndex, count) {
  if (
    !Number.isInteger(slotIndex) ||
    slotIndex < 0 ||
    slotIndex >= inv.slots.length ||
    count <= 0
  ) {
    return false;
  }

  const slot = inv.slots[slotIndex];
  if (!slot || slot.count < count) return false;

  slot.count -= count;
  if (slot.count === 0) {
    inv.slots[slotIndex] = null;
  }
  return true;
}

/**
 * Pindah, gabung (jika item sama), atau tukar isi slot from -> to.
 * Abaikan indeks tidak valid atau from === to.
 */
export function moveSlot(inv, from, to) {
  const len = inv.slots.length;
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from < 0 ||
    from >= len ||
    to < 0 ||
    to >= len ||
    from === to
  ) {
    return;
  }

  const src = inv.slots[from];
  if (!src) return;

  const dst = inv.slots[to];
  if (!dst) {
    inv.slots[to] = src;
    inv.slots[from] = null;
    return;
  }

  if (src.itemId === dst.itemId) {
    const itemDef = ITEMS[src.itemId];
    const maxStack = itemDef ? itemDef.maxStack : 1;
    const space = maxStack - dst.count;
    if (space > 0) {
      const move = Math.min(space, src.count);
      dst.count += move;
      src.count -= move;
      if (src.count <= 0) {
        inv.slots[from] = null;
      }
    }
    return;
  }

  // Item berbeda -> tukar posisi
  inv.slots[to] = src;
  inv.slots[from] = dst;
}

/**
 * Serialisasi inventory menjadi objek JSON sederhana untuk save game.
 */
export function serializeInventory(inv) {
  return {
    size: inv.slots.length,
    slots: inv.slots.map((slot) =>
      slot ? { itemId: slot.itemId, count: slot.count } : null
    ),
  };
}

/**
 * Deserialisasi data inventory yang tahan data rusak:
 * item tidak dikenal dibuang, jumlah di atas maxStack dipotong, tanpa melempar error.
 */
export function deserializeInventory(data, fallbackSize = INVENTORY_SIZE) {
  const rawSlots = Array.isArray(data)
    ? data
    : data && Array.isArray(data.slots)
      ? data.slots
      : null;

  const targetSize =
    data && Number.isInteger(data.size) && data.size > 0
      ? data.size
      : rawSlots && rawSlots.length > 0
        ? rawSlots.length
        : fallbackSize;

  const inv = createInventory(targetSize);
  if (!rawSlots) return inv;

  const limit = Math.min(targetSize, rawSlots.length);
  for (let i = 0; i < limit; i++) {
    const entry = rawSlots[i];
    if (!entry || typeof entry !== 'object') continue;
    const itemDef = ITEMS[entry.itemId];
    if (!itemDef) continue;
    const count = Number(entry.count);
    if (!Number.isFinite(count) || count <= 0) continue;
    inv.slots[i] = {
      itemId: entry.itemId,
      count: Math.min(itemDef.maxStack, Math.floor(count)),
    };
  }

  return inv;
}
