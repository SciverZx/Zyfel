import {
  MERCHANT_WIDTH,
  MERCHANT_HEIGHT,
  MERCHANT_BODY_W,
  MERCHANT_BODY_H,
  MERCHANT_BODY_OFFSET_X,
  MERCHANT_BODY_OFFSET_Y,
} from '../config.js';

export default class Merchant {
  constructor(scene, { id = 'merchant_1', name = 'Pedagang', x = 0, y = 0 } = {}) {
    this.scene = scene;
    this.id = id;
    this.name = name;
    this.destroyed = false;

    const hasTexture = Boolean(scene.textures?.exists('merchant'));
    this.sprite = scene.physics.add.sprite(x, y, hasTexture ? 'merchant' : undefined);
    this.sprite.setDepth(1);
    this.sprite.body.setAllowGravity(false);
    this.sprite.body.setImmovable(true);
    this.sprite.body.setSize(MERCHANT_BODY_W, MERCHANT_BODY_H);
    this.sprite.body.setOffset(MERCHANT_BODY_OFFSET_X, MERCHANT_BODY_OFFSET_Y);

    if (!hasTexture) {
      this.fallbackRect = scene.add
        .rectangle(x, y, MERCHANT_WIDTH, MERCHANT_HEIGHT, 0x3b6e8c)
        .setStrokeStyle(1, 0x1a1410, 0.8)
        .setDepth(1);
    } else {
      this.fallbackRect = null;
      const tex = scene.textures.get('merchant');
      if (tex && tex.frameTotal >= 2 && scene.anims) {
        if (!scene.anims.exists('merchant-idle')) {
          scene.anims.create({
            key: 'merchant-idle',
            frames: scene.anims.generateFrameNumbers('merchant', { start: 0, end: 1 }),
            frameRate: 2,
            repeat: -1,
          });
        }
        this.sprite.play('merchant-idle');
      }
    }

    const topY = y - MERCHANT_HEIGHT / 2;
    this.nameText = scene.add
      .text(x, topY - 4, this.name, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#f4f0e0',
        stroke: '#1a1410',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1)
      .setDepth(19);

    this.promptText = scene.add
      .text(x, topY - 16, 'F', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#f8d040',
        backgroundColor: '#1a1410',
        padding: { left: 4, right: 4, top: 2, bottom: 2 },
        stroke: '#1a1410',
        strokeThickness: 2,
      })
      .setOrigin(0.5, 1)
      .setDepth(21)
      .setVisible(false);
  }

  getRect() {
    if (this.destroyed || !this.sprite?.body) return null;
    const b = this.sprite.body;
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  }

  getCenterX() {
    if (this.sprite?.body) return this.sprite.body.center.x;
    return this.sprite?.x ?? 0;
  }

  getCenterY() {
    if (this.sprite?.body) return this.sprite.body.center.y;
    return this.sprite?.y ?? 0;
  }

  setPromptVisible(visible) {
    if (this.destroyed || !this.promptText) return;
    this.promptText.setVisible(Boolean(visible));
  }

  update({ canShowPrompt = false, playerCenterX = null } = {}) {
    if (this.destroyed || !this.sprite) return;
    if (Number.isFinite(playerCenterX)) {
      this.sprite.setFlipX(playerCenterX < this.getCenterX());
    }
    this.setPromptVisible(canShowPrompt);
  }

  interact() {
    if (this.destroyed) return null;
    const payload = {
      merchantId: this.id,
      name: this.name,
      x: this.getCenterX(),
      y: this.getCenterY(),
    };
    this.scene?.events?.emit('shop-open', payload);
    return payload;
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.promptText?.destroy();
    this.promptText = null;
    this.nameText?.destroy();
    this.nameText = null;
    this.fallbackRect?.destroy();
    this.fallbackRect = null;
    this.sprite?.destroy();
    this.sprite = null;
    this.scene = null;
  }
}
