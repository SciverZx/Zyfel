// Definisi alat untuk menggali (B6).
export const TOOLS = {
  hand: { id: 'hand', key: 'hand', tier: 0, power: 0.5 },
  pickaxe_wood: { id: 'pickaxe_wood', key: 'pickaxe_wood', tier: 1, power: 1 },
  pickaxe_copper: { id: 'pickaxe_copper', key: 'pickaxe_copper', tier: 2, power: 2 },
};

/**
 * Kembalikan definisi alat jika itemId adalah alat gali yang dikenal, selain itu null.
 */
export function getToolByItemId(itemId) {
  if (!itemId || itemId === 'hand') return null;
  return TOOLS[itemId] ?? null;
}
