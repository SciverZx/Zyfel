export const TOOLS = {
  hand: { id: 'hand', key: 'hand', kind: 'hand', tier: 0, power: 0.5 },
  pickaxe_wood: { id: 'pickaxe_wood', key: 'pickaxe_wood', kind: 'pickaxe', tier: 1, power: 1 },
  pickaxe_copper: { id: 'pickaxe_copper', key: 'pickaxe_copper', kind: 'pickaxe', tier: 2, power: 2 },
  pickaxe_bronze: { id: 'pickaxe_bronze', key: 'pickaxe_bronze', kind: 'pickaxe', tier: 2, power: 2.4 },
  pickaxe_iron: { id: 'pickaxe_iron', key: 'pickaxe_iron', kind: 'pickaxe', tier: 3, power: 3.0 },
  pickaxe_silver: { id: 'pickaxe_silver', key: 'pickaxe_silver', kind: 'pickaxe', tier: 4, power: 3.8 },
  pickaxe_diamond: { id: 'pickaxe_diamond', key: 'pickaxe_diamond', kind: 'pickaxe', tier: 5, power: 5.0 },
  drill_diamond: { id: 'drill_diamond', key: 'drill_diamond', kind: 'pickaxe', tier: 5, power: 7.0, usesCharge: true, maxCharge: 100, chargePerCoal: 25 },
  axe: { id: 'axe', key: 'axe', kind: 'axe', tier: 1, power: 2.0 },
  hoe: { id: 'hoe', key: 'hoe', kind: 'hoe', tier: 0, power: 0.5 },
};

export function getToolByItemId(itemId) {
  if (!itemId || itemId === 'hand') return null;
  return TOOLS[itemId] ?? null;
}
