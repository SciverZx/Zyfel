import { GAME_WIDTH, GAME_HEIGHT, COIN_COMPACT_THRESHOLD, ZYFEL_CORE_ITEM_ID } from '../config.js';
import { ITEMS } from '../data/items.js';
import { formatCoins, getCoinCount } from '../logic/coins.js';
import { recoverMarket } from '../logic/market.js';
import {
  SHOP_VISIBLE_ROWS,
  getShopLayout,
  hitTestShop,
  clampShopScroll,
  getShopRows,
  buyItem,
  sellItem,
} from '../logic/shop.js';

const SHOP_FEEDBACK_TIME = 1.6;

export default class ShopPanel {
  constructor(uiScene, gameScene) {
    this.uiScene = uiScene;
    this.gameScene = gameScene;
    this.layout = getShopLayout(GAME_WIDTH, GAME_HEIGHT);
    this.hasItemsTexture = Boolean(uiScene.textures?.exists('items'));

    this.isOpen = false;
    this.tab = 'buy';
    this.scroll = 0;
    this.rowsData = [];
    this.feedback = '';
    this.feedbackColor = '#ffe066';
    this.feedbackTimer = 0;
    this.merchantName = 'Pedagang';

    const p = this.layout.panel;
    this.bg = uiScene.add.graphics().setDepth(120).setVisible(false);
    this.titleText = uiScene.add
      .text(this.layout.titlePos.x, this.layout.titlePos.y, 'Toko Pedagang', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#fff4c8',
        stroke: '#14100c',
        strokeThickness: 3,
      })
      .setDepth(122)
      .setVisible(false);

