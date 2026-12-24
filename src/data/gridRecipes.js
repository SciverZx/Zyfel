export const GRID_RECIPES = [
  {
    id: 'wood_block',
    output: { itemId: 'wood_block', count: 2 },
    pattern: ['W'],
    legend: { W: 'wood' },
  },
  {
    id: 'stick',
    output: { itemId: 'stick', count: 2 },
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
    legend: { C: 'copper_ingot', S: 'stick' },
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
    legend: { C: 'copper_ingot', S: 'stick' },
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
  {
    id: 'bronze_ingot',
    output: { itemId: 'bronze_ingot', count: 2 },
    pattern: ['CT'],
    legend: { C: 'copper_ingot', T: 'tin_ore' },
  },
  {
    id: 'canned_food',
    output: { itemId: 'canned_food', count: 2 },
    pattern: ['TF'],
    legend: { T: 'tin_ore', F: 'carrot' },
  },
  {
    id: 'iron_fence',
    output: { itemId: 'iron_fence', count: 4 },
    pattern: [
      'II',
      'SS',
    ],
    legend: { I: 'iron_ingot', S: 'stick' },
  },
  {
    id: 'iron_bucket',
    output: { itemId: 'iron_bucket', count: 1 },
    pattern: [
      'I.I',
      '.I.',
      '...',
    ],
    legend: { I: 'iron_ingot' },
  },
  {
    id: 'pickaxe_bronze',
    output: { itemId: 'pickaxe_bronze', count: 1 },
    pattern: [
      'BBB',
      '.S.',
      '.S.',
    ],
    legend: { B: 'bronze_ingot', S: 'stick' },
  },
  {
    id: 'sword_bronze',
    output: { itemId: 'sword_bronze', count: 1 },
    pattern: [
      'B',
      'B',
      'S',
    ],
    legend: { B: 'bronze_ingot', S: 'stick' },
  },
  {
    id: 'pickaxe_iron',
    output: { itemId: 'pickaxe_iron', count: 1 },
    pattern: [
      'III',
      '.S.',
      '.S.',
    ],
    legend: { I: 'iron_ingot', S: 'stick' },
  },
  {
    id: 'sword_iron',
    output: { itemId: 'sword_iron', count: 1 },
    pattern: [
      'I',
      'I',
      'S',
    ],
    legend: { I: 'iron_ingot', S: 'stick' },
  },
  {
    id: 'helmet_bronze',
    output: { itemId: 'helmet_bronze', count: 1 },
    pattern: [
      'BBB',
      'B.B',
      '...',
    ],
    legend: { B: 'bronze_ingot' },
  },
  {
    id: 'chestplate_bronze',
    output: { itemId: 'chestplate_bronze', count: 1 },
    pattern: [
      'B.B',
      'BBB',
      'BBB',
    ],
    legend: { B: 'bronze_ingot' },
  },
  {
    id: 'leggings_bronze',
    output: { itemId: 'leggings_bronze', count: 1 },
    pattern: [
      'BBB',
      'B.B',
      'B.B',
    ],
    legend: { B: 'bronze_ingot' },
  },
  {
    id: 'helmet_iron',
    output: { itemId: 'helmet_iron', count: 1 },
    pattern: [
      'III',
      'I.I',
      '...',
    ],
    legend: { I: 'iron_ingot' },
  },
  {
    id: 'chestplate_iron',
    output: { itemId: 'chestplate_iron', count: 1 },
    pattern: [
      'I.I',
      'III',
      'III',
    ],
    legend: { I: 'iron_ingot' },
  },
  {
    id: 'leggings_iron',
    output: { itemId: 'leggings_iron', count: 1 },
    pattern: [
      'III',
      'I.I',
      'I.I',
    ],
    legend: { I: 'iron_ingot' },
  },
  {
    id: 'boots_bronze',
    output: { itemId: 'boots_bronze', count: 1 },
    pattern: [
      'B.B',
      'B.B',
      '...',
    ],
    legend: { B: 'bronze_ingot' },
  },
  {
    id: 'boots_iron',
    output: { itemId: 'boots_iron', count: 1 },
    pattern: [
      'I.I',
      'I.I',
      '...',
    ],
    legend: { I: 'iron_ingot' },
  },
  {
    id: 'mining_bomb',
    output: { itemId: 'mining_bomb', count: 2 },
    pattern: [
      '.F.',
      'SFS',
      '.C.',
    ],
    legend: { S: 'sulfur', C: 'coal', F: 'iron_ingot' },
  },
  {
    id: 'fertilizer',
    output: { itemId: 'fertilizer', count: 2 },
    pattern: ['SG'],
    legend: { S: 'sulfur', G: 'gel' },
  },
  {
    id: 'quartz_block',
    output: { itemId: 'quartz_block', count: 2 },
    pattern: [
      'QQ',
      'QQ',
    ],
    legend: { Q: 'quartz' },
  },
  {
    id: 'silver_bandage',
    output: { itemId: 'silver_bandage', count: 2 },
    pattern: ['PA'],
    legend: { P: 'silver_ore', A: 'bat_wing' },
  },
  {
    id: 'golden_carrot',
    output: { itemId: 'golden_carrot', count: 1 },
    pattern: [
      'GGG',
      'GCG',
      'GGG',
    ],
    legend: { G: 'gold_ore', C: 'carrot' },
  },
  {
    id: 'gold_block',
    output: { itemId: 'gold_block', count: 1 },
    pattern: [
      'GGG',
      'GGG',
      'GGG',
    ],
    legend: { G: 'gold_ore' },
  },
  {
    id: 'merchant_ring',
    output: { itemId: 'merchant_ring', count: 1 },
    pattern: [
      '.G.',
      'G.G',
      '.G.',
    ],
    legend: { G: 'gold_ore' },
  },
  {
    id: 'regen_charm',
    output: { itemId: 'regen_charm', count: 1 },
    pattern: [
      '.L.',
      'LQL',
      '.L.',
    ],
    legend: { L: 'lapis', Q: 'quartz' },
  },
  {
    id: 'pickaxe_silver',
    output: { itemId: 'pickaxe_silver', count: 1 },
    pattern: [
      'PPP',
      '.S.',
      '.S.',
    ],
    legend: { P: 'silver_ore', S: 'stick' },
  },
  {
    id: 'sword_silver',
    output: { itemId: 'sword_silver', count: 1 },
    pattern: [
      'P',
      'P',
      'S',
    ],
    legend: { P: 'silver_ore', S: 'stick' },
  },
  {
    id: 'pickaxe_diamond',
    output: { itemId: 'pickaxe_diamond', count: 1 },
    pattern: [
      'DDD',
      '.S.',
      '.S.',
    ],
    legend: { D: 'diamond', S: 'stick' },
  },
  {
    id: 'damage_pendant',
    output: { itemId: 'damage_pendant', count: 1 },
    pattern: [
      '.G.',
      'RGR',
      '.R.',
    ],
    legend: { R: 'ruby', G: 'gold_ore' },
  },
  {
    id: 'red_lantern',
    output: { itemId: 'red_lantern', count: 1 },
    pattern: [
      '.I.',
      'IRI',
      '.C.',
    ],
    legend: { I: 'iron_ingot', R: 'ruby', C: 'coal' },
  },
  {
    id: 'drill_diamond',
    output: { itemId: 'drill_diamond', count: 1 },
    pattern: [
      '.D.',
      'DQD',
      'ICI',
    ],
    legend: { D: 'diamond', Q: 'quartz', I: 'iron_ingot', C: 'coal' },
  },
  {
    id: 'grappling_hook',
    output: { itemId: 'grappling_hook', count: 1 },
    pattern: [
      'TT.',
      '.IT',
      'I..',
    ],
    legend: { T: 'titanium_ore', I: 'iron_ingot' },
  },
  {
    id: 'helmet_gold',
    output: { itemId: 'helmet_gold', count: 1 },
    pattern: [
      'GGG',
      'G.G',
      '...',
    ],
    legend: { G: 'gold_ore' },
  },
  {
    id: 'chestplate_gold',
    output: { itemId: 'chestplate_gold', count: 1 },
    pattern: [
      'G.G',
      'GGG',
      'GGG',
    ],
    legend: { G: 'gold_ore' },
  },
  {
    id: 'leggings_gold',
    output: { itemId: 'leggings_gold', count: 1 },
    pattern: [
      'GGG',
      'G.G',
      'G.G',
    ],
    legend: { G: 'gold_ore' },
  },
  {
    id: 'boots_gold',
    output: { itemId: 'boots_gold', count: 1 },
    pattern: [
      'G.G',
      'G.G',
      '...',
    ],
    legend: { G: 'gold_ore' },
  },
  {
    id: 'helmet_titanium',
    output: { itemId: 'helmet_titanium', count: 1 },
    pattern: [
      'TTT',
      'T.T',
      '...',
    ],
    legend: { T: 'titanium_ore' },
  },
  {
    id: 'chestplate_titanium',
    output: { itemId: 'chestplate_titanium', count: 1 },
    pattern: [
      'T.T',
      'TTT',
      'TTT',
    ],
    legend: { T: 'titanium_ore' },
  },
  {
    id: 'leggings_titanium',
    output: { itemId: 'leggings_titanium', count: 1 },
    pattern: [
      'TTT',
      'T.T',
      'T.T',
    ],
    legend: { T: 'titanium_ore' },
  },
  {
    id: 'boots_titanium',
    output: { itemId: 'boots_titanium', count: 1 },
    pattern: [
      'T.T',
      'T.T',
      '...',
    ],
    legend: { T: 'titanium_ore' },
  },
];
