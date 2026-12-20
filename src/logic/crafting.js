import { countItem, removeItem, addItem, canAddItem } from './inventory.js';

function cloneInventory(inv) {
  return {
    slots: inv.slots.map((slot) =>
      slot ? { itemId: slot.itemId, count: slot.count } : null
    ),
  };
}

/**
 * Kembalikan daftar bahan yang kurang: [{ itemId, need, have }].
 * Array kosong berarti semua bahan mencukupi.
 */
export function getMissingIngredients(inv, recipe) {
  if (!inv || !recipe || !Array.isArray(recipe.ingredients)) return [];
  const missing = [];
  for (const ing of recipe.ingredients) {
    const have = countItem(inv, ing.itemId);
    if (have < ing.count) {
      missing.push({ itemId: ing.itemId, need: ing.count, have });
    }
  }
  return missing;
}

/**
 * Cek apakah resep bisa dibuat sekarang:
 * bahan cukup DAN hasil muat setelah bahan dikurangi (simulasi pada salinan inventory).
 */
export function canCraft(inv, recipe) {
  if (!inv || !recipe || !recipe.output) return false;
  if (getMissingIngredients(inv, recipe).length > 0) return false;

  const sim = cloneInventory(inv);
  for (const ing of recipe.ingredients) {
    if (!removeItem(sim, ing.itemId, ing.count)) {
      return false;
    }
  }
  return canAddItem(sim, recipe.output.itemId, recipe.output.count);
}

/**
 * Buat item dari resep secara atomik.
 * Jika gagal ('missing' atau 'no_space'), inventory asli TIDAK berubah sama sekali.
 */
export function craft(inv, recipe) {
  if (!inv || !recipe || !recipe.output) {
    return { ok: false, reason: 'missing' };
  }
  if (getMissingIngredients(inv, recipe).length > 0) {
    return { ok: false, reason: 'missing' };
  }

  const sim = cloneInventory(inv);
  for (const ing of recipe.ingredients) {
    if (!removeItem(sim, ing.itemId, ing.count)) {
      return { ok: false, reason: 'missing' };
    }
  }
  if (!canAddItem(sim, recipe.output.itemId, recipe.output.count)) {
    return { ok: false, reason: 'no_space' };
  }

  for (const ing of recipe.ingredients) {
    removeItem(inv, ing.itemId, ing.count);
  }
  addItem(inv, recipe.output.itemId, recipe.output.count);
  return { ok: true, reason: 'ok' };
}

/**
 * Kembalikan array id resep yang dapat dibuat sekarang.
 */
export function getCraftableRecipes(inv, recipes) {
  if (!inv || !Array.isArray(recipes)) return [];
  return recipes.filter((recipe) => canCraft(inv, recipe)).map((recipe) => recipe.id);
}

/**
 * Validasi daftar resep terhadap definisi items.
 * Mengembalikan array pesan error (kosong jika semua valid).
 */
export function validateRecipes(recipes, items) {
  const errors = [];
  if (!Array.isArray(recipes)) {
    return ['Daftar resep harus berupa array'];
  }
  const seenIds = new Set();

  for (let i = 0; i < recipes.length; i++) {
    const r = recipes[i];
    const label = r && r.id ? `resep "${r.id}"` : `resep indeks ${i}`;

    if (!r || typeof r.id !== 'string' || r.id.trim() === '') {
      errors.push(`${label}: id tidak valid`);
    } else if (seenIds.has(r.id)) {
      errors.push(`${label}: id ganda`);
    } else {
      seenIds.add(r.id);
    }

    if (!r?.output || typeof r.output.itemId !== 'string') {
      errors.push(`${label}: output tidak valid`);
    } else {
      const outDef = items[r.output.itemId];
      if (!outDef) {
        errors.push(`${label}: output itemId "${r.output.itemId}" tidak ada di items.js`);
      }
      if (!Number.isInteger(r.output.count) || r.output.count <= 0) {
        errors.push(`${label}: output count harus bilangan bulat positif`);
      } else if (outDef && r.output.count > outDef.maxStack) {
        errors.push(`${label}: output count ${r.output.count} melebihi maxStack ${outDef.maxStack}`);
      }
    }

    if (!Array.isArray(r?.ingredients) || r.ingredients.length === 0) {
      errors.push(`${label}: ingredients harus berupa array tidak kosong`);
      continue;
    }

    const seenIngs = new Set();
    for (const ing of r.ingredients) {
      if (!ing || typeof ing.itemId !== 'string') {
        errors.push(`${label}: bahan tidak valid`);
        continue;
      }
      if (!items[ing.itemId]) {
        errors.push(`${label}: bahan itemId "${ing.itemId}" tidak ada di items.js`);
      }
      if (!Number.isInteger(ing.count) || ing.count <= 0) {
        errors.push(`${label}: jumlah bahan "${ing.itemId}" harus bilangan bulat positif`);
      }
      if (seenIngs.has(ing.itemId)) {
        errors.push(`${label}: bahan "${ing.itemId}" duplikat`);
      } else {
        seenIngs.add(ing.itemId);
      }
    }
  }

  return errors;
}
