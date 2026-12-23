import {
  GRASS_SEED_CHANCE,
  PUMPKIN_SEED_CAVE_CHANCE,
  SEED_CAVE_MIN_DEPTH,
} from '../config.js';

export const CROPS = {
  carrot: {
    id: 'carrot',
    seedItem: 'carrot_seed',
    harvestItem: 'carrot',
    growTimeSec: 90,
    stageCount: 4,
    frameBase: 0,
    harvestMin: 1,
    harvestMax: 2,
    seedReturnChance: 0.5,
    seedReturnCount: 1,
    wildDrop: {
      itemId: 'carrot_seed',
      tile: 'grass',
      location: 'surface',
      chance: GRASS_SEED_CHANCE,
      count: 1,
    },
  },
  pumpkin: {
    id: 'pumpkin',
    seedItem: 'pumpkin_seed',
    harvestItem: 'pumpkin',
    growTimeSec: 180,
    stageCount: 4,
    frameBase: 4,
    harvestMin: 1,
    harvestMax: 1,
    seedReturnChance: 0.6,
    seedReturnCount: 1,
    wildDrop: {
      itemId: 'pumpkin_seed',
      tile: 'stone',
      location: 'cave',
      chance: PUMPKIN_SEED_CAVE_CHANCE,
      count: 1,
      minDepth: SEED_CAVE_MIN_DEPTH,
    },
  },
};
