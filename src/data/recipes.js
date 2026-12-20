// Resep crafting Zyfel. Urutan array = urutan tampil di panel crafting nanti.
// Nama tampil diambil dari item hasil di src/data/items.js (tanpa field name).
export const RECIPES = [
  {
    id: 'pickaxe_wood',
    output: { itemId: 'pickaxe_wood', count: 1 },
    ingredients: [{ itemId: 'wood', count: 8 }],
  },
  {
    id: 'pickaxe_copper',
    output: { itemId: 'pickaxe_copper', count: 1 },
    ingredients: [
      { itemId: 'wood', count: 8 },
      { itemId: 'copper_ore', count: 6 },
    ],
  },
  {
    id: 'axe',
    output: { itemId: 'axe', count: 1 },
    ingredients: [{ itemId: 'wood', count: 6 }],
  },
  {
    id: 'hoe',
    output: { itemId: 'hoe', count: 1 },
    ingredients: [
      { itemId: 'wood', count: 5 },
      { itemId: 'stone', count: 3 },
    ],
  },
  {
    id: 'sword_wood',
    output: { itemId: 'sword_wood', count: 1 },
    ingredients: [{ itemId: 'wood', count: 7 }],
  },
  {
    id: 'sword_copper',
    output: { itemId: 'sword_copper', count: 1 },
    ingredients: [
      { itemId: 'copper_ore', count: 8 },
      { itemId: 'wood', count: 3 },
    ],
  },
  {
    id: 'wood_block',
    output: { itemId: 'wood_block', count: 2 },
    ingredients: [{ itemId: 'wood', count: 1 }],
  },
];
