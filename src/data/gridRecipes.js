export const GRID_RECIPES = [
  {
    id: 'wood_block',
    output: { itemId: 'wood_block', count: 2 },
    pattern: ['W'],
    legend: { W: 'wood' },
  },
  {
    id: 'stick',
    output: { itemId: 'stick', count: 4 },
    pattern: [
      'P',
      'P',
    ],
    legend: { P: 'wood_block' },
  },
  {
    id: 'workbench',
    output: { itemId: 'workbench', count: 1 },
    pattern: [
      'PP',
      'PP',
    ],
    legend: { P: 'wood_block' },
  },
  {
    id: 'pickaxe_wood',
    output: { itemId: 'pickaxe_wood', count: 1 },
    pattern: [
      'PPP',
      '.S.',
      '.S.',
    ],
    legend: { P: 'wood_block', S: 'stick' },
  },
  {
    id: 'pickaxe_copper',
    output: { itemId: 'pickaxe_copper', count: 1 },
    pattern: [
      'CCC',
      '.S.',
      '.S.',
    ],
    legend: { C: 'copper_ore', S: 'stick' },
  },
  {
    id: 'axe',
    output: { itemId: 'axe', count: 1 },
    pattern: [
      'PP',
      'PS',
      '.S',
    ],
    legend: { P: 'wood_block', S: 'stick' },
  },
  {
    id: 'hoe',
    output: { itemId: 'hoe', count: 1 },
    pattern: [
      'BB',
      '.S',
      '.S',
    ],
    legend: { B: 'stone', S: 'stick' },
  },
  {
    id: 'sword_wood',
    output: { itemId: 'sword_wood', count: 1 },
    pattern: [
      'P',
      'P',
      'S',
    ],
    legend: { P: 'wood_block', S: 'stick' },
  },
  {
    id: 'sword_copper',
    output: { itemId: 'sword_copper', count: 1 },
    pattern: [
      'C',
      'C',
      'S',
    ],
    legend: { C: 'copper_ore', S: 'stick' },
  },
  {
    id: 'furnace',
    output: { itemId: 'furnace', count: 1 },
    pattern: [
      'BBB',
      'B.B',
      'BBB',
    ],
    legend: { B: 'stone' },
  },
  {
    id: 'torch',
    output: { itemId: 'torch', count: 4 },
    pattern: [
      'C',
      'S',
    ],
    legend: { C: 'coal', S: 'stick' },
  },
  {
    id: 'coal_block',
    output: { itemId: 'coal_block', count: 1 },
    pattern: [
      'CC',
      'CC',
    ],
    legend: { C: 'coal' },
  },
];
