import assert from 'node:assert/strict';
import { GAME_WIDTH, GAME_HEIGHT } from '../src/config.js';
import { getCombinedGridLayout, hitTestInventoryAndCrafting } from '../src/logic/craftingGridUi.js';
import { getShopLayout } from '../src/logic/shop.js';

const MIN_MARGIN = 8;
const HOTBAR_TOP_Y = 314;

function assertInsideViewport(rect, name) {
  assert.ok(rect.x >= MIN_MARGIN, `${name} x=${rect.x} terlalu dekat/keluar kiri (< ${MIN_MARGIN})`);
  assert.ok(rect.y >= MIN_MARGIN, `${name} y=${rect.y} terlalu dekat/keluar atas (< ${MIN_MARGIN})`);
  assert.ok(
    rect.x + rect.w <= GAME_WIDTH - MIN_MARGIN,
    `${name} kanan=${rect.x + rect.w} keluar kanan (> ${GAME_WIDTH - MIN_MARGIN})`
  );
  assert.ok(
    rect.y + rect.h <= GAME_HEIGHT - MIN_MARGIN,
    `${name} bawah=${rect.y + rect.h} keluar bawah (> ${GAME_HEIGHT - MIN_MARGIN})`
  );
}

function assertInsideRect(inner, outer, name) {
  assert.ok(inner.x >= outer.x, `${name} x=${inner.x} < parent x=${outer.x}`);
  assert.ok(inner.y >= outer.y, `${name} y=${inner.y} < parent y=${outer.y}`);
  assert.ok(
    inner.x + inner.w <= outer.x + outer.w,
    `${name} kanan=${inner.x + inner.w} > parent kanan=${outer.x + outer.w}`
  );
  assert.ok(
    inner.y + inner.h <= outer.y + outer.h,
    `${name} bawah=${inner.y + inner.h} > parent bawah=${outer.y + outer.h}`
  );
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function center(r) {
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

for (const gridSize of [2, 3]) {
  const layout = getCombinedGridLayout(GAME_WIDTH, GAME_HEIGHT, gridSize);
  const { equipment, inventory, crafting } = layout;
  const label = `grid=${gridSize}`;

  // Semua panel harus di dalam 640x360 dengan margin aman
  assertInsideViewport(equipment.panel, `equipment(${label})`);
  assertInsideViewport(inventory.panel, `inventory(${label})`);
  assertInsideViewport(crafting.panel, `crafting(${label})`);

  // Tidak boleh menimpa hotbar bawah
  for (const [name, panel] of [
    ['equipment', equipment.panel],
    ['inventory', inventory.panel],
    ['crafting', crafting.panel],
  ]) {
    assert.ok(
      panel.y + panel.h <= HOTBAR_TOP_Y,
      `${name}(${label}) bawah=${panel.y + panel.h} menimpa hotbar (y=${HOTBAR_TOP_Y})`
    );
  }

  // Tidak boleh saling tumpang tindih
  assert.equal(rectsOverlap(equipment.panel, inventory.panel), false, `equipment & inventory overlap (${label})`);
  assert.equal(rectsOverlap(inventory.panel, crafting.panel), false, `inventory & crafting overlap (${label})`);
  assert.equal(rectsOverlap(equipment.panel, crafting.panel), false, `equipment & crafting overlap (${label})`);

  // Semua slot berada di dalam panel induknya & hit-test tepat
  for (const s of equipment.slots) {
    assertInsideRect(s, equipment.panel, `equip:${s.key}(${label})`);
    const c = center(s);
    const hit = hitTestInventoryAndCrafting(layout, c.x, c.y);
    assert.equal(hit.area, 'equipment', `hitTest equip:${s.key} area mismatch (${label})`);
    assert.equal(hit.equipSlot, s.key, `hitTest equip:${s.key} slot mismatch (${label})`);
  }

  for (let i = 0; i < inventory.slots.length; i += 1) {
    const s = inventory.slots[i];
    assertInsideRect(s, inventory.panel, `inv:${i}(${label})`);
    const c = center(s);
    const hit = hitTestInventoryAndCrafting(layout, c.x, c.y);
    assert.equal(hit.area, 'inventory', `hitTest inv:${i} area mismatch (${label})`);
    assert.equal(hit.slot, i, `hitTest inv:${i} index mismatch (${label})`);
  }

  for (const cell of crafting.grid.cells) {
    assertInsideRect(cell, crafting.panel, `craftCell:${cell.index}(${label})`);
    const c = center(cell);
    const hit = hitTestInventoryAndCrafting(layout, c.x, c.y);
    assert.equal(hit.area, 'crafting_grid', `hitTest craftCell:${cell.index} area mismatch (${label})`);
    assert.equal(hit.cellIndex, cell.index, `hitTest craftCell:${cell.index} index mismatch (${label})`);
  }

  assertInsideRect(crafting.grid.output, crafting.panel, `craftOutput(${label})`);
  const outCenter = center(crafting.grid.output);
  const outHit = hitTestInventoryAndCrafting(layout, outCenter.x, outCenter.y);
  assert.equal(outHit.area, 'crafting_output', `hitTest craftOutput mismatch (${label})`);

  console.log(
    `OK ${label}: eq=${equipment.panel.x}..${equipment.panel.x + equipment.panel.w}, ` +
    `inv=${inventory.panel.x}..${inventory.panel.x + inventory.panel.w}, ` +
    `craft=${crafting.panel.x}..${crafting.panel.x + crafting.panel.w}, ` +
    `y=${inventory.panel.y}..${inventory.panel.y + inventory.panel.h}`
  );
}

// Shop panel check
const shop = getShopLayout(GAME_WIDTH, GAME_HEIGHT);
assertInsideViewport(shop.panel, 'shop');
assert.ok(
  shop.panel.y + shop.panel.h <= HOTBAR_TOP_Y,
  `shop bawah=${shop.panel.y + shop.panel.h} menimpa hotbar (y=${HOTBAR_TOP_Y})`
);
console.log(
  `OK shop: x=${shop.panel.x}..${shop.panel.x + shop.panel.w}, y=${shop.panel.y}..${shop.panel.y + shop.panel.h}`
);

console.log('uiLayout.spec.js: ALL CHECKS PASSED');
