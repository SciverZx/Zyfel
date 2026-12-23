import assert from 'node:assert/strict';
import { ITEMS } from '../src/data/items.js';
import { GRID_RECIPES } from '../src/data/gridRecipes.js';
import { validateGridRecipes } from '../src/logic/craftingGrid.js';
import { MARKET_PRICES, validateMarketPrices } from '../src/logic/market.js';
import { createInventory, addItem, countItem } from '../src/logic/inventory.js';
import { calculateDamage } from '../src/logic/combat.js';
import {
  EQUIPMENT_SLOTS,
  createEquipment,
  getEquipSlotForItem,
  getTotalDefense,
  getEquippedItemIds,
  getArmorSetForSlot,
  equipFromInventory,
  unequipToInventory,
  clickEquipmentSlot,
  serializeEquipment,
  deserializeEquipment,
} from '../src/logic/equipment.js';
import {
  getPanelLayout,
  getEquipmentLayout,
  hitTestEquipment,
  shiftClickSlot,
} from '../src/logic/inventoryUi.js';
import { getCombinedGridLayout, hitTestInventoryAndCrafting } from '../src/logic/craftingGridUi.js';
import { applyDeathPenalty } from '../src/logic/death.js';

export function runArmorEquipmentTests() {
  // 1. Data & recipes valid
  assert.deepEqual(validateGridRecipes(GRID_RECIPES, ITEMS), []);
  assert.deepEqual(validateMarketPrices(ITEMS), []);

  const armorIds = [
    'helmet_bronze',
    'chestplate_bronze',
    'leggings_bronze',
    'boots_bronze',
    'helmet_iron',
    'chestplate_iron',
    'leggings_iron',
    'boots_iron',
    'helmet_gold',
    'chestplate_gold',
    'leggings_gold',
    'boots_gold',
    'helmet_titanium',
    'chestplate_titanium',
    'leggings_titanium',
    'boots_titanium',
  ];
  for (const id of armorIds) {
    assert.ok(ITEMS[id], `missing item ${id}`);
    assert.ok(GRID_RECIPES.some((r) => r.output.itemId === id), `missing recipe for ${id}`);
    assert.ok(MARKET_PRICES[id]?.sell > 0, `missing sell price for ${id}`);
    assert.equal(MARKET_PRICES[id].buy, null, `${id} should not have buy price`);
  }

  // 2. Equip / Shift+click / swap / unequip
  const inv = createInventory(16);
  const eq = createEquipment();
  assert.deepEqual(EQUIPMENT_SLOTS, ['head', 'body', 'legs', 'feet', 'accessory']);
  assert.equal(getTotalDefense(eq, ITEMS), 0);

  addItem(inv, 'helmet_bronze', 1);
  addItem(inv, 'chestplate_bronze', 1);
  addItem(inv, 'leggings_bronze', 1);
  addItem(inv, 'boots_bronze', 1);
  addItem(inv, 'regen_charm', 1);
  addItem(inv, 'chestplate_iron', 1);

  assert.equal(getEquipSlotForItem('helmet_bronze', ITEMS), 'head');
  assert.equal(getEquipSlotForItem('boots_bronze', ITEMS), 'feet');
  assert.equal(getEquipSlotForItem('regen_charm', ITEMS), 'accessory');
  assert.equal(getEquipSlotForItem('dirt', ITEMS), null);

  // Shift+click equips bronze full set (incl. boots) + regen_charm
  assert.equal(shiftClickSlot(inv, eq, 0).ok, true);
  assert.equal(shiftClickSlot(inv, eq, 1).ok, true);
  assert.equal(shiftClickSlot(inv, eq, 2).ok, true);
  assert.equal(shiftClickSlot(inv, eq, 3).ok, true);
  assert.equal(shiftClickSlot(inv, eq, 4).ok, true);
  assert.equal(getTotalDefense(eq, ITEMS), 4); // 1 + 1 + 1 + 1
  assert.equal(getArmorSetForSlot(eq, 'head', ITEMS), 'bronze');
  assert.equal(getArmorSetForSlot(eq, 'feet', ITEMS), 'bronze');
  assert.deepEqual(getEquippedItemIds(eq), [
    'helmet_bronze',
    'chestplate_bronze',
    'leggings_bronze',
    'boots_bronze',
    'regen_charm',
  ]);

  // Swap iron chestplate via Shift+click -> bronze chestplate goes back to inv
  assert.equal(shiftClickSlot(inv, eq, 5).ok, true);
  assert.equal(eq.body.itemId, 'chestplate_iron');
  assert.equal(countItem(inv, 'chestplate_bronze'), 1);
  assert.equal(getTotalDefense(eq, ITEMS), 5); // 1 (head) + 2 (iron body) + 1 (legs) + 1 (boots)

  // Combat damage reduction vs fall damage (ignoreDefense)
  assert.equal(calculateDamage(8, getTotalDefense(eq, ITEMS)), 3); // Slime 8 - 5 = 3
  assert.equal(calculateDamage(6, getTotalDefense(eq, ITEMS)), 1); // Bat 6 - 5 = 1
  assert.equal(calculateDamage(12, 0), 12); // Fall damage ignores defense

  // Click slot validation (cannot put helmet in legs slot)
  const heldWrong = clickEquipmentSlot(eq, { itemId: 'helmet_iron', count: 1 }, 'legs', ITEMS);
  assert.equal(heldWrong.itemId, 'helmet_iron');
  assert.equal(eq.legs.itemId, 'leggings_bronze');

  // Unequip back to inventory
  const uneq = unequipToInventory(inv, eq, 'head', ITEMS);
  assert.equal(uneq.ok, true);
  assert.equal(eq.head, null);
  assert.equal(countItem(inv, 'helmet_bronze'), 1);

  // 3. Death penalty does not remove armor
  addItem(inv, 'coin', 100);
  const penalty = applyDeathPenalty(inv, 'coin', 0.2);
  assert.equal(penalty.lost, 20);
  assert.equal(eq.body.itemId, 'chestplate_iron');
  assert.equal(eq.legs.itemId, 'leggings_bronze');
  assert.equal(eq.feet.itemId, 'boots_bronze');
  assert.equal(eq.accessory.itemId, 'regen_charm');

  // 4. Save/load serialization round-trip
  const saved = serializeEquipment(eq);
  const restored = deserializeEquipment(saved, ITEMS);
  assert.deepEqual(restored, eq);

  // Reject invalid item slot on deserialize
  const bad = deserializeEquipment({ head: { itemId: 'leggings_iron', count: 1 } }, ITEMS);
  assert.equal(bad.head, null);

  // 5. Layout & hit test
  const invLayout = getPanelLayout(640, 360);
  const eqLayout = getEquipmentLayout(invLayout);
  assert.equal(eqLayout.slots.length, 5);
  const headRect = eqLayout.slots[0];
  assert.equal(hitTestEquipment(eqLayout, headRect.x + 2, headRect.y + 2).slot, 'head');
  const feetRect = eqLayout.slots[3];
  assert.equal(hitTestEquipment(eqLayout, feetRect.x + 2, feetRect.y + 2).slot, 'feet');

  const combined = getCombinedGridLayout(640, 360, 2);
  assert.ok(combined.equipment);
  const cHead = combined.equipment.slots[0];
  const hit = hitTestInventoryAndCrafting(combined, cHead.x + 2, cHead.y + 2);
  assert.equal(hit.area, 'equipment');
  assert.equal(hit.equipSlot, 'head');
}

const proc = globalThis.process;
if (proc && proc.argv?.[1]?.endsWith('armorEquipment.spec.js')) {
  runArmorEquipmentTests();
  console.log('armorEquipment.spec.js: OK');
}
