import { ITEMS } from '../data/items.js';
import { getBurnRatio, getCookRatio } from '../logic/furnace.js';
import { INVENTORY_SLOT_SIZE } from '../config.js';

const SLOT_SIZE = Math.min(INVENTORY_SLOT_SIZE, 36);

function makeSlotView(scene, x, y, depth) {
  const icon = scene.add.sprite(
    x + SLOT_SIZE / 2,
    y + SLOT_SIZE / 2,
    'items',
    0
  ).setScrollFactor(0).setDepth(depth + 1).setVisible(false);

  const count = scene.add.text(
    x + SLOT_SIZE - 3,
    y + SLOT_SIZE - 2,
    '',
    {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2,
    }
  ).setOrigin(1, 1).setScrollFactor(0).setDepth(depth + 2).setVisible(false);

  return { x, y, icon, count };
}

export default class FurnacePanel {
  constructor(scene, { panel, baseDepth = 110 } = {}) {
    this.scene = scene;
    this.panel = panel;
    this.baseDepth = baseDepth;
    this.visible = false;

    const cx = Math.round(panel.x + panel.w / 2);
    const topY = panel.y + 42;

    this.inputSlot = makeSlotView(scene, cx - 48, topY, baseDepth);
    this.fuelSlot = makeSlotView(scene, cx - 48, topY + 60, baseDepth);
    this.outputSlot = makeSlotView(scene, cx + 12, topY + 30, baseDepth);

    this.graphics = scene.add.graphics().setScrollFactor(0).setDepth(baseDepth).setVisible(false);

    const labelStyle = {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#d8b070',
      stroke: '#1a1410',
      strokeThickness: 2,
    };

    this.inputLabel = scene.add.text(this.inputSlot.x + SLOT_SIZE / 2, this.inputSlot.y - 4, 'Bahan', labelStyle)
      .setOrigin(0.5, 1).setScrollFactor(0).setDepth(baseDepth + 1).setVisible(false);
    this.fuelLabel = scene.add.text(this.fuelSlot.x + SLOT_SIZE / 2, this.fuelSlot.y + SLOT_SIZE + 11, 'Bakar', labelStyle)
      .setOrigin(0.5, 1).setScrollFactor(0).setDepth(baseDepth + 1).setVisible(false);
    this.outputLabel = scene.add.text(this.outputSlot.x + SLOT_SIZE / 2, this.outputSlot.y - 4, 'Hasil', labelStyle)
      .setOrigin(0.5, 1).setScrollFactor(0).setDepth(baseDepth + 1).setVisible(false);

    this.flameRect = { x: this.inputSlot.x + 12, y: this.inputSlot.y + SLOT_SIZE + 4, w: 16, h: 14 };
    this.arrowRect = { x: this.inputSlot.x + SLOT_SIZE + 8, y: this.outputSlot.y + 13, w: 20, h: 14 };
  }

  setVisible(visible) {
    this.visible = Boolean(visible);
    this.graphics.setVisible(this.visible);
    this.inputLabel.setVisible(this.visible);
    this.fuelLabel.setVisible(this.visible);
    this.outputLabel.setVisible(this.visible);
    if (!this.visible) {
      for (const s of [this.inputSlot, this.fuelSlot, this.outputSlot]) {
        s.icon.setVisible(false);
        s.count.setVisible(false);
      }
    }
  }

  hitTest(px, py) {
    if (!this.visible) return null;
    const hit = (slot) => px >= slot.x && px < slot.x + SLOT_SIZE && py >= slot.y && py < slot.y + SLOT_SIZE;
    if (hit(this.inputSlot)) return 'furnace_input';
    if (hit(this.fuelSlot)) return 'furnace_fuel';
    if (hit(this.outputSlot)) return 'furnace_output';
    return null;
  }

  getSignature(state) {
    if (!state) return 'none';
    const fmt = (s) => (s ? `${s.itemId}:${s.count}` : '');
    const burnPct = Math.round(getBurnRatio(state) * 20);
    const cookPct = Math.round(getCookRatio(state) * 20);
    return `${fmt(state.input)}|${fmt(state.fuel)}|${fmt(state.output)}|${burnPct}|${cookPct}`;
  }

  renderSlot(g, slotView, item, hovered) {
    const { x, y, icon, count } = slotView;
    g.fillStyle(hovered ? 0x3f435a : 0x262837, 0.95);
    g.fillRect(x, y, SLOT_SIZE, SLOT_SIZE);
    g.lineStyle(hovered ? 2 : 1, hovered ? 0xf8d040 : 0x7c8098, 1);
    g.strokeRect(x + 0.5, y + 0.5, SLOT_SIZE - 1, SLOT_SIZE - 1);

    if (item && item.itemId && item.count > 0) {
      const def = ITEMS[item.itemId];
      if (def) {
        icon.setFrame(def.iconFrame).setVisible(true);
      } else {
        icon.setVisible(false);
      }
      if (item.count > 1) {
        count.setText(String(item.count)).setVisible(true);
      } else {
        count.setVisible(false);
      }
    } else {
      icon.setVisible(false);
      count.setVisible(false);
    }
  }

  render(state, hoverArea = null) {
    if (!this.visible) return;
    const g = this.graphics;
    g.clear();

    this.renderSlot(g, this.inputSlot, state?.input ?? null, hoverArea === 'furnace_input');
    this.renderSlot(g, this.fuelSlot, state?.fuel ?? null, hoverArea === 'furnace_fuel');
    this.renderSlot(g, this.outputSlot, state?.output ?? null, hoverArea === 'furnace_output');

    // Burn indicator bar (flame)
    const fr = this.flameRect;
    const burnRatio = getBurnRatio(state);
    g.fillStyle(0x1a1410, 1);
    g.fillRect(fr.x, fr.y, fr.w, fr.h);
    g.lineStyle(1, 0x6a6a80, 1);
    g.strokeRect(fr.x + 0.5, fr.y + 0.5, fr.w - 1, fr.h - 1);
    if (burnRatio > 0) {
      const fillH = Math.max(1, Math.round((fr.h - 2) * burnRatio));
      g.fillStyle(burnRatio > 0.4 ? 0xf8d040 : 0xf08838, 1);
      g.fillRect(fr.x + 1, fr.y + fr.h - 1 - fillH, fr.w - 2, fillH);
    }

    // Cook progress bar (arrow)
    const ar = this.arrowRect;
    const cookRatio = getCookRatio(state);
    g.fillStyle(0x1a1410, 1);
    g.fillRect(ar.x, ar.y + 3, ar.w, 8);
    g.lineStyle(1, 0x6a6a80, 1);
    g.strokeRect(ar.x + 0.5, ar.y + 3.5, ar.w - 1, 7);
    if (cookRatio > 0) {
      const fillW = Math.max(1, Math.round((ar.w - 2) * cookRatio));
      g.fillStyle(0x4a9a3a, 1);
      g.fillRect(ar.x + 1, ar.y + 4, fillW, 6);
    }
  }

  destroy() {
    this.graphics?.destroy();
    this.inputLabel?.destroy();
    this.fuelLabel?.destroy();
    this.outputLabel?.destroy();
    for (const s of [this.inputSlot, this.fuelSlot, this.outputSlot]) {
      s.icon?.destroy();
      s.count?.destroy();
    }
  }
}
