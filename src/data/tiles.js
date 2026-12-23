import { CROPS } from './crops.js';

export const TILES = {
  dirt: { id: 0, key: 'dirt', solid: true, minable: true, kind: 'any', material: 'dirt', hardness: 0.6, minTier: 0, drop: 'dirt', tillable: true, tillTo: 5 },
  grass: { id: 1, key: 'grass', solid: true, minable: true, kind: 'any', material: 'dirt', hardness: 0.6, minTier: 0, drop: 'dirt', bonusDrops: [{ itemId: CROPS.carrot.wildDrop.itemId, chance: CROPS.carrot.wildDrop.chance, count: CROPS.carrot.wildDrop.count }], tillable: true, tillTo: 5 },
  stone: { id: 2, key: 'stone', solid: true, minable: true, kind: 'pickaxe', material: 'stone', hardness: 1.6, minTier: 1, drop: 'stone', bonusDrops: [{ itemId: CROPS.pumpkin.wildDrop.itemId, chance: CROPS.pumpkin.wildDrop.chance, count: CROPS.pumpkin.wildDrop.count, minDepth: CROPS.pumpkin.wildDrop.minDepth }] },
  copper_ore: { id: 3, key: 'copper_ore', solid: true, minable: true, kind: 'pickaxe', material: 'ore', hardness: 2.2, minTier: 1, drop: 'copper_ore' },
  wood_block: { id: 4, key: 'wood_block', solid: true, minable: true, kind: 'any', material: 'wood', hardness: 0.8, minTier: 0, drop: 'wood_block' },
  farmland: { id: 5, key: 'farmland', solid: true, minable: true, kind: 'any', material: 'dirt', hardness: 0.6, minTier: 0, drop: 'dirt' },
  trunk: { id: 6, key: 'trunk', solid: false, minable: true, kind: 'axe', material: 'wood', hardness: 1.0, minTier: 0, drop: 'wood' },
  leaves: { id: 7, key: 'leaves', solid: false, minable: false, material: null, hardness: 0, minTier: 0, drop: null },
  workbench: { id: 8, key: 'workbench', solid: false, minable: true, kind: 'axe', material: 'wood', hardness: 0.8, minTier: 0, drop: 'workbench' },
  furnace: { id: 9, key: 'furnace', solid: false, minable: true, kind: 'pickaxe', material: 'stone', hardness: 1.8, minTier: 1, drop: 'furnace' },
  torch: { id: 10, key: 'torch', solid: false, minable: true, kind: 'any', material: 'wood', hardness: 0.2, minTier: 0, drop: 'torch', safeRadiusTiles: 4 },
  coal_block: { id: 11, key: 'coal_block', solid: true, minable: true, kind: 'pickaxe', material: 'stone', hardness: 2.0, minTier: 1, drop: 'coal_block' },
  quartz_block: { id: 12, key: 'quartz_block', solid: true, minable: true, kind: 'pickaxe', material: 'stone', hardness: 2.2, minTier: 1, drop: 'quartz_block' },
  gold_block: { id: 13, key: 'gold_block', solid: true, minable: true, kind: 'pickaxe', material: 'ore', hardness: 3.0, minTier: 2, drop: 'gold_block' },
  iron_fence: { id: 14, key: 'iron_fence', solid: false, minable: true, kind: 'pickaxe', material: 'stone', hardness: 1.4, minTier: 1, drop: 'iron_fence' },
  coal_ore: { id: 15, key: 'coal_ore', solid: true, minable: true, kind: 'pickaxe', material: 'ore', hardness: 1.8, minTier: 1, drop: 'coal' },
  tin_ore: { id: 16, key: 'tin_ore', solid: true, minable: true, kind: 'pickaxe', material: 'ore', hardness: 2.2, minTier: 1, drop: 'tin_ore' },
  iron_ore: { id: 17, key: 'iron_ore', solid: true, minable: true, kind: 'pickaxe', material: 'ore', hardness: 3.2, minTier: 2, drop: 'iron_ore' },
  sulfur_ore: { id: 18, key: 'sulfur_ore', solid: true, minable: true, kind: 'pickaxe', material: 'ore', hardness: 2.8, minTier: 2, drop: 'sulfur' },
  quartz_ore: { id: 19, key: 'quartz_ore', solid: true, minable: true, kind: 'pickaxe', material: 'ore', hardness: 3.0, minTier: 2, drop: 'quartz' },
  silver_ore: { id: 20, key: 'silver_ore', solid: true, minable: true, kind: 'pickaxe', material: 'ore', hardness: 4.0, minTier: 3, drop: 'silver_ore' },
  gold_ore: { id: 21, key: 'gold_ore', solid: true, minable: true, kind: 'pickaxe', material: 'ore', hardness: 4.2, minTier: 3, drop: 'gold_ore' },
  lapis_ore: { id: 22, key: 'lapis_ore', solid: true, minable: true, kind: 'pickaxe', material: 'ore', hardness: 3.6, minTier: 3, drop: 'lapis' },
  ruby_ore: { id: 23, key: 'ruby_ore', solid: true, minable: true, kind: 'pickaxe', material: 'ore', hardness: 5.2, minTier: 4, drop: 'ruby' },
  diamond_ore: { id: 24, key: 'diamond_ore', solid: true, minable: true, kind: 'pickaxe', material: 'ore', hardness: 6.0, minTier: 4, drop: 'diamond' },
  titanium_ore: { id: 25, key: 'titanium_ore', solid: true, minable: true, kind: 'pickaxe', material: 'ore', hardness: 7.5, minTier: 5, drop: 'titanium_ore' },
  red_lantern: { id: 26, key: 'red_lantern', solid: false, minable: true, kind: 'any', material: 'ore', hardness: 0.4, minTier: 0, drop: 'red_lantern', safeRadiusTiles: 7 },
};

export const TILE_BY_ID = Object.fromEntries(
  Object.values(TILES).map((tile) => [tile.id, tile])
);

export const SOLID_TILE_IDS = Object.values(TILES)
  .filter((tile) => tile.solid)
  .map((tile) => tile.id);
