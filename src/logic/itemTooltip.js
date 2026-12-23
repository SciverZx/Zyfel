import { ITEMS } from '../data/items.js';
import { getToolByItemId } from '../data/tools.js';

export function getItemTooltipEntries(itemId, count = 1, opts = {}) {
  const def = ITEMS[itemId];
  if (!def) {
    return [{ text: String(itemId), color: opts.titleColor ?? '#ffffff' }];
  }

  const title = (def.name ?? itemId) + (count > 1 ? ` x${count}` : '');
  const entries = [{ text: title, color: opts.titleColor ?? '#ffffff' }];

  const tool = getToolByItemId(itemId);
  if (tool) {
    if (tool.kind === 'pickaxe') {
      entries.push({ text: `Mining Power +${tool.power} (Tier ${tool.tier})`, color: '#7fe0ff' });
      if (tool.usesCharge) {
        entries.push({ text: `Energi Batu Bara (+${tool.chargePerCoal})`, color: '#f8d040' });
      }
    } else if (tool.kind === 'axe') {
      entries.push({ text: `Chopping Power +${tool.power}`, color: '#a8e068' });
    } else if (tool.kind === 'hoe') {
      entries.push({ text: `Farming Power +${tool.power}`, color: '#c8e070' });
    }
    if (Number.isFinite(def.damage) && def.damage > 0) {
      entries.push({ text: `Strength +${def.damage}`, color: '#ff9c7a' });
    }
  } else if (def.heldStyle === 'weapon' && Number.isFinite(def.damage) && def.damage > 0) {
    entries.push({ text: `Strength +${def.damage}`, color: '#ff9c7a' });
    if (def.bonusVsEnemies?.cave_bat) {
      entries.push({ text: `vs Kelelawar x${def.bonusVsEnemies.cave_bat}`, color: '#e8c8ff' });
    }
  }

  if (Number.isFinite(def.defense) && def.defense > 0) {
    entries.push({ text: `Defense +${def.defense}`, color: '#8cd0ff' });
  }
  if (Number.isFinite(def.maxHpBonus) && def.maxHpBonus > 0) {
    entries.push({ text: `Max HP +${def.maxHpBonus}`, color: '#80e890' });
  }
  if (Number.isFinite(def.coinBonusRatio) && def.coinBonusRatio > 0) {
    entries.push({ text: `Koin +${Math.round(def.coinBonusRatio * 100)}%`, color: '#f8d040' });
  }
  if (Number.isFinite(def.meleeDamageBonusRatio) && def.meleeDamageBonusRatio > 0) {
    entries.push({ text: `Strength +${Math.round(def.meleeDamageBonusRatio * 100)}%`, color: '#ff9c7a' });
  }
  if (Number.isFinite(def.sellBonusRatio) && def.sellBonusRatio > 0) {
    entries.push({ text: `Harga Jual +${Math.round(def.sellBonusRatio * 100)}%`, color: '#f8d040' });
  }
  if (Number.isFinite(def.regenPerSec) && def.regenPerSec > 0) {
    entries.push({ text: `Regen +${def.regenPerSec} HP/dtk`, color: '#80e890' });
  }
  if (Number.isFinite(def.healAmount) && def.healAmount > 0) {
    entries.push({ text: `Pulihkan +${def.healAmount} HP`, color: '#80e890' });
  }
  if (def.regenBonus?.perSec) {
    entries.push({
      text: `Regen +${def.regenBonus.perSec} HP/dtk (${def.regenBonus.durationSec}d)`,
      color: '#80e890',
    });
  }
  if (Number.isFinite(def.blastDamage) && def.blastDamage > 0) {
    entries.push({ text: `Ledakan ${def.blastDamage} dmg (r=${def.blastRadius})`, color: '#ff9c7a' });
  }
  if (Number.isFinite(def.growTimeCutRatio) && def.growTimeCutRatio > 0) {
    entries.push({ text: `Percepat Tumbuh ${Math.round(def.growTimeCutRatio * 100)}%`, color: '#a8e068' });
  }
  if (Number.isFinite(def.maxRangeTiles) && def.maxRangeTiles > 0) {
    entries.push({ text: `Jangkauan ${def.maxRangeTiles} blok`, color: '#d8d0b8' });
  }

  if (def.description) {
    entries.push({ text: def.description, color: '#c8c4b8' });
  }

  return entries;
}
