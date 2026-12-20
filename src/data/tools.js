// Definisi alat untuk menggali dan menebang (B6, D5).
export const TOOLS = {
  hand: { id: 'hand', key: 'hand', kind: 'hand', tier: 0, power: 0.5 },
  pickaxe_wood: { id: 'pickaxe_wood', key: 'pickaxe_wood', kind: 'pickaxe', tier: 1, power: 1 },
  pickaxe_copper: { id: 'pickaxe_copper', key: 'pickaxe_copper', kind: 'pickaxe', tier: 2, power: 2 },
  axe: { id: 'axe', key: 'axe', kind: 'axe', tier: 1, power: 2.0 },
  hoe: { id: 'hoe', key: 'hoe', kind: 'hoe', tier: 0, power: 0.5 },
};

/**
 * Kembalikan definisi alat jika itemId adalah alat gali yang dikenal, selain itu null.
 */
export function getToolByItemId(itemId) {
  if (!itemId || itemId === 'hand') return null;
  return TOOLS[itemId] ?? null;
}
