export const FURNACE_FUELS = {
  stick: { burnTimeSec: 5 },
  wood_block: { burnTimeSec: 8 },
  wood: { burnTimeSec: 15 },
  coal: { burnTimeSec: 80 },
  coal_block: { burnTimeSec: 320 },
};

export const FURNACE_RECIPES = [
  {
    id: 'copper_ingot',
    inputItemId: 'copper_ore',
    outputItemId: 'copper_ingot',
    outputCount: 1,
    cookTimeSec: 6,
  },
  {
    id: 'carrot_soup',
    inputItemId: 'carrot',
    outputItemId: 'carrot_soup',
    outputCount: 1,
    cookTimeSec: 5,
  },
  {
    id: 'charcoal',
    inputItemId: 'wood',
    outputItemId: 'coal',
    outputCount: 1,
    cookTimeSec: 6,
  },
  {
    id: 'iron_ingot',
    inputItemId: 'iron_ore',
    outputItemId: 'iron_ingot',
    outputCount: 1,
    cookTimeSec: 7,
  },
];
