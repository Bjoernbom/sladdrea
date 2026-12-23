/** The store itself around the menus: entrance, map, manual, waiting area and what is outside the tills. All drawn here, all our own. */
import { GOOD_ICON, ITEM_ICON } from '../render/icons';
import type { GoodId } from '../shared/types';

const INK = '#241030', PLUM = '#3B1B4A', CREAM = '#FFF4E0', TOMATO = '#FF5A36', MINT = '#3ED6A8', KRAFT = '#C89B6A', DARK = '#7C5733', WARM = '#FFC79A';
const svg = (w: number, h: number, body: string, more = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${more}>${body}</svg>`;
const p = (d: string, stroke = INK, w = 3, fill = 'none') => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const r = (x: number, y: number, w: number, h: number, fill: string, rx = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${more}/>`;
const c = (x: number, y: number, rad: number, fill: string, more = '') => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${more}/>`;
const at = (x: number, y: number, s: number, body: string, turn = 0) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${turn})">${body}</g>`;
const t = (x: number, y: number, size: number, s: string, fill = INK, more = 'text-anchor="middle"') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" fill="${fill}" font-family="ui-rounded, 'Arial Rounded MT Bold', system-ui, sans-serif" ${more}>${s}</text>`;
/** One of the drawn icons, put inside a bigger picture. */
const inset = (icon: string, x: number, y: number, size: number) => icon.replace('<svg', `<svg x="${x}" y="${y}" width="${size}" height="${size}"`);

/** Our own guide through the manual: a shopping cart with eyes. 100 x 84. Looks where it is going. */
const cart = (look = 2, ink = INK, fill = CREAM, mouth = 'M50 43h14') => p('M5 9h13l5 14h70L82 57H33z', ink, 4, fill) + p('M23 23l10 34-7 11h56M5 9h13l5 14', ink, 4)
  + c(48, 31, 8, '#FFF', `stroke="${ink}" stroke-width="3"`) + c(68, 31, 8, '#FFF', `stroke="${ink}" stroke-width="3"`) + c(48 + look, 32, 3.4, ink) + c(68 + look, 32, 3.4, ink) + p(mouth, ink, 3)
  + [36, 74].map(x => c(x, 76, 6, fill, `stroke="${ink}" stroke-width="4"`)).join('');

// ---------- the entrance ----------

const oneCart = (x: number) => p(`M${x} 14h8l9 27h29l8-20H${x + 12}M${x + 17} 41l-4 8h30`, CREAM, 3) + p(`M${x + 21} 22l5 18M${x + 32} 22l1 18M${x + 43} 22l-3 18M${x + 13} 31h39`, CREAM, 1.6) + c(x + 17, 54, 3.6, INK, `stroke="${CREAM}" stroke-width="2.500"`) + c(x + 40, 54, 3.6, INK, `stroke="${CREAM}" stroke-width="2.500"`);
/** Pushed into each other, the way they always are. The last one was returned sideways. */
export const CARTS = svg(122, 60, [48, 32, 16, 0].map((x, i) => at(x + 3, 0, 1, oneCart(0)) + p(`M${x + 1} 14h11`, i % 2 ? MINT : TOMATO, 6)).join(''));

/** Paper lists, small pencils, paper tape measures. */
export const STAND = svg(64, 92, r(28, 52, 8, 34, DARK) + r(14, 84, 36, 6, DARK, 3) + r(2, 2, 60, 54, KRAFT, 4) + r(2, 2, 60, 15, TOMATO, 4) + t(32, 13.5, 11, 'LISTOR')
  + r(7, 21, 20, 27, CREAM, 1) + r(7, 21, 20, 4, MINT) + p('M11 30h12M11 35h12M11 40h8', PLUM, 1.8)
  + [32, 37, 42].map((x, i) => p(`M${x} ${30 - i * 2}v14`, ['#FF8A6B', CREAM, MINT][i], 3.4)).join('') + r(29, 37, 17, 12, PLUM, 2)
  + [50, 56].map((x, i) => r(x, 21, 4.6, 46 + i * 8, CREAM) + p([...Array(8 + i)].map((_, k) => `M${x} ${26 + k * 5}h${k % 2 ? 2 : 3}`).join(''), INK, 1)).join(''));

/** Folding sign on the pavement. */
export const ASIGN = svg(64, 72, p('M14 8 6 68M50 8l8 60', DARK, 5) + `<path d="M12 3h40l6 53H6z" fill="${CREAM}" stroke="${DARK}" stroke-width="3" stroke-linejoin="round"/>` + t(32, 18, 8.6, 'SNABBT') + t(32, 30, 9.4, 'BESÖK') + r(12, 36, 40, 15, TOMATO, 2) + t(32, 48, 12, '3 TIM'));

/** What is seen through the glass of the revolving door. */
export const DOOR = svg(92, 140, r(4, 26, 84, 110, WARM) + r(4, 104, 84, 32, '#E9A877')
  + p('M20 26v14M70 26v22', PLUM, 2) + `<path d="M11 52l5-12h8l5 12zM60 60l5-12h10l5 12z" fill="${TOMATO}"/>` + r(12, 66, 26, 38, '#D98A5C') + p('M12 78h26M12 91h26', '#8A4B3A', 2.5) + r(16, 70, 5, 8, MINT) + r(24, 71, 9, 7, CREAM) + r(17, 83, 12, 8, '#9B6BFF')
  + p('M56 104V84q0-5 5-5h14q5 0 5 5v20M54 94h28', '#8A4B3A', 4, '#F27E9A') + `<path d="M34 134l12-22 12 22h-8v4h-8v-4z" fill="${CREAM}" opacity=".7" transform="matrix(1 0 0 .6 0 52)"/>`);
export const DOOR_FRONT = svg(92, 140, r(0, 6, 92, 24, TOMATO, 4) + r(0, 25, 92, 5, '#B5321A') + t(46, 22, 14, 'INGÅNG') + r(0, 30, 5, 108, CREAM) + r(87, 30, 5, 108, CREAM) + r(-3, 134, 98, 6, INK, 2));

// ---------- the map ----------

const plan = (d: string) => svg(24, 24, p(d, 'currentColor', 1.8));
/** Furniture as it is drawn on a floor plan, one kind for each department. */
export const PLAN: Record<string, string> = {
  varuhuset: plan('M3 20h5v-4h5v-4h5V8h4M4 6h7M8 3l3 3-3 3'), visningsrundan: plan('M3 5h18v13H3zM3 9h18M7 9v9M17 9v9M12 9v9'), sjalvplocket: plan('M3 3h5v18H3zM3 9h5M3 15h5M15 3h5v18h-5zM15 9h5M15 15h5'),
  kottbullekroken: plan('M12 5a7 7 0 1 0 .1 0zM12 9a3 3 0 1 0 .1 0zM2 4v6M2 14v6M22 4v16'), parkeringskaos: plan('M3 3v18M12 3v18M21 3v18M3 3h18M6 8h3v9H6z'), bollhavet: plan('M7 4a3 3 0 1 0 .1 0zM17 6a3 3 0 1 0 .1 0zM11 14a3 3 0 1 0 .1 0zM20 16a2 2 0 1 0 .1 0z'),
  vaxthuset: plan('M12 21v-9M12 12C5 12 4 7 4 4c6 0 8 3 8 8zM12 15c6 0 8-3 8-7-5 0-8 2-8 7z'), julmarknaden: plan('M12 2l5 7h-3l5 7H5l5-7H7zM12 16v5'), nattoppet: plan('M18 15A8 8 0 1 1 10 4a7 7 0 0 0 8 11zM18 3v4M16 5h4'),
};
/** The walk between two rows of rooms: never the shortest way. */
const walks = ['M0 17h34c20 0 26-13 12-13s-10 26 10 26 24-13 44-13', 'M0 17h20l12-12 14 24 14-24 12 12h28', 'M0 17h16V6h24v22h22V6h22v11h16'];
export const WALK = walks.map(d => svg(100, 34, `<path d="${d}" fill="none" stroke="${TOMATO}" stroke-width="4" stroke-linecap="round" stroke-dasharray="0.1 8"/>` + p('M8 9 0 17l8 8', TOMATO, 4.5)));
export const PIN = svg(24, 30, `<path d="M12 29C5 20 1 16 1 11a11 11 0 0 1 22 0c0 5-4 9-11 18z" fill="${TOMATO}"/>` + c(12, 11, 4, CREAM));

// ---------- the manual ----------

const box = (x: number, y: number, s: number) => at(x, y, s, r(0, 0, 40, 40, TOMATO, 2, `stroke="${INK}" stroke-width="3.500"`) + p('M14 15c0-9 13-9 13 0 0 6-7 5-7 11', CREAM, 5) + c(20, 32, 3, CREAM));
const arrow = (d: string, head: string) => p(d, INK, 3.5) + p(head, INK, 3.5);
/** Line art for the four steps, 150 x 92. */
export const STEP = [
  p('M4 34h12M0 48h14M6 62h9', INK, 3) + at(20, 24, .62, cart(3)) + arrow('M84 46h12', 'M90 39l8 7-8 7') + box(105, 24, 1) + p('M109 16l-4-7M125 14V4M141 16l4-7', INK, 3),
  '<g transform="translate(9 0)">' + r(8, 5, 46, 82, '#FFF', 7, `stroke="${INK}" stroke-width="3.500"`) + p('M26 12h10', INK, 2.5) + p('M16 70l12-36M44 44l-6-10', '#24103055', 2.5) + r(30, 55, 21, 21, CREAM, 4, `stroke="${TOMATO}" stroke-width="4"`) + inset(ITEM_ICON.meatball, 31, 56, 19)
    + p('M62 54l7-3M62 66h8M61 78l7 3', TOMATO, 3.5) + p('M58 40c10-20 24-24 34-14', INK, 3, 'none').replace('/>', ' stroke-dasharray="1 7"/>') + c(98, 33, 8, '#8A4B3A', `stroke="${INK}" stroke-width="3"`) + at(90, 44, .48, cart(0, INK, CREAM, 'M50 46q7-7 14 0')) + p('M114 36l3-7M126 36l6-5', INK, 3) + '</g>',
  p('M39 34v12', INK, 4) + r(12, 4, 54, 32, MINT, 6, `stroke="${INK}" stroke-width="3.500"`) + t(39, 29, 25, '12') + p('M12 82h54', INK, 3) + inset(GOOD_ICON.sofa, 15, 40, 48) + arrow('M80 46h9', 'M84 39l7 7-7 7') + `<path d="M98 8h46v76l-6-4-6 4-6-4-6 4-6-4-8 4z" fill="#FFF" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/>` + t(122, 30, 19, '12') + [44, 62].map(y => p(`M121 ${y}h15`, INK, 3) + p(`M104 ${y}l4 4 7-9`, '#0E8F69', 4)).join(''),
  c(35, 46, 29, '#24103033', 'transform="translate(0 5)"') + c(35, 46, 29, MINT, `stroke="${INK}" stroke-width="3.500"`) + t(35, 51, 15, 'SUPER') + p('M35 10V4M8 20l-4-5M62 20l4-5', INK, 3) + at(86, 16, .6, cart(3, INK, CREAM, 'M48 42q9 9 18 0'), -8) + p('M70 60l16-4M66 72l18-5M74 84l12-3', TOMATO, 5),
].map(b => svg(150, 92, b));
export const HEXKEY = svg(70, 40, p('M8 34V14q0-6 6-6h50', INK, 9) + p('M8 33V14q0-6 6-6h49', '#FFF', 3.5));
const screw = (x: number, y: number, a: number) => `<g transform="translate(${x} ${y}) rotate(${a})">${p('M-5 0H5M0 0v13M-3 5l6-1M-3 9l6-1', INK, 2.2)}</g>`;
export const SCREWS = svg(86, 44, `<path d="M8 6h44l-3 34H11z" fill="#FFF" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/>` + r(6, 3, 48, 8, KRAFT, 2, `stroke="${INK}" stroke-width="2.500"`) + screw(20, 20, 20) + screw(31, 18, -14) + screw(41, 21, 35) + screw(27, 27, 70) + screw(74, 20, 24));

// ---------- the waiting area ----------

export const WAITING = svg(214, 46, r(0, 42, 214, 4, INK) + r(6, 16, 5, 27, DARK) + r(0, 2, 18, 20, TOMATO, 3) + r(4, 6, 10, 5, CREAM) + r(5, 18, 8, 12, CREAM) + t(9, 27, 7, '47')
  + r(28, 3, 84, 17, INK, 3) + t(35, 15.5, 9, 'NU BETJÄNAS', CREAM, '') + t(105, 16, 11.5, '0', TOMATO)
  + [0, 24, 48].map(x => p(`M${36 + x} 24v10h15V24M${38 + x} 35v7M${49 + x} 35v7`, CREAM, 3, '#FF8A6B')).join('') + p('M124 18v24', DARK, 3) + c(124, 10, 9, CREAM, `stroke="${DARK}" stroke-width="2.500"`) + p('M124 5v5l4 2', INK, 2)
  + `<path d="M150 42l-3-13h18l-3 13z" fill="${TOMATO}"/>` + p('M156 29V12M156 26c-9 0-11-6-11-11M156 22c8 0 11-7 11-12M156 14c-5-2-6-6-5-10M156 14c4-1 6-5 5-9', MINT, 3.4)
  + [0, 10].map(x => p(`M${178 + x} 20h5l4 15h14l4-10h-20M${186 + x} 40h13`, CREAM, 2)).join(''));

// ---------- after the tills ----------

const LOAD: [GoodId, number, number, number][] = [['sofa', 50, -1, 54], ['plant', 20, 5, 44], ['shelf', 92, 1, 46], ['bed', 62, -24, 42], ['chair', 34, -23, 40], ['pillow', 88, -24, 34], ['lamp', 8, 14, 34], ['table', 50, -42, 38]];
/** The car home. It was big enough this morning. `goods` = how much they fetched; 156 x 122 with the load growing upwards. The door plate is the first place. */
export const carHome = (goods: number) => svg(156, 122,
  LOAD.slice(0, Math.max(3, Math.min(LOAD.length, goods))).reverse().map(([g, x, y, s]) => inset(GOOD_ICON[g], x, y, s)).join('')
  + r(-6, 48, 168, 9, KRAFT, 1, `stroke="${INK}" stroke-width="2.500"`) + p('M8 48v9M130 48v9', DARK, 2) + `<path d="M162 49l12 3-4 4 5 5-13-3z" fill="${TOMATO}"/>` + p('M22 48C30 24 52 14 76 14s46 10 54 34M58 48C62 30 66 22 66 15M98 48c-4-18-8-26-8-33', KRAFT, 2.4)
  + `<path d="M12 104V86q0-7 8-8l12-2 9-15q3-4 8-4h60q5 0 8 5l8 14 13 3q7 2 7 9v16z" fill="${TOMATO}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
  + `<path d="M40 75l7-11q1-2 4-2h19v13zM76 62h29q4 0 5 3l6 10H76z" fill="${WARM}" stroke="${INK}" stroke-width="2.500"/>` + c(96, 71, 5, '#FFF', `stroke="${INK}" stroke-width="2"`) + c(97, 71, 2, INK) + r(136, 85, 9, 7, CREAM, 2) + r(12, 85, 6, 8, '#FFF', 2)
  + [38, 118].map(x => c(x, 107, 12, INK) + c(x, 107, 5, CREAM)).join('') + r(54, 70, 48, 44, CREAM, 6, `stroke="${INK}" stroke-width="2.500"`));
/** Sausage in bread. The real reason for the trip. 104 x 100. */
export const KIOSK = svg(104, 100, p('M24 9h52', '#E9B98A', 14) + p('M20 6h62', '#A63A22', 9) + p('M28 6q5-5 9 0t9 0 9 0 9 0 9 0', CREAM, 2.5) + r(6, 22, 92, 76, CREAM, 2, `stroke="${INK}" stroke-width="3"`) + r(12, 34, 80, 20, WARM) + t(52, 51.5, 13, 'KORV')
  + [0, 1, 2, 3, 4, 5].map(i => `<path d="M${1 + i * 17} 19h17v13a8.500 8.500 0 0 1-17 0z" fill="${i % 2 ? CREAM : TOMATO}" stroke="${INK}" stroke-width="1.500"/>`).join('') + r(2, 54, 100, 6, KRAFT, 1, `stroke="${INK}" stroke-width="2"`));
/** The one who walks home, with the parcel that did not fit. 104 x 78. */
export const WALKER = svg(104, 78, r(28, -6, 76, 13, KRAFT, 1, `stroke="${INK}" stroke-width="2.500" transform="rotate(8 60 0)"`) + `<path d="M3 8h13l6 14h74L86 60H34z" fill="${CREAM}" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/>` + p('M34 60l-6 7h56M3 8h13l6 14', INK, 3.5) + [38, 78].map(x => c(x, 71, 6, TOMATO, `stroke="${INK}" stroke-width="3.500"`)).join(''));
