import assert from 'node:assert/strict';
import { getItemTooltipEntries } from '../src/logic/itemTooltip.js';

function texts(entries) {
  return entries.map((e) => e.text).join('\n');
}

// Pickaxe
const pickWood = texts(getItemTooltipEntries('pickaxe_wood'));
assert.ok(pickWood.includes('Pickaxe Kayu'));
assert.ok(pickWood.includes('Mining Power +1 (Tier 1)'));
assert.ok(pickWood.includes('Strength +3'));
assert.ok(pickWood.includes('Alat tambang awal'));

const pickCopper = texts(getItemTooltipEntries('pickaxe_copper'));
assert.ok(pickCopper.includes('Mining Power +2 (Tier 2)'));

const drill = texts(getItemTooltipEntries('drill_diamond'));
assert.ok(drill.includes('Mining Power +7 (Tier 5)'));
assert.ok(drill.includes('Energi Batu Bara'));

// Axe & Hoe
const axe = texts(getItemTooltipEntries('axe'));
assert.ok(axe.includes('Chopping Power +2'));
assert.ok(axe.includes('Strength +4'));
assert.ok(axe.includes('Menebang pohon'));

const hoe = texts(getItemTooltipEntries('hoe'));
assert.ok(hoe.includes('Farming Power +0.5'));
assert.ok(hoe.includes('Mengolah tanah'));

// Swords
const sword = texts(getItemTooltipEntries('sword_copper'));
assert.ok(sword.includes('Pedang Tembaga'));
assert.ok(sword.includes('Strength +12'));

const silverSword = texts(getItemTooltipEntries('sword_silver'));
assert.ok(silverSword.includes('Strength +16'));
assert.ok(silverSword.includes('vs Kelelawar x1.5'));

// Armor
const chestIron = texts(getItemTooltipEntries('chestplate_iron'));
assert.ok(chestIron.includes('Defense +2'));

const chestTit = texts(getItemTooltipEntries('chestplate_titanium'));
assert.ok(chestTit.includes('Defense +4'));
assert.ok(chestTit.includes('Max HP +5'));

const helmGold = texts(getItemTooltipEntries('helmet_gold'));
assert.ok(helmGold.includes('Defense +1'));
assert.ok(helmGold.includes('Koin +4%'));

// Accessories
const pendant = texts(getItemTooltipEntries('damage_pendant'));
assert.ok(pendant.includes('Strength +25%'));

const ring = texts(getItemTooltipEntries('merchant_ring'));
assert.ok(ring.includes('Harga Jual +15%'));

const regen = texts(getItemTooltipEntries('regen_charm'));
assert.ok(regen.includes('Regen +3 HP/dtk'));

console.log('itemTooltip.spec.js: ALL CHECKS PASSED');
