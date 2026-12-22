import type { HudState, ItemId } from '../shared/types';
import { ITEM_HINT, ITEM_ICON, ITEM_NAME } from '../render/icons';
import { STICKER } from './art';
import { art, el } from './dom';

/**
 * The two thumb buttons. ControlsInput owns where they sit and when they are pressed,
 * Ui.updateHud feeds what they show, so there is one item slot and not two.
 */
const icon = art('item-icon', '');
const count = el('b', 'item-count');
const hintName = el('b'), hintText = el('span');
export const itemHint = el('div', 'item-hint', hintName, hintText);
export const itemButton = el('div', 'item-btn empty', el('i', 'tape'), icon, count, el('kbd', '', 'E'), itemHint);
export const sladdButton = el('div', 'sladd-btn', art('sticker', STICKER), el('b', '', 'SLADD'), el('kbd', '', 'mellanslag'));

const all = Object.keys(ITEM_ICON) as ItemId[];
let shown: ItemId | null = null, n = 0, rolling = false, level = 0, step = -1, timer = 0;

function setIcon(id: ItemId | null) { icon.innerHTML = id ? ITEM_ICON[id] : ''; }

export function updateFaces(h: Pick<HudState, 'item' | 'itemCount' | 'rolling' | 'driftLevel'>) {
  if (h.driftLevel !== level) { level = h.driftLevel; sladdButton.dataset.level = String(level); }
  if (h.rolling) {
    const k = Math.floor(performance.now() / 85);
    if (!rolling) { rolling = true; itemButton.classList.add('rolling'); itemButton.classList.remove('empty', 'got'); count.textContent = ''; itemHint.classList.remove('on'); }
    if (k !== step) { step = k; setIcon(all[(k * 3) % all.length]); }
    return;
  }
  if (!rolling && h.item === shown && h.itemCount === n) return;
  const fresh = h.item && (rolling || h.item !== shown);
  rolling = false; shown = h.item; n = h.itemCount;
  itemButton.classList.remove('rolling');
  itemButton.classList.toggle('empty', !shown);
  setIcon(shown);
  count.textContent = shown && n > 1 ? `×${n}` : '';
  clearTimeout(timer);
  itemHint.classList.toggle('on', !!fresh);
  itemButton.classList.toggle('got', !!fresh);
  if (fresh && shown) {
    hintName.textContent = ITEM_NAME[shown]; hintText.textContent = ITEM_HINT[shown];
    timer = window.setTimeout(() => itemHint.classList.remove('on'), 2400);
  }
}
