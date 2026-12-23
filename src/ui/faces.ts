import type { CharId, HudState, ItemId } from '../shared/types';
import { ITEM_HINT, ITEM_ICON, ITEM_NAME, SUPER_HINT, SUPER_ICON, SUPER_NAME } from '../render/icons';
import { STICKER } from './art';
import { art, el } from './dom';

/**
 * The two thumb buttons. ControlsInput owns where they sit and when they are pressed,
 * Ui.updateHud feeds what they show, so there is one item slot and not two.
 */
const icon = art('item-icon', '');
const count = el('b', 'item-count'), verb = el('b', 'item-verb');
/** What a press does and which way it goes. */
const AHEAD = '▲ SKJUT', BEHIND = '▼ SLÄPP', USE = 'ANVÄND';
const VERB: Record<ItemId, string> = { coffee: USE, coffee3: USE, meatball: AHEAD, pillow: AHEAD, vacuum: AHEAD, rug: BEHIND, flatpack: BEHIND, bubble: USE, lamp: USE, rush: USE };
const hintName = el('b'), hintText = el('span');
export const itemHint = el('div', 'item-hint', hintName, hintText);
export const itemButton = el('div', 'item-btn empty', el('i', 'tape'), icon, count, verb, el('kbd', '', 'E'), itemHint);
export const sladdButton = el('div', 'sladd-btn', art('sticker', STICKER), el('b', '', 'SLADD'), el('kbd', '', 'mellanslag'));

/** Only there when the shopping list is done: the driver's own trick. */
const trickIcon = art('trick-icon', ''), trickName = el('b'), trickHintText = el('span');
export const trickButton = el('div', 'trick-btn', trickIcon, el('b', 'trick-label', 'SUPER'), el('kbd', '', 'Q'), el('div', 'item-hint', trickName, trickHintText));
let ready: CharId | null = null, trickTimer = 0;
export function updateTrick(c: CharId | null) {
  if (c === ready) return;
  ready = c; clearTimeout(trickTimer); trickButton.classList.toggle('on', !!c);
  const hint = trickButton.lastElementChild!; hint.classList.toggle('on', !!c); if (!c) return;
  trickIcon.innerHTML = SUPER_ICON[c]; trickName.textContent = SUPER_NAME[c]; trickHintText.textContent = SUPER_HINT[c];
  trickTimer = window.setTimeout(() => hint.classList.remove('on'), 3200);
}

const all = Object.keys(ITEM_ICON) as ItemId[];
let shown: ItemId | null = null, n = 0, rolling = false, level = 0, step = -1, timer = 0;

function setIcon(id: ItemId | null) { icon.innerHTML = id ? ITEM_ICON[id] : ''; }

export function updateFaces(h: Pick<HudState, 'item' | 'itemCount' | 'rolling' | 'driftLevel'>) {
  if (h.driftLevel !== level) { level = h.driftLevel; sladdButton.dataset.level = String(level); }
  if (h.rolling) {
    const k = Math.floor(performance.now() / 85);
    if (!rolling) { rolling = true; itemButton.classList.add('rolling'); itemButton.classList.remove('empty', 'got'); count.textContent = verb.textContent = ''; itemHint.classList.remove('on'); }
    if (k !== step) { step = k; setIcon(all[(k * 3) % all.length]); }
    return;
  }
  if (!rolling && h.item === shown && h.itemCount === n) return;
  const fresh = h.item && (rolling || h.item !== shown);
  rolling = false; shown = h.item; n = h.itemCount;
  itemButton.classList.remove('rolling');
  itemButton.classList.toggle('empty', !shown);
  setIcon(shown);
  verb.textContent = shown ? VERB[shown] : '';
  count.textContent = shown && n > 1 ? `×${n}` : '';
  clearTimeout(timer);
  itemHint.classList.toggle('on', !!fresh);
  itemButton.classList.toggle('got', !!fresh);
  if (fresh && shown) {
    hintName.textContent = ITEM_NAME[shown]; hintText.textContent = ITEM_HINT[shown];
    timer = window.setTimeout(() => itemHint.classList.remove('on'), 2400);
  }
}
