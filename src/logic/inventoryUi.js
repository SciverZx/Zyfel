import {
  HOTBAR_SIZE,
  INVENTORY_SIZE,
  INVENTORY_SLOT_SIZE,
  INVENTORY_SLOT_GAP,
  INVENTORY_PANEL_PADDING,
} from '../config.js';
import { ITEMS } from '../data/items.js';
import { addItem } from './inventory.js';
import { EQUIPMENT_SLOTS, equipFromInventory } from './equipment.js';

const PANEL_COLS = HOTBAR_SIZE;
const PANEL_TITLE_HEIGHT = 24;
const PANEL_HOTBAR_EXTRA_GAP = 6;

function isValidSlotIndex(inv, index) {
  return Boolean(
    inv &&
    Array.isArray(inv.slots) &&
    Number.isInteger(index) &&
    index >= 0 &&
    index < inv.slots.length
  );
}

export function leftClickSlot(inv, held, index) {
  if (!isValidSlotIndex(inv, index)) return held;

  const slot = inv.slots[index];
  if (!held) {
    if (!slot) return null;
    inv.slots[index] = null;
    return { itemId: slot.itemId, count: slot.count };
  }

  if (!slot) {
    inv.slots[index] = { itemId: held.itemId, count: held.count };
    return null;
  }

  if (slot.itemId === held.itemId) {
    const maxStack = ITEMS[slot.itemId]?.maxStack ?? 1;
    const space = Math.max(0, maxStack - slot.count);
    const move = Math.min(space, held.count);
    slot.count += move;
    const remaining = held.count - move;
    return remaining > 0 ? { itemId: held.itemId, count: remaining } : null;
  }

  inv.slots[index] = { itemId: held.itemId, count: held.count };
  return { itemId: slot.itemId, count: slot.count };
}

export function rightClickSlot(inv, held, index) {
  if (!isValidSlotIndex(inv, index)) return held;

  const slot = inv.slots[index];
  if (!held) {
    if (!slot) return null;
    const take = Math.ceil(slot.count / 2);
    const rest = slot.count - take;
    if (rest <= 0) {
      inv.slots[index] = null;
    } else {
      slot.count = rest;
    }
    return { itemId: slot.itemId, count: take };
  }

  if (!slot) {
    inv.slots[index] = { itemId: held.itemId, count: 1 };
    const remaining = held.count - 1;
    return remaining > 0 ? { itemId: held.itemId, count: remaining } : null;
  }

  if (slot.itemId === held.itemId) {
    const maxStack = ITEMS[slot.itemId]?.maxStack ?? 1;
    if (slot.count < maxStack) {
      slot.count += 1;
      const remaining = held.count - 1;
      return remaining > 0 ? { itemId: held.itemId, count: remaining } : null;
    }
  }

  return held;
}

export function returnHeldToInventory(inv, held) {
  if (!held || !held.itemId || held.count <= 0) return null;
  const remaining = addItem(inv, held.itemId, held.count);
  return remaining > 0 ? { itemId: held.itemId, count: remaining } : null;
}

export function getPanelLayout(viewW, viewH) {
  const cols = PANEL_COLS;
  const rows = Math.ceil(INVENTORY_SIZE / cols);
  const size = INVENTORY_SLOT_SIZE;
  const gap = INVENTORY_SLOT_GAP;
  const pad = INVENTORY_PANEL_PADDING;

  const gridW = cols * size + (cols - 1) * gap;
  const gridH = rows * size + (rows - 1) * gap + PANEL_HOTBAR_EXTRA_GAP;

  const panelW = gridW + pad * 2;
  const panelH = pad + PANEL_TITLE_HEIGHT + gridH + pad;
  const panelX = Math.round((viewW - panelW) / 2);
  const panelY = Math.round((viewH - panelH) / 2);

  const title = {
    x: panelX + pad,
    y: panelY + pad,
    w: gridW,
    h: PANEL_TITLE_HEIGHT,
  };

  const gridStartX = panelX + pad;
  const gridStartY = panelY + pad + PANEL_TITLE_HEIGHT;

  const slots = [];
  for (let i = 0; i < INVENTORY_SIZE; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const extraY = row >= 1 ? PANEL_HOTBAR_EXTRA_GAP : 0;
    slots.push({
      x: gridStartX + col * (size + gap),
      y: gridStartY + row * (size + gap) + extraY,
      w: size,
      h: size,
    });
  }

  return {
    panel: { x: panelX, y: panelY, w: panelW, h: panelH },
    title,
    slots,
    dividerY: gridStartY + size + Math.round((gap + PANEL_HOTBAR_EXTRA_GAP) / 2),
  };
}

export function hitTestPanel(layout, x, y) {
  if (!layout || !layout.panel || !Array.isArray(layout.slots)) {
    return { slot: -1, insidePanel: false };
  }

  const p = layout.panel;
  const insidePanel = x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h;
  if (!insidePanel) {
    return { slot: -1, insidePanel: false };
  }

  for (let i = 0; i < layout.slots.length; i++) {
    const s = layout.slots[i];
    if (x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) {
      return { slot: i, insidePanel: true };
    }
  }

  return { slot: -1, insidePanel: true };
}

export function shiftClickSlot(inv, equipment, index) {
  if (!isValidSlotIndex(inv, index)) {
    return { ok: false, reason: 'invalid_slot' };
  }
  return equipFromInventory(inv, equipment, index, ITEMS);
}

export function getEquipmentLayout(invLayout, opts = {}) {
  const size = opts.slotSize ?? invLayout?.slotSize ?? INVENTORY_SLOT_SIZE;
  const gap = opts.gap ?? INVENTORY_SLOT_GAP;
  const pad = opts.pad ?? 8;
  const panelGap = opts.panelGap ?? 6;
  const titleH = invLayout?.title?.h ?? PANEL_TITLE_HEIGHT;

  const panelW = size + pad * 2;
  const slotsH = EQUIPMENT_SLOTS.length * size + (EQUIPMENT_SLOTS.length - 1) * gap;
  const panelH = Math.max(invLayout?.panel?.h ?? 0, pad + titleH + slotsH + pad);
  const panelX = (invLayout?.panel?.x ?? 0) - panelGap - panelW;
  const panelY = invLayout?.panel?.y ?? 0;
  const bodyH = panelH - pad * 2 - titleH;
  const startY = panelY + pad + titleH + Math.round((bodyH - slotsH) / 2);

  const slots = EQUIPMENT_SLOTS.map((key, idx) => ({
    key,
    x: panelX + pad,
    y: startY + idx * (size + gap),
    w: size,
    h: size,
  }));

  return {
    panel: { x: panelX, y: panelY, w: panelW, h: panelH },
    title: { x: panelX + pad, y: panelY + pad, w: size, h: titleH },
    slots,
    slotSize: size,
  };
}

export function hitTestEquipment(equipLayout, x, y) {
  if (!equipLayout || !equipLayout.panel || !Array.isArray(equipLayout.slots)) {
    return { slot: null, insidePanel: false };
  }
  const p = equipLayout.panel;
  const insidePanel = x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h;
  if (!insidePanel) {
    return { slot: null, insidePanel: false };
  }
  for (const s of equipLayout.slots) {
    if (x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) {
      return { slot: s.key, insidePanel: true };
    }
  }
  return { slot: null, insidePanel: true };
}
