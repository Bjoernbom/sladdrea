import type { CharId, GoodId, ItemId } from '../shared/types';

const PLUM = '#3B1B4A', TOMATO = '#FF5A36', CREAM = '#FFF4E0', MINT = '#3ED6A8', CORAL = '#FF8A6B',
  VIOLET = '#9B6BFF', MUSTARD = '#F2B632', KRAFT = '#C89B6A', LEAF = '#2F9E6E', COFFEE = '#8A4B32', SAND = '#E3BE92';

/** [element without closing slash, fill, outline width]. Width 0 = plain detail. Fill 'none' + colour = a line. */
type Part = [el: string, fill: string, width?: number, stroke?: string];

/** Draws the parts with plum outlines on top of a cream sticker edge, so icons work on any background. No ids, safe to repeat. */
function sticker(parts: Part[]): string {
  const halo = parts.filter(p => p[2] !== 0).map(([el, fill, w = 3]) => `<${el} fill="${fill === 'none' ? 'none' : CREAM}" stroke-width="${w + 4.5}"/>`).join('');
  const body = parts.map(([el, fill, w = 3, stroke = PLUM]) => `<${el} fill="${fill}"${w ? ` stroke="${stroke}" stroke-width="${w}"` : ''}/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><g stroke-linejoin="round" stroke-linecap="round" transform="translate(2.2 2.2) scale(.93)"><g stroke="${CREAM}">${halo}</g>${body}</g></svg>`;
}
const path = (d: string) => `path d="${d}"`;
const dot = (x: number, y: number, r: number) => `circle cx="${x}" cy="${y}" r="${r}"`;
const oval = (x: number, y: number, rx: number, ry: number, rot = 0) => `ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}`;
const rect = (x: number, y: number, w: number, h: number, r = 0, rot = 0, cx = 32, cy = 32) =>
  `rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ''}`;
const line = (d: string, color: string, w: number): Part => [path(d), 'none', w, color];
/** Same parts, moved and scaled. */
const place = (parts: Part[], t: string): Part[] => parts.map(([el, ...rest]) => {
  const own = / transform="([^"]*)"/.exec(el);
  return [`${el.replace(/ transform="[^"]*"/, '')} transform="${t}${own ? ` ${own[1]}` : ''}"`, ...rest] as Part;
});

/** A stout coffee pot leaning into the corner. */
const pot = (color: string): Part[] => [
  line('M43 27c10-3 13 12 1 16', PLUM, 6),
  [path('M22 31 9 21l-3 6 13 17z'), color],
  [path('M22 22h21l5 28q0 5-5 5H21q-5 0-4-5z'), color],
  [path('M20 38h26l2 9H18z'), CREAM, 0],
  [path('M22 22h21l5 28q0 5-5 5H21q-5 0-4-5z'), 'none'],
  [path('M21 22q11-12 23 0z'), CREAM],
  [dot(32.5, 13, 2), PLUM, 2],
];

