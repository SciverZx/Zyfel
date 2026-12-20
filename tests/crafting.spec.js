import { test, expect } from '@playwright/test';
import { ITEMS } from '../src/data/items.js';
import { RECIPES } from '../src/data/recipes.js';
import { createInventory, countItem, serializeInventory } from '../src/logic/inventory.js';
import {
  getMissingIngredients,
  canCraft,
  craft,
  getCraftableRecipes,
  validateRecipes,
} from '../src/logic/crafting.js';

function findRecipe(id) {
  return RECIPES.find((r) => r.id === id);
}

test('crafting: validateRecipes lolos untuk RECIPES asli dan menangkap data rusak', () => {
  expect(validateRecipes(RECIPES, ITEMS)).toEqual([]);

  const badRecipes = [
    {
      id: 'dup',
      output: { itemId: 'item_asing', count: 0 },
      ingredients: [
        { itemId: 'wood', count: 1 },
        { itemId: 'wood', count: 2 },
      ],
    },
    {
      id: 'dup',
      output: { itemId: 'pickaxe_wood', count: 2 },
      ingredients: [{ itemId: 'bahan_asing', count: 0 }],
    },
  ];
  const errs = validateRecipes(badRecipes, ITEMS);
  expect(errs.some((e) => e.includes('id ganda'))).toBe(true);
  expect(errs.some((e) => e.includes('item_asing'))).toBe(true);
  expect(errs.some((e) => e.includes('bahan_asing'))).toBe(true);
  expect(errs.some((e) => e.includes('duplikat'))).toBe(true);
  expect(errs.some((e) => e.includes('bulat positif'))).toBe(true);
  expect(errs.some((e) => e.includes('maxStack'))).toBe(true);
});

test('crafting: getMissingIngredients melaporkan bahan kurang sebagian, kurang semua, dan cukup', () => {
  const recipe = findRecipe('pickaxe_copper'); // wood x8, copper_ore x6
  const inv = createInventory(10);

  // Kurang semua
  expect(getMissingIngredients(inv, recipe)).toEqual([
    { itemId: 'wood', need: 8, have: 0 },
    { itemId: 'copper_ore', need: 6, have: 0 },
  ]);

  // Kurang sebagian
  inv.slots[0] = { itemId: 'wood', count: 5 };
  inv.slots[1] = { itemId: 'copper_ore', count: 6 };
  expect(getMissingIngredients(inv, recipe)).toEqual([
    { itemId: 'wood', need: 8, have: 5 },
  ]);

  // Cukup
  inv.slots[0].count = 8;
  expect(getMissingIngredients(inv, recipe)).toEqual([]);
});

test('crafting: canCraft dan craft menangani tas penuh serta slot yang dibebaskan', () => {
  const pickaxeWood = findRecipe('pickaxe_wood'); // wood x8 -> pickaxe_wood x1
  const woodBlock = findRecipe('wood_block');     // wood x1 -> wood_block x2

  // Tas penuh tanpa slot bebas (sisa kayu masih ada setelah dikurangi -> no_space)
  const fullNoSpace = createInventory(1);
  fullNoSpace.slots[0] = { itemId: 'wood', count: 10 };
  const snapFull = JSON.stringify(serializeInventory(fullNoSpace));
  expect(canCraft(fullNoSpace, pickaxeWood)).toBe(false);
  expect(craft(fullNoSpace, pickaxeWood)).toEqual({ ok: false, reason: 'no_space' });
  expect(JSON.stringify(serializeInventory(fullNoSpace))).toBe(snapFull);

  // Tas penuh tapi pengurangan bahan menghabiskan 1 slot -> boleh
  const fullFreeSlot = createInventory(1);
  fullFreeSlot.slots[0] = { itemId: 'wood', count: 8 };
  expect(canCraft(fullFreeSlot, pickaxeWood)).toBe(true);
  expect(craft(fullFreeSlot, pickaxeWood)).toEqual({ ok: true, reason: 'ok' });
  expect(fullFreeSlot.slots[0]).toEqual({ itemId: 'pickaxe_wood', count: 1 });

  // Gagal karena kurang bahan tidak mengubah inventory
  const missingInv = createInventory(2);
  missingInv.slots[0] = { itemId: 'wood', count: 3 };
  const snapMissing = JSON.stringify(serializeInventory(missingInv));
  expect(canCraft(missingInv, pickaxeWood)).toBe(false);
  expect(craft(missingInv, pickaxeWood)).toEqual({ ok: false, reason: 'missing' });
  expect(JSON.stringify(serializeInventory(missingInv))).toBe(snapMissing);

  // wood_block menghasilkan 2 unit
  const wbInv = createInventory(2);
  wbInv.slots[0] = { itemId: 'wood', count: 1 };
  expect(craft(wbInv, woodBlock)).toEqual({ ok: true, reason: 'ok' });
  expect(countItem(wbInv, 'wood')).toBe(0);
  expect(countItem(wbInv, 'wood_block')).toBe(2);
});

test('crafting: mengurangi bahan lintas slot, alat tidak menumpuk, dan konservasi resep', () => {
  const pickaxeWood = findRecipe('pickaxe_wood'); // wood x8 -> pickaxe_wood x1
  const inv = createInventory(5);
  inv.slots[0] = { itemId: 'wood', count: 5 };
  inv.slots[1] = { itemId: 'wood', count: 12 };

  expect(craft(inv, pickaxeWood)).toEqual({ ok: true, reason: 'ok' });
  expect(countItem(inv, 'wood')).toBe(9);
  expect(countItem(inv, 'pickaxe_wood')).toBe(1);

  expect(craft(inv, pickaxeWood)).toEqual({ ok: true, reason: 'ok' });
  expect(countItem(inv, 'wood')).toBe(1);
  expect(countItem(inv, 'pickaxe_wood')).toBe(2);

  // Dua pickaxe_wood harus menempati dua slot berbeda (maxStack 1)
  const pickaxeSlots = inv.slots.filter((s) => s && s.itemId === 'pickaxe_wood');
  expect(pickaxeSlots).toHaveLength(2);
  expect(pickaxeSlots[0].count).toBe(1);
  expect(pickaxeSlots[1].count).toBe(1);
});

test('crafting: getCraftableRecipes mengembalikan daftar sesuai isi inventory', () => {
  const inv = createInventory(5);
  expect(getCraftableRecipes(inv, RECIPES)).toEqual([]);

  inv.slots[0] = { itemId: 'wood', count: 1 };
  expect(getCraftableRecipes(inv, RECIPES)).toEqual(['wood_block']);

  inv.slots[0].count = 6;
  expect(getCraftableRecipes(inv, RECIPES)).toEqual(['axe', 'wood_block']);

  inv.slots[0].count = 8;
  inv.slots[1] = { itemId: 'stone', count: 3 };
  expect(getCraftableRecipes(inv, RECIPES)).toEqual([
    'pickaxe_wood',
    'axe',
    'hoe',
    'sword_wood',
    'wood_block',
  ]);
});
