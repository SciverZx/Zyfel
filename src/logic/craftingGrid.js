import { addItem, canAddItem } from './inventory.js';

export function createCraftingGrid(size = 2) {
  const s = Number.isInteger(size) && size > 0 ? size : 2;
  return new Array(s * s).fill(null);
}

export function cloneCraftingGrid(grid) {
  if (!Array.isArray(grid)) return [];
  return grid.map((slot) =>
    slot && slot.itemId && slot.count > 0
      ? { itemId: slot.itemId, count: slot.count }
      : null
  );
}

export function extractTrimmedMatrix(grid, size) {
  if (!Array.isArray(grid) || !Number.isInteger(size) || size <= 0) {
    return null;
  }
  let minR = size;
  let maxR = -1;
  let minC = size;
  let maxC = -1;

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const slot = grid[r * size + c];
      if (slot && slot.itemId && slot.count > 0) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }

  if (maxR < minR || maxC < minC) {
    return null;
  }

  const height = maxR - minR + 1;
  const width = maxC - minC + 1;
  const rows = [];
  for (let r = 0; r < height; r += 1) {
    const row = [];
    for (let c = 0; c < width; c += 1) {
      const slot = grid[(minR + r) * size + (minC + c)];
      row.push(slot && slot.itemId && slot.count > 0 ? slot.itemId : null);
    }
    rows.push(row);
  }
  return { width, height, rows, offsetRow: minR, offsetCol: minC };
}

export function recipeToMatrix(recipe) {
  if (!recipe || !Array.isArray(recipe.pattern) || !recipe.legend) return null;
  const rawH = recipe.pattern.length;
  if (rawH === 0) return null;
  const rawW = recipe.pattern[0].length;
  if (rawW === 0) return null;

  let minR = rawH;
  let maxR = -1;
  let minC = rawW;
  let maxC = -1;

  for (let r = 0; r < rawH; r += 1) {
    const line = recipe.pattern[r];
    if (typeof line !== 'string' || line.length !== rawW) return null;
    for (let c = 0; c < rawW; c += 1) {
      const ch = line[c];
      if (ch !== '.' && ch !== ' ') {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }

  if (maxR < minR || maxC < minC) return null;

  const height = maxR - minR + 1;
  const width = maxC - minC + 1;
  const rows = [];
  for (let r = 0; r < height; r += 1) {
    const row = [];
    for (let c = 0; c < width; c += 1) {
      const ch = recipe.pattern[minR + r][minC + c];
      if (ch === '.' || ch === ' ') {
        row.push(null);
      } else {
        const itemId = recipe.legend[ch];
        if (!itemId) return null;
        row.push(itemId);
      }
    }
    rows.push(row);
  }
  return { width, height, rows };
}

export function mirrorMatrix(matrix) {
  if (!matrix || !Array.isArray(matrix.rows)) return null;
  return {
    width: matrix.width,
    height: matrix.height,
    rows: matrix.rows.map((row) => [...row].reverse()),
  };
}

export function matricesEqual(a, b) {
  if (!a || !b) return false;
  if (a.width !== b.width || a.height !== b.height) return false;
  for (let r = 0; r < a.height; r += 1) {
    for (let c = 0; c < a.width; c += 1) {
      if (a.rows[r][c] !== b.rows[r][c]) return false;
    }
  }
  return true;
}

export function matchRecipe(grid, size, recipes) {
  if (!Array.isArray(recipes)) return null;
  const trimmed = extractTrimmedMatrix(grid, size);
  if (!trimmed) return null;

  for (const recipe of recipes) {
    const target = recipeToMatrix(recipe);
    if (!target) continue;
    if (target.width > size || target.height > size) continue;
    if (matricesEqual(trimmed, target)) {
      return recipe;
    }
    if (target.width > 1 && matricesEqual(trimmed, mirrorMatrix(target))) {
      return recipe;
    }
  }
  return null;
}

export function canCraftFromGrid(grid, size, recipes, inv = null) {
  const recipe = matchRecipe(grid, size, recipes);
  if (!recipe || !recipe.output) {
    return { ok: false, reason: 'no_match', recipe: null };
  }
  if (inv && !canAddItem(inv, recipe.output.itemId, recipe.output.count)) {
    return { ok: false, reason: 'no_space', recipe };
  }
  return { ok: true, reason: 'ok', recipe };
}

export function craftFromGrid(grid, size, recipes, inv = null) {
  const check = canCraftFromGrid(grid, size, recipes, inv);
  if (!check.ok) {
    return { ok: false, reason: check.reason, recipe: check.recipe, output: null };
  }

  const { recipe } = check;
  const occupiedIndices = [];
  for (let i = 0; i < size * size; i += 1) {
    const slot = grid[i];
    if (slot && slot.itemId && slot.count > 0) {
      occupiedIndices.push(i);
    }
  }

  if (inv) {
    const leftover = addItem(inv, recipe.output.itemId, recipe.output.count);
    if (leftover > 0) {
      return { ok: false, reason: 'no_space', recipe, output: null };
    }
  }

  for (const idx of occupiedIndices) {
    const slot = grid[idx];
    const nextCount = slot.count - 1;
    grid[idx] = nextCount > 0 ? { itemId: slot.itemId, count: nextCount } : null;
  }

  return {
    ok: true,
    reason: 'ok',
    recipe,
    output: { itemId: recipe.output.itemId, count: recipe.output.count },
  };
}

export function validateGridRecipes(recipes, items) {
  const errors = [];
  if (!Array.isArray(recipes)) {
    return ['Daftar resep grid harus berupa array'];
  }
  const seenIds = new Set();

  for (let i = 0; i < recipes.length; i += 1) {
    const r = recipes[i];
    const label = r && r.id ? `resep grid "${r.id}"` : `resep grid indeks ${i}`;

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

    if (!Array.isArray(r?.pattern) || r.pattern.length === 0) {
      errors.push(`${label}: pattern harus berupa array tidak kosong`);
      continue;
    }
    const rowLen = typeof r.pattern[0] === 'string' ? r.pattern[0].length : 0;
    if (rowLen === 0 || rowLen > 3 || r.pattern.length > 3) {
      errors.push(`${label}: ukuran pattern harus 1..3`);
    }
    if (!r.legend || typeof r.legend !== 'object') {
      errors.push(`${label}: legend tidak valid`);
      continue;
    }
    let hasCell = false;
    for (let row = 0; row < r.pattern.length; row += 1) {
      const line = r.pattern[row];
      if (typeof line !== 'string' || line.length !== rowLen) {
        errors.push(`${label}: baris pattern ${row} tidak seragam panjangnya`);
        continue;
      }
      for (const ch of line) {
        if (ch === '.' || ch === ' ') continue;
        hasCell = true;
        const itemId = r.legend[ch];
        if (!itemId) {
          errors.push(`${label}: simbol "${ch}" tidak ada di legend`);
        } else if (!items[itemId]) {
          errors.push(`${label}: bahan itemId "${itemId}" tidak ada di items.js`);
        }
      }
    }
    if (!hasCell) {
      errors.push(`${label}: pattern kosong`);
    }
  }

  return errors;
}