export const ITEM_ICON: Record<ItemId, string> = {
  coffee: sticker([
    ...place(pot(TOMATO), 'translate(3 3) rotate(8 32 32)'),
    line('M8 15q-4-4 0-8M17 15q-4-5 0-10', PLUM, 3),
  ]),
  coffee3: sticker([
    ...place(pot(MINT), 'translate(24 1) scale(.62)'),
    ...place(pot(VIOLET), 'translate(1 5) scale(.62)'),
    ...place(pot(TOMATO), 'translate(13 20) scale(.68)'),
  ]),
  meatball: sticker([
    line('M37 20 47 4', PLUM, 3),
    [path('M47 4 60 8 54 13 57 20 42 13z'), MINT],
    [path('M6 47q2-8 14-7h27q12 0 11 8-1 9-12 7-5 6-12 1-7 5-13 0-15 2-15-9z'), SAND],
    [path('M14 34q0-19 19-19 20 0 20 19 0 18-20 18-19 0-19-18z'), COFFEE],
    [oval(25, 23, 5.5, 3, -28), CORAL, 0],
    [oval(38, 27, 2.4, 1.6, 20), PLUM, 0], [oval(30, 33, 2, 1.4, -15), PLUM, 0], [oval(45, 35, 2.2, 1.5, 40), PLUM, 0],
    [path('M14.6 37q7 7 13 3 6-3 10 2 6 5 14.5-3-3 13-18.5 13-15 0-19-15z'), SAND, 2.5],
    [dot(50, 49, 5), TOMATO, 2.5], [dot(41, 53, 4.5), TOMATO, 2.5],
  ]),
  pillow: sticker([
    line('M5 23h9M3 34h8M7 45h8', PLUM, 3.5),
    [path('M20 15q14 5 34-5 5 6 1 9-3 14 2 29-3 7-8 3-13-3-28 2-7-2-4-7 5-12-2-25 0-6 5-6z'), VIOLET],
    [path('M47.5 11.3q3.5-1 6.5-2.3 3 4 1 10-2 9 0 19l-6 11.5q-1.5-19-1.5-38.2z'), CREAM, 0],
    line('M22 26l7 4M43 24l-6 5', PLUM, 3.5),
    [dot(27, 34, 3), PLUM, 0], [dot(39, 33, 3), PLUM, 0],
    line('M29 43q4-4 8 0', PLUM, 3),
  ]),
  vacuum: sticker([
    line('M10 55q-7-5-1-9M22 60q-5 0-7-3', PLUM, 3),
    line('M44 20 50 8', PLUM, 3), [dot(51, 7, 3.5), TOMATO, 2.5],
    [path('M6 34v8q3 14 27 14t27-14v-8z'), VIOLET],
    [oval(33, 33, 27, 16), PLUM],
    [oval(33, 31.5, 21.5, 11.5), MINT, 0],
    [oval(33, 31.5, 10, 5.5), CREAM, 2.5], [oval(36, 32, 3.5, 3), PLUM, 0],
    line('M22 50l2 7M33 52v7M44 50l-2 7', PLUM, 3),
  ]),
  rug: sticker([
    [path('M13 24 53 17 60 47 18 55z'), TOMATO],
    line('M20 53l1 6M29 51.5l1 6M38 50l1 6M47 48.5l1 6M56 47l1 6', PLUM, 3),
    line('M24 44l6-6 7 4 7-7 8 3', CREAM, 4), line('M22 34l6-6 7 4 7-7 8 3', MUSTARD, 4),
    [path('M8 15 48 8q8 0 7 7-1 5-6 5L12 27q-8 0-8-6 0-5 4-6z'), CORAL],
    [dot(10.5, 21, 6), CREAM, 2.5], line('M10.5 21q3-2 0-3', PLUM, 2),
  ]),
  flatpack: sticker([
    [path('M7 20 43 9 58 45 22 57z'), KRAFT],
    [path('M7 20 5 25 20 61 22 57z'), COFFEE],
    [path('M23.5 15 30 13 45 49.5 38.5 51.6z'), CREAM, 0],
    [path('M7 20 43 9 58 45 22 57z'), 'none'],
    line('M20 40V26q0-5 5-5h20', PLUM, 9), line('M20 40V26q0-5 5-5h20', MINT, 4),
  ]),
  bubble: sticker([
    [path('M32 5 55 18v27L32 59 9 45V18z'), VIOLET],
    ...([[32, 32], [32, 16.5], [32, 47.5], [18.5, 24.3], [45.5, 24.3], [18.5, 39.7], [45.5, 39.7]] as const).flatMap(([x, y]): Part[] => [
      [dot(x, y, 6.4), '#D9CBFF', 2], [oval(x - 2, y - 2.3, 2, 1.3, -40), '#FFFFFF', 0]]),
  ]),
  lamp: sticker([
    [path('M14 29h36l11 29q-29 6-58 0z'), PLUM],
    line('M32 3v9', PLUM, 4),
    [path('M25 11h14q12 6 14 20H11q2-14 14-20z'), MUSTARD],
    [path('M17 24h30l1.5 5.3h-33z'), CREAM, 0],
    [oval(24, 45, 5, 6), CREAM, 0], [oval(40, 45, 5, 6), CREAM, 0],
    [dot(25.5, 46, 2.6), PLUM, 0], [dot(38.5, 46, 2.6), PLUM, 0],
  ]),
  rush: sticker([
    line('M4 25h10M2 36h9M6 47h10', TOMATO, 4.5),
    [path('M31 9 55 6q4 0 4 4l1 24q0 3-2 5L41 56q-3 3-6 0L16 37q-3-3 0-6L27 11q2-2 4-2z'), TOMATO],
    [dot(50, 15, 4), CREAM, 2.5],
    line('M45 26 30 44', CREAM, 5), [dot(31, 28, 4.5), 'none', 4, CREAM], [dot(43, 41, 4.5), 'none', 4, CREAM],
  ]),
};