    this.coinText = uiScene.add
      .text(this.layout.coinPos.x, this.layout.coinPos.y, 'Koin: 0', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#f8d040',
        stroke: '#14100c',
        strokeThickness: 2,
      })
      .setOrigin(1, 0)
      .setDepth(122)
      .setVisible(false);

    this.closeText = uiScene.add
      .text(
        Math.round(this.layout.closeBtn.x + this.layout.closeBtn.w / 2),
        Math.round(this.layout.closeBtn.y + this.layout.closeBtn.h / 2),
        'X',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#ff9070',
          stroke: '#14100c',
          strokeThickness: 2,
        }
      )
      .setOrigin(0.5, 0.5)
      .setDepth(122)
      .setVisible(false);

    this.tabBuyText = uiScene.add
      .text(
        Math.round(this.layout.tabBuy.x + this.layout.tabBuy.w / 2),
        Math.round(this.layout.tabBuy.y + this.layout.tabBuy.h / 2),
        'Beli',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#fff4c8',
          stroke: '#14100c',
          strokeThickness: 2,
        }
      )
      .setOrigin(0.5, 0.5)
      .setDepth(122)
      .setVisible(false);

    this.tabSellText = uiScene.add
      .text(
        Math.round(this.layout.tabSell.x + this.layout.tabSell.w / 2),
        Math.round(this.layout.tabSell.y + this.layout.tabSell.h / 2),
        'Jual',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#b8b0a0',
          stroke: '#14100c',
          strokeThickness: 2,
        }
      )
      .setOrigin(0.5, 0.5)
      .setDepth(122)
      .setVisible(false);

    this.emptyText = uiScene.add
      .text(
        Math.round(p.x + p.w / 2),
        Math.round(this.layout.listRect.y + this.layout.listRect.h / 2),
        'Tidak ada item untuk dijual',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#b8b0a0',
          stroke: '#14100c',
          strokeThickness: 2,
        }
      )
      .setOrigin(0.5, 0.5)
      .setDepth(122)
      .setVisible(false);

    this.feedbackText = uiScene.add
      .text(this.layout.feedbackPos.x, this.layout.feedbackPos.y, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#ffe066',
        stroke: '#14100c',
        strokeThickness: 2,
      })
      .setDepth(122)
      .setVisible(false);

    this.hintText = uiScene.add
      .text(this.layout.hintPos.x, this.layout.hintPos.y, 'F / Esc: Tutup', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#b8b0a0',
        stroke: '#14100c',
        strokeThickness: 2,
      })
      .setOrigin(1, 0)
      .setDepth(122)
      .setVisible(false);

    this.rowViews = this.layout.rows.map((row) => {
      const iconKey = this.hasItemsTexture ? 'items' : 'tile';
      const icon = uiScene.add
        .image(row.iconCenter.x, row.iconCenter.y, iconKey, 0)
        .setScale(0.75)
        .setDepth(122)
        .setVisible(false);
      const nameText = uiScene.add
        .text(row.rect.x + 36, row.rect.y + 4, '', {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#f4f0e0',
          stroke: '#14100c',
          strokeThickness: 2,
        })
        .setDepth(122)
        .setVisible(false);
      const metaText = uiScene.add
        .text(row.rect.x + 36, row.rect.y + 18, '', {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#b8b0a0',
          stroke: '#14100c',
          strokeThickness: 2,
        })
        .setDepth(122)
        .setVisible(false);
      const priceText = uiScene.add
        .text(row.actionBtn.x - 10, row.rect.y + 4, '', {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#f8d040',
          stroke: '#14100c',
          strokeThickness: 2,
        })
        .setOrigin(1, 0)
        .setDepth(122)
        .setVisible(false);
      const trendText = uiScene.add
        .text(row.actionBtn.x - 10, row.rect.y + 18, '', {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#b8b0a0',
          stroke: '#14100c',
          strokeThickness: 2,
        })
        .setOrigin(1, 0)
        .setDepth(122)
        .setVisible(false);
      const actionText = uiScene.add
        .text(
          Math.round(row.actionBtn.x + row.actionBtn.w / 2),
          Math.round(row.actionBtn.y + row.actionBtn.h / 2),
          '',
          {
            fontFamily: 'monospace',
            fontSize: '9px',
            color: '#fff4c8',
            stroke: '#14100c',
            strokeThickness: 2,
          }
        )
        .setOrigin(0.5, 0.5)
        .setDepth(122)
        .setVisible(false);

      return { row, icon, nameText, metaText, priceText, trendText, actionText };
    });
  }

  open(payload = {}) {
    if (this.uiScene?.panelOpen) {
      this.uiScene.closePanel();
    }
    this.isOpen = true;
    this.merchantName = payload?.name || 'Pedagang';
    this.tab = 'buy';
    this.scroll = 0;
    this.clearFeedback();
    if (this.gameScene?.marketState) {
      this.gameScene.marketState = recoverMarket(
        this.gameScene.marketState,
        this.gameScene.gameClockMs
      );
    }
    this.setBaseVisible(true);
    this.refresh();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.clearFeedback();
    this.setBaseVisible(false);
    this.uiScene?.playSfx?.('ui_close');
    this.gameScene?.events?.emit('shop-closed');
  }

  setTab(tab) {
    if (tab !== 'buy' && tab !== 'sell') return;
    if (this.tab === tab) return;
    this.tab = tab;
    this.scroll = 0;
    this.clearFeedback();
    this.uiScene?.playSfx?.('ui_tick');
    this.refresh();
  }

  showFeedback(msg, color = '#ffe066') {
    this.feedback = msg;
    this.feedbackColor = color;
    this.feedbackTimer = SHOP_FEEDBACK_TIME;
    this.feedbackText.setText(msg).setColor(color).setVisible(this.isOpen);
  }

  clearFeedback() {
    this.feedback = '';
    this.feedbackTimer = 0;
    this.feedbackText.setText('').setVisible(false);
  }

  setBaseVisible(visible) {
    this.bg.setVisible(visible);
    this.titleText.setVisible(visible);
    this.coinText.setVisible(visible);
    this.closeText.setVisible(visible);
    this.tabBuyText.setVisible(visible);
    this.tabSellText.setVisible(visible);
    this.hintText.setVisible(visible);
    if (!visible) {
      this.emptyText.setVisible(false);
      this.feedbackText.setVisible(false);
      for (const rv of this.rowViews) {
        rv.icon.setVisible(false);
        rv.nameText.setVisible(false);
        rv.metaText.setVisible(false);
        rv.priceText.setVisible(false);
        rv.trendText.setVisible(false);
        rv.actionText.setVisible(false);
      }
    }
  }

  refresh() {
    if (!this.isOpen || !this.gameScene?.inventory) return;
    const inv = this.gameScene.inventory;
    const market = this.gameScene.marketState;

    this.rowsData = getShopRows(this.tab, inv, market, ITEMS);
    this.scroll = clampShopScroll(this.scroll, this.rowsData.length, SHOP_VISIBLE_ROWS);

    const g = this.bg;
    const p = this.layout.panel;
    g.clear();
    g.fillStyle(0x16141f, 0.95);
    g.fillRect(p.x, p.y, p.w, p.h);
    g.lineStyle(2, 0x8a8298, 1);
    g.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);

    // Close button
    const cb = this.layout.closeBtn;
    g.fillStyle(0x3a2424, 0.95);
    g.fillRect(cb.x, cb.y, cb.w, cb.h);
    g.lineStyle(1, 0xaa6666, 1);
    g.strokeRect(cb.x + 0.5, cb.y + 0.5, cb.w - 1, cb.h - 1);

    // Tabs
    const drawTab = (rect, active) => {
      g.fillStyle(active ? 0x3b364a : 0x22202d, 0.95);
      g.fillRect(rect.x, rect.y, rect.w, rect.h);
      g.lineStyle(1, active ? 0xf8e070 : 0x5c5868, 1);
      g.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
    };
    drawTab(this.layout.tabBuy, this.tab === 'buy');
    drawTab(this.layout.tabSell, this.tab === 'sell');
    this.tabBuyText.setColor(this.tab === 'buy' ? '#fff4c8' : '#b8b0a0');
    this.tabSellText.setColor(this.tab === 'sell' ? '#fff4c8' : '#b8b0a0');

    this.titleText.setText(`Toko ${this.merchantName}`);
    const coins = getCoinCount(inv);
    this.coinText.setText(`Koin: ${formatCoins(coins, COIN_COMPACT_THRESHOLD)}`);

    const slice = this.rowsData.slice(this.scroll, this.scroll + SHOP_VISIBLE_ROWS);
    this.emptyText.setVisible(this.tab === 'sell' && slice.length === 0);

    for (let i = 0; i < this.rowViews.length; i += 1) {
      const rv = this.rowViews[i];
      const data = slice[i];
      if (!data) {
        rv.icon.setVisible(false);
        rv.nameText.setVisible(false);
        rv.metaText.setVisible(false);
        rv.priceText.setVisible(false);
        rv.trendText.setVisible(false);
        rv.actionText.setVisible(false);
        continue;
      }

      const r = rv.row.rect;
      g.fillStyle(0x23202e, 0.92);
      g.fillRect(r.x, r.y, r.w, r.h);
      g.lineStyle(1, 0x4c485a, 1);
      g.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);

      const ab = rv.row.actionBtn;
      const enabled = data.canExecute;
      g.fillStyle(
        enabled ? (this.tab === 'buy' ? 0x2e5c3e : 0x6b4e24) : 0x2a2832,
        0.95
      );
      g.fillRect(ab.x, ab.y, ab.w, ab.h);
      g.lineStyle(1, enabled ? (this.tab === 'buy' ? 0x64d86b : 0xf8d040) : 0x555260, 1);
      g.strokeRect(ab.x + 0.5, ab.y + 0.5, ab.w - 1, ab.h - 1);

      if (this.hasItemsTexture) {
        rv.icon.setFrame(data.iconFrame);
      }
      rv.icon.setVisible(true);
      rv.nameText.setText(data.name).setVisible(true);
      rv.metaText.setText(`Dimiliki: ${data.owned}`).setVisible(true);
      rv.priceText.setText(`${data.price} koin`).setVisible(true);
      rv.trendText
        .setText(this.tab === 'buy' ? 'Harga tetap' : data.trendBadge.label)
        .setColor(this.tab === 'buy' ? '#b8b0a0' : data.trendBadge.color)
        .setVisible(true);
      rv.actionText
        .setText(this.tab === 'buy' ? 'Beli 1' : 'Jual 1')
        .setColor(enabled ? '#fff4c8' : '#7f7a8a')
        .setVisible(true);
    }

    if (this.feedback) {
      this.feedbackText.setText(this.feedback).setColor(this.feedbackColor).setVisible(true);
    } else {
      this.feedbackText.setVisible(false);
    }
  }

  handlePointerDown(pointer) {
    if (!this.isOpen) return false;
    const hit = hitTestShop(this.layout, pointer.x, pointer.y);
    if (!hit.insidePanel) {
      return true;
    }
    if (!pointer.leftButtonDown()) {
      return true;
    }
    if (hit.area === 'close') {
      this.close();
      return true;
    }
    if (hit.area === 'tab_buy') {
      this.setTab('buy');
      return true;
    }
    if (hit.area === 'tab_sell') {
      this.setTab('sell');
      return true;
    }
    if (hit.area === 'row_action' && hit.rowIndex >= 0) {
      const data = this.rowsData[this.scroll + hit.rowIndex];
      if (data) {
        this.executeAction(data.itemId);
      }
      return true;
    }
    return true;
  }

  executeAction(itemId) {
    if (!this.gameScene?.inventory) return;
    const inv = this.gameScene.inventory;
    const nowMs = this.gameScene.gameClockMs ?? 0;

    if (this.tab === 'buy') {
      const res = buyItem({
        inventory: inv,
        marketState: this.gameScene.marketState,
        itemId,
        count: 1,
        nowMs,
        spendCoinsFn: (amt) => this.gameScene.spendCoins(amt),
        earnCoinsFn: (amt) => this.gameScene.earnCoins(amt),
      });
      if (res.ok) {
        this.gameScene.marketState = res.marketState;
        this.gameScene.checkCoinChange();
        if (itemId === ZYFEL_CORE_ITEM_ID && typeof this.gameScene.openWinScreen === 'function') {
          this.gameScene.openWinScreen();
          return;
        }
        const name = ITEMS[itemId]?.name ?? itemId;
        this.showFeedback(`Beli ${name} (-${res.total})`, '#ffe066');
      } else if (res.reason === 'insufficient_coins') {
        this.showFeedback('Koin kurang', '#ff7070');
        this.uiScene?.playSfx?.('craft_fail');
      } else if (res.reason === 'inventory_full') {
        this.showFeedback('Tas penuh', '#ff7070');
        this.uiScene?.playSfx?.('craft_fail');
      }
    } else {
      const res = sellItem({
        inventory: inv,
        marketState: this.gameScene.marketState,
        itemId,
        count: 1,
        nowMs,
        earnCoinsFn: (amt) => this.gameScene.earnCoins(amt),
      });
      if (res.ok) {
        this.gameScene.marketState = res.marketState;
        this.gameScene.checkCoinChange();
        const name = ITEMS[itemId]?.name ?? itemId;
        this.showFeedback(`Jual ${name} (+${res.total})`, '#64d86b');
      } else {
        this.showFeedback('Item tidak cukup', '#ff7070');
        this.uiScene?.playSfx?.('craft_fail');
      }
    }

    this.refresh();
  }

  handleWheel(pointer, dy) {
    if (!this.isOpen || dy === 0) return false;
    const hit = hitTestShop(this.layout, pointer.x, pointer.y);
    if (!hit.insidePanel) return true;
    const delta = dy > 0 ? 1 : -1;
    const nextScroll = clampShopScroll(
      this.scroll + delta,
      this.rowsData.length,
      SHOP_VISIBLE_ROWS
    );
    if (nextScroll !== this.scroll) {
      this.scroll = nextScroll;
      this.refresh();
    }
    return true;
  }

  update(dt) {
    if (!this.isOpen) return;
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0) {
        this.clearFeedback();
      }
    }
  }

  destroy() {
    this.isOpen = false;
    this.bg?.destroy();
    this.titleText?.destroy();
    this.coinText?.destroy();
    this.closeText?.destroy();
    this.tabBuyText?.destroy();
    this.tabSellText?.destroy();
    this.emptyText?.destroy();
    this.feedbackText?.destroy();
    this.hintText?.destroy();
    for (const rv of this.rowViews) {
      rv.icon?.destroy();
      rv.nameText?.destroy();
      rv.metaText?.destroy();
      rv.priceText?.destroy();
      rv.trendText?.destroy();
      rv.actionText?.destroy();
    }
    this.rowViews = [];
    this.uiScene = null;
    this.gameScene = null;
  }
}
