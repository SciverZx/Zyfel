import {
  HOTBAR_SIZE,
  HOTBAR_SLOT_SIZE,
  HOTBAR_SLOT_GAP,
  HOTBAR_BOTTOM_MARGIN,
} from '../config.js';

/**
 * Geser indeks slot hotbar dengan wrap-around (mendukung delta negatif dan besar).
 */
export function cycleSlot(index, delta, size = HOTBAR_SIZE) {
  if (size <= 0) return 0;
  return (((index + delta) % size) + size) % size;
}

/**
 * Konversi angka tombol keyboard 1-9 menjadi indeks slot 0-8; selain itu null.
 */
export function slotFromKeyNumber(n) {
  if (Number.isInteger(n) && n >= 1 && n <= 9) {
    return n - 1;
  }
  return null;
}

/**
 * Hitung layout 9 slot hotbar di bawah tengah layar beserta rect gabungan seluruh hotbar.
 */
export function getHotbarLayout(viewW, viewH) {
  const count = HOTBAR_SIZE;
  const size = HOTBAR_SLOT_SIZE;
  const gap = HOTBAR_SLOT_GAP;
  const totalW = count * size + (count - 1) * gap;
  const startX = Math.round((viewW - totalW) / 2);
  const startY = viewH - HOTBAR_BOTTOM_MARGIN - size;

  const slots = [];
  for (let i = 0; i < count; i++) {
    slots.push({
      x: startX + i * (size + gap),
      y: startY,
      w: size,
      h: size,
    });
  }

  return {
    slots,
    bounds: {
      x: startX,
      y: startY,
      w: totalW,
      h: size,
    },
  };
}

/**
 * Cek indeks slot hotbar yang berada di koordinat (x, y), atau -1 jika di luar/celah.
 */
export function hitTestHotbar(layout, x, y) {
  const slots = Array.isArray(layout) ? layout : layout?.slots;
  if (!slots) return -1;
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    if (x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) {
      return i;
    }
  }
  return -1;
}
