import { ITEMS } from '../data/items.js';
import { addItem } from './inventory.js';

export const EQUIPMENT_SLOTS = ['head', 'body', 'legs', 'feet', 'accessory'];

export function createEquipment() {
  return {
    head: null,
    body: null,
    legs: null,
    feet: null,
    accessory: null,
  };
}

export function isValidEquipSlot(slot) {
  return EQUIPMENT_SLOTS.includes(slot);
}

export function getEquipSlotForItem(itemId, items = ITEMS) {
  const def = itemId && items ? items[itemId] : null;
  if (!def || !isValidEquipSlot(def.equipSlot)) return null;
  return def.equipSlot;
}

export function getEquippedItemIds(equipment) {
  if (!equipment || typeof equipment !== 'object') return [];
  const ids = [];
  for (const slot of EQUIPMENT_SLOTS) {
    const entry = equipment[slot];
    if (entry && typeof entry.itemId === 'string') {
      ids.push(entry.itemId);
    }
  }
  return ids;
}

export function getTotalDefense(equipment, items = ITEMS) {
  if (!equipment || typeof equipment !== 'object') return 0;
  let total = 0;
  for (const slot of ['head', 'body', 'legs', 'feet']) {
    const entry = equipment[slot];
    if (!entry || !entry.itemId) continue;
    const def = items ? items[entry.itemId] : null;
    if (def && Number.isFinite(def.defense) && def.defense > 0) {
      total += def.defense;
    }
  }
  return total;
}

export function getArmorSetForSlot(equipment, slot, items = ITEMS) {
  if (!equipment || !isValidEquipSlot(slot)) return null;
  const entry = equipment[slot];
  if (!entry || !entry.itemId) return null;
  const def = items ? items[entry.itemId] : null;
  return def && typeof def.armorSet === 'string' ? def.armorSet : null;
}

export function equipFromInventory(inv, equipment, invSlotIndex, items = ITEMS) {
  if (
    !inv ||
    !Array.isArray(inv.slots) ||
    !equipment ||
    !Number.isInteger(invSlotIndex) ||
    invSlotIndex < 0 ||
    invSlotIndex >= inv.slots.length
  ) {
    return { ok: false, reason: 'invalid_slot' };
  }

  const slotItem = inv.slots[invSlotIndex];
  if (!slotItem || !slotItem.itemId || slotItem.count <= 0) {
    return { ok: false, reason: 'empty_slot' };
  }

  const equipSlot = getEquipSlotForItem(slotItem.itemId, items);
  if (!equipSlot) {
    return { ok: false, reason: 'not_equippable' };
  }

  const prev = equipment[equipSlot] ? { ...equipment[equipSlot] } : null;
  equipment[equipSlot] = { itemId: slotItem.itemId, count: 1 };

  if (slotItem.count <= 1) {
    inv.slots[invSlotIndex] = prev;
  } else {
    slotItem.count -= 1;
    if (prev) {
      const leftover = addItem(inv, prev.itemId, prev.count);
      if (leftover > 0) {
        // Revert if inventory has no space for swapped item
        slotItem.count += 1;
        equipment[equipSlot] = prev;
        return { ok: false, reason: 'inventory_full' };
      }
    }
  }

  return { ok: true, equipSlot, equipped: equipment[equipSlot], swapped: prev };
}

export function unequipToInventory(inv, equipment, equipSlot, items = ITEMS) {
  if (!inv || !equipment || !isValidEquipSlot(equipSlot)) {
    return { ok: false, reason: 'invalid_slot' };
  }
  const current = equipment[equipSlot];
  if (!current || !current.itemId) {
    return { ok: false, reason: 'empty_slot' };
  }
  if (!items || !items[current.itemId]) {
    equipment[equipSlot] = null;
    return { ok: false, reason: 'unknown_item' };
  }
  const leftover = addItem(inv, current.itemId, current.count ?? 1);
  if (leftover > 0) {
    return { ok: false, reason: 'inventory_full' };
  }
  equipment[equipSlot] = null;
  return { ok: true, equipSlot, unequipped: current };
}

export function clickEquipmentSlot(equipment, held, equipSlot, items = ITEMS) {
  if (!equipment || !isValidEquipSlot(equipSlot)) return held;

  const current = equipment[equipSlot];
  if (!held) {
    if (!current) return null;
    equipment[equipSlot] = null;
    return { itemId: current.itemId, count: current.count ?? 1 };
  }

  const targetSlot = getEquipSlotForItem(held.itemId, items);
  if (targetSlot !== equipSlot) {
    return held;
  }

  if (held.count > 1) {
    if (current) return held;
    equipment[equipSlot] = { itemId: held.itemId, count: 1 };
    return { itemId: held.itemId, count: held.count - 1 };
  }

  equipment[equipSlot] = { itemId: held.itemId, count: 1 };
  return current ? { itemId: current.itemId, count: current.count ?? 1 } : null;
}

export function serializeEquipment(equipment) {
  const out = createEquipment();
  if (!equipment || typeof equipment !== 'object') return out;
  for (const slot of EQUIPMENT_SLOTS) {
    const entry = equipment[slot];
    if (entry && typeof entry.itemId === 'string') {
      out[slot] = { itemId: entry.itemId, count: 1 };
    }
  }
  return out;
}

export function deserializeEquipment(data, items = ITEMS) {
  const out = createEquipment();
  if (!data || typeof data !== 'object') return out;
  for (const slot of EQUIPMENT_SLOTS) {
    const entry = data[slot];
    if (!entry || typeof entry !== 'object' || typeof entry.itemId !== 'string') continue;
    if (getEquipSlotForItem(entry.itemId, items) !== slot) continue;
    out[slot] = { itemId: entry.itemId, count: 1 };
  }
  return out;
}