export const GOOD_ICON: Record<GoodId, string> = {
  lamp: sticker([
    [rect(20, 53, 24, 7, 3), PLUM, 2], [dot(32, 47, 8), VIOLET], [oval(32, 36, 6, 5), CREAM],
    [path('M27 7 43 10 54 34 9 26z'), TOMATO], [path('M9 26 54 34 53 39 8 31z'), CREAM, 2.5],
  ]),
  plant: sticker([
    [path('M31 35Q8 36 6 17q19-1 25 18z'), LEAF], [path('M33 35q23 1 25-18-19-1-25 18z'), LEAF], [path('M32 36Q18 19 32 4q14 15 0 32z'), MINT],
    [path('M17 40h30l-4 18q-1 2-3 2H24q-2 0-3-2z'), TOMATO], [rect(13, 34, 38, 8, 3), CORAL],
    [dot(27, 48, 2.3), PLUM, 0], [dot(37, 48, 2.3), PLUM, 0], line('M29.5 52.5q2.5 2.5 5 0', PLUM, 2),
  ]),
  chair: sticker([
    line('M19 42 13 58M45 42l6 16', PLUM, 8), line('M19 42 13 58M45 42l6 16', KRAFT, 3.5),
    [path('M17 40 13 18 14 4 25 13h14L50 4l1 14-4 22z'), VIOLET], [dot(32, 24, 4), CREAM, 2.5],
    [path('M11 41q0-8 21-8t21 8-21 8-21-8z'), MUSTARD],
  ]),
  pillow: sticker([
    [path('M32 9 28 2h8zM32 55l-4 7h8zM9 32l-7-4v8zM55 32l7-4v8z'), VIOLET, 2.5],
    [path('M32 7Q38 18 57 32 38 45 32 57 26 45 7 32 26 18 32 7z'), CORAL],
    [path('M27.8 14.3 49.7 37.2 44.5 41.2 23.4 19.3zM19.4 22.8 40.8 44.4 36.8 49.4 14.3 26.6z'), CREAM, 0],
    [path('M32 7Q38 18 57 32 38 45 32 57 26 45 7 32 26 18 32 7z'), 'none'], [dot(32, 32, 3.5), PLUM, 0],
  ]),
  mug: sticker([
    [path('M44 28h5q11 0 11 10T49 49h-6'), 'none', 9], [path('M44 28h5q11 0 11 10T49 49h-6'), 'none', 4, MINT],
    [path('M8 22h39l-3 33q0 5-5 5H16q-5 0-5-5z'), MINT], [path('M9 32h37l-1 13H10z'), CREAM, 2.5],
    line('M14 41l5-5 5 5 5-5 5 5 6-5', TOMATO, 3.5), [oval(27.5, 22, 19.5, 5), COFFEE],
    line('M22 13q-5-5 0-10M33 13q-5-5 0-10', PLUM, 3),
  ]),
  candle: sticker([
    line('M12 38q0 13 20 13t20-13M32 40v16', PLUM, 6),
    [rect(8, 25, 8, 13, 2), CORAL, 2.5], [rect(28, 19, 8, 21, 2), CREAM, 2.5], [rect(48, 22, 8, 16, 2), MINT, 2.5],
    [path('M12 11q7 7 0 13-7-6 0-13zM32 3q8 8 0 15-8-7 0-15zM52 8q7 7 0 13-7-6 0-13z'), TOMATO, 2.5],
    [path('M18 60q1-6 14-6t14 6z'), VIOLET, 2.5],
  ]),
  clock: sticker([
    line('M20 50l-6 10M44 50l6 10', PLUM, 6), [rect(26, 2, 12, 9, 3), VIOLET, 2.5],
    [dot(32, 31, 24), TOMATO], [dot(32, 31, 17.5), CREAM, 2.5],
    [dot(25.5, 26, 2.8), PLUM, 0], [dot(38.5, 26, 2.8), PLUM, 0],
    line('M32 33 20.5 39M32 33l10 7', PLUM, 4.5), [dot(32, 32, 3.6), CORAL, 2],
    line('M32 16.5v2.5M18 31h1.5M44.5 31H46M32 45v2', TOMATO, 3),
  ]),
  shelf: sticker([
    [path('M9 7 51 4 57 57 15 60z'), KRAFT], [path('M15 12 46 10l1.5 12L16.5 24zM17 29l31-2 1.5 11L18.5 40zM19 45l31-2 1 9L20 54z'), PLUM, 0],
    [path('M18 40l-1-9 5-.4 1 9.3z'), TOMATO, 0], [path('M24 39.6l-1-10 5-.4 1 10z'), MINT, 0], [path('M31 39l3-10 4.5 1.3-3 9.3z'), CREAM, 0], [dot(43, 34, 4), CORAL, 0],
    [path('M33 22.5 32 15l9-.6.2 7.5z'), TOMATO, 0], [dot(36.5, 14, 4.2), MINT, 0], [dot(23, 19, 4), MUSTARD, 0],
    [path('M23 53.5 22 47l12-1 1 7z'), VIOLET, 0], [path('M39 52.5l-.5-4 9-.6.5 4z'), CORAL, 0],
  ]),
};

