import { INVENTORY_SIZE } from '../config.js';
import { ITEMS } from '../data/items.js';

export function createInventory(size = INVENTORY_SIZE) {
  return {
    slots: new Array(size).fill(null),
  };
}

export function countItem(inv, itemId) {
  let total = 0;
  for (const slot of inv.slots) {
    if (slot && slot.itemId === itemId) {
      total += slot.count;
    }
  }
  return total;
}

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

export function addItem(inv, itemId, count) {
  const itemDef = ITEMS[itemId];
  if (!itemDef) return count;
  if (count <= 0) return 0;

  let remaining = count;

  for (let i = 0; i < inv.slots.length && remaining > 0; i++) {
    const slot = inv.slots[i];
    if (slot && slot.itemId === itemId && slot.count < itemDef.maxStack) {
      const add = Math.min(remaining, itemDef.maxStack - slot.count);
      slot.count += add;
      remaining -= add;
    }
  }

  for (let i = 0; i < inv.slots.length && remaining > 0; i++) {
    if (!inv.slots[i]) {
      const add = Math.min(remaining, itemDef.maxStack);
      inv.slots[i] = { itemId, count: add };
      remaining -= add;
    }
  }

  return remaining;
}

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

  inv.slots[to] = src;
  inv.slots[from] = dst;
}

export function serializeInventory(inv) {
  return {
    size: inv.slots.length,
    slots: inv.slots.map((slot) =>
      slot ? { itemId: slot.itemId, count: slot.count } : null
    ),
  };
}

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