export const ITEM_NAME: Record<ItemId, string> = {
  coffee: 'KAFFELINE', coffee3: 'KAFFELINE ×3', meatball: 'BULLBERT', pillow: 'KUDDOLF', vacuum: 'SUGRID',
  rug: 'HALKAN', flatpack: 'PLATTAN', bubble: 'BUBBLAN', lamp: 'SLOCKAN', rush: 'REARUSCH',
};

export const ITEM_HINT: Record<ItemId, string> = {
  coffee: 'Kort men rejäl fart', coffee3: 'Tre påtårar, tre ryck', meatball: 'Rullar rakt och studsar', pillow: 'Jagar vagnen framför', vacuum: 'Jagar den som leder',
  rug: 'Hal matta bakom dig', flatpack: 'Bygger hylla bakom dig', bubble: 'Tål en smäll', lamp: 'Släcker för alla andra', rush: 'Osårbar och snabb',
};

export const GOOD_NAME: Record<GoodId, string> = {
  lamp: 'LYSOLINE', plant: 'KRUKBERT', chair: 'SITTULF', pillow: 'KUDDELINA', mug: 'SLURKAN', candle: 'STEARINA', clock: 'TICKBERT', shelf: 'HYLLDA',
};

export const CHAR_NAME: Record<CharId, string> = {
  ella: 'Lilla Ella', johan: 'Morfar Johan', sandra: 'Mamma Sandra', willy: 'Pappa Willy', julia: 'Moster Julia', kikki: 'Mormor Kikki',
  ulla: 'Gammelmormor Ulla', janne: 'Gammelmorfar Janne', freddy: 'Farfar Freddy', lena: 'Farmor Lena',
};
/** Fits on a name tag: used for the computer drivers and for a player who leaves the name empty. */
export const CHAR_SHORT: Record<CharId, string> = {
  ella: 'Ella', johan: 'Johan', sandra: 'Sandra', willy: 'Willy', julia: 'Julia', kikki: 'Kikki', ulla: 'Ulla', janne: 'Janne', freddy: 'Freddy', lena: 'Lena',
};

export const CHAR_BLURB: Record<CharId, string> = {
  ella: 'Minst i vagnen. Bestämmer mest.',
  johan: 'Tomte året om. Kör släde i december.',
  sandra: 'Har en lista. Följer den nästan.',
  willy: 'Behöver ingen manual. Behöver ingen broms.',
  julia: 'Skulle bara titta. Vagnen är full.',
  kikki: 'Bjuder på bulle. Och på omkörning.',
  ulla: 'Har kört vagn längst av alla.',
  janne: 'Kan en genväg. Den är längre.',
  freddy: 'Klädd för stranden. Kör som en våg.',
  lena: 'Värmer upp före starten. Och efter.',
};

export const CHAR_COLOR: Record<CharId, string> = {
  ella: '#FF9EC4', johan: '#D62839', sandra: '#3ED6A8', willy: '#3F8EE8', julia: '#9B6BFF', kikki: '#E0567A', ulla: '#C89B6A', janne: '#2F9E6E', freddy: '#FF8A1F', lena: '#3B1B4A',
};
