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
  sofa: sticker([
    line('M14 52v7M50 52v7', PLUM, 6), [rect(11, 14, 42, 26, 7), TOMATO], [rect(14, 33, 18, 13, 3), CREAM, 2.5], [rect(32, 33, 18, 13, 3), CREAM, 2.5],
    [rect(9, 43, 46, 10, 3), TOMATO], [rect(4, 27, 12, 26, 5), CORAL], [rect(48, 27, 12, 26, 5), CORAL], [path('M20 21l11-2 2 11-11 2z'), MINT, 2.5],
  ]),
  bed: sticker([
    line('M9 50v9M55 50v9', PLUM, 6), [rect(8, 7, 48, 30, 5), VIOLET], [rect(13, 20, 18, 13, 5), CREAM, 2.5], [rect(33, 20, 18, 13, 5), CREAM, 2.5],
    [path('M7 34q25-7 50 0v17H7z'), MINT], [path('M7 34q25-7 50 0v6q-25-7-50 0z'), CREAM, 2.5], [rect(5, 48, 54, 7, 2), KRAFT],
  ]),
  table: sticker([
    line('M17 34l-5 25M47 34l5 25M26 36v16M38 36v16', PLUM, 8), line('M17 34l-5 25M47 34l5 25M26 36v16M38 36v16', KRAFT, 3.5),
    [oval(32, 31, 28, 9), MUSTARD], [path('M26 18h13l-2 11h-9z'), MINT, 2.5], [dot(32.5, 12, 8), TOMATO, 2.5],
  ]),
  shelf: sticker([
    [path('M9 7 51 4 57 57 15 60z'), KRAFT], [path('M15 12 46 10l1.5 12L16.5 24zM17 29l31-2 1.5 11L18.5 40zM19 45l31-2 1 9L20 54z'), PLUM, 0],
    [path('M18 40l-1-9 5-.4 1 9.3z'), TOMATO, 0], [path('M24 39.6l-1-10 5-.4 1 10z'), MINT, 0], [path('M31 39l3-10 4.5 1.3-3 9.3z'), CREAM, 0], [dot(43, 34, 4), CORAL, 0],
    [path('M33 22.5 32 15l9-.6.2 7.5z'), TOMATO, 0], [dot(36.5, 14, 4.2), MINT, 0], [dot(23, 19, 4), MUSTARD, 0],
    [path('M23 53.5 22 47l12-1 1 7z'), VIOLET, 0], [path('M39 52.5l-.5-4 9-.6.5 4z'), CORAL, 0],
  ]),
};

/** Our own invented product names. Never real ones. */
export const ITEM_NAME: Record<ItemId, string> = {
  coffee: 'KAFFELINE', coffee3: 'KAFFELINE ×3', meatball: 'BULLBERT', pillow: 'KUDDOLF', vacuum: 'SUGRID',
  rug: 'HALKAN', flatpack: 'PLATTAN', bubble: 'BUBBLAN', lamp: 'SLOCKAN', rush: 'REARUSCH',
};

export const ITEM_HINT: Record<ItemId, string> = {
  coffee: 'Kort men rejäl fart', coffee3: 'Tre påtårar, tre ryck', meatball: 'Rullar rakt och studsar', pillow: 'Jagar vagnen framför', vacuum: 'Jagar den som leder',
  rug: 'Hal matta bakom dig', flatpack: 'Bygger hylla bakom dig', bubble: 'Tål en smäll', lamp: 'Släcker för alla andra', rush: 'Osårbar och snabb',
};

export const GOOD_NAME: Record<GoodId, string> = {
  lamp: 'LYSOLINE', plant: 'KRUKBERT', chair: 'SITTULF', pillow: 'KUDDELINA', sofa: 'SOFFRID', bed: 'SOVARNE', table: 'BORDIS', shelf: 'HYLLDA',
};

/** Types of shopper, no persons. The order is the order of the driver picker. */
export const CHAR_NAME: Record<CharId, string> = {
  rymling: 'Rymlingen', tonaring: 'Tonåringen', projekt: 'Projektledaren', genvag: 'Genvägaren', inredare: 'Inredaren', skruv: 'Skruvmästaren',
  bulle: 'Bulldrottningen', garn: 'Garnligan', kvitto: 'Kvittogubben', semester: 'Semesterfarbrorn', motion: 'Motionären', tomte: 'Tomten (ledig)',
};
/** Fits on a name tag: used for the computer drivers and for a player who leaves the name empty. */
export const CHAR_SHORT: Record<CharId, string> = {
  rymling: 'Rymlingen', tonaring: 'Tonåringen', projekt: 'Projektet', genvag: 'Genvägaren', inredare: 'Inredaren', skruv: 'Skruven',
  bulle: 'Bullan', garn: 'Garnligan', kvitto: 'Kvittot', semester: 'Semestern', motion: 'Motionären', tomte: 'Tomten',
};

/** One line each, at most 45 characters. Every line hints at what that driver is good at. */
export const CHAR_BLURB: Record<CharId, string> = {
  rymling: 'Efterlyst i högtalaren. Smiter över mattor.',
  tonaring: 'Tittar inte upp. Är ändå snabbt i fart igen.',
  projekt: 'Varje avbockad vara ger extra fart.',
  genvag: 'Flygande start. Kartan är upp och ner.',
  inredare: 'Skulle bara titta. Sladdfarten räcker längst.',
  skruv: 'Sladdar rakt fram. Tre skruvar blev över.',
  bulle: 'Snurrar som en kanelbulle, är strax igång.',
  garn: 'Halkar aldrig. Har stickat egna däck.',
  kvitto: 'Krockar utan fartförlust. Har öppet köp.',
  semester: 'Snubblar ibland, men alltid framåt.',
  motion: 'Tar rygg snabbast. Räknar stegen högt.',
  tomte: 'Ledig, men öppnar paket fortast av alla.',
};

export const CHAR_COLOR: Record<CharId, string> = {
  rymling: '#FF9EC4', tonaring: '#A9CF2B', projekt: '#3ED6A8', genvag: '#3F8EE8', inredare: '#9B6BFF', skruv: '#F2B632',
  bulle: '#E0567A', garn: '#C89B6A', kvitto: '#2F9E6E', semester: '#FF8A1F', motion: '#3B1B4A', tomte: '#D62839',
};

// ------------------------------------------------------------------ super tricks: one each, charged by a finished shopping list

/** At most 14 characters. */
export const SUPER_NAME: Record<CharId, string> = {
  rymling: 'BOLLHAV', tonaring: 'NOTISBOMB', projekt: 'NÄSTA PUNKT', genvag: 'RAKT IGENOM', inredare: 'TRE HYLLOR', skruv: 'EGEN RAMP',
  bulle: 'BULLKRAFT', garn: 'GARNHÄRVA', kvitto: 'RETUR!', semester: 'ALLSÅNG', motion: 'STAVGÅNG', tomte: 'JULKLAPPSREGN',
};
/** At most 40 characters. */
export const SUPER_HINT: Record<CharId, string> = {
  rymling: 'Fyller vägen med bollar', tonaring: 'Täcker ledarens skärm med en notis', projekt: 'Hämtar nästa vara på listan', genvag: 'Kör tvärs igenom allting',
  inredare: 'Ställer tre bokhyllor bakom dig', skruv: 'Bygger en ramp och flyger', bulle: 'Sköld och fart av en enda bulle', garn: 'Trasslar in alla bakom dig',
  kvitto: 'Nästa smäll går i retur', semester: 'Alla i närheten vinglar med i sången', motion: 'Spurtar och drar med sig dem bakom', tomte: 'Paket faller från taket',
};

const note = (x: number, y: number, c: string, k = 1): Part[] => place([line('M8 24V4l12-3v19', PLUM, 3.5), [oval(4.5, 24.5, 5, 3.8, -18), c, 2.5], [oval(16.5, 21, 5, 3.8, -18), c, 2.5]], `translate(${x} ${y}) scale(${k})`);
const gift = (x: number, y: number, s: number, c: string, bow: string, rot: number): Part[] => place([
  [path('M12 6Q4-5 1 2t11 4Q20-5 23 2T12 6z'), bow, 2.5], [rect(0, 6, 24, 19, 2), c], [rect(9.5, 6, 5, 19), bow, 0], [rect(0, 6, 24, 19, 2), 'none'],
], `translate(${x} ${y}) rotate(${rot}) scale(${s})`);
const bookcase = (x: number, y: number, c: string): Part[] => place([
  [rect(0, 0, 17, 38, 1.5), c], [rect(3.2, 3.5, 10.6, 8.5), PLUM, 0], [rect(3.2, 14.7, 10.6, 8.5), PLUM, 0], [rect(3.2, 26, 10.6, 8.5), PLUM, 0],
  [rect(4.2, 5.5, 3, 6.5), TOMATO, 0], [rect(8, 4.5, 2.6, 7.5), MINT, 0], [dot(10, 20.5, 2.7), CORAL, 0], [rect(4.2, 28, 2.6, 6.5), CREAM, 0], [rect(7.6, 29, 5, 5.5), VIOLET, 0],
], `translate(${x} ${y})`);

export const SUPER_ICON: Record<CharId, string> = {
  rymling: sticker([ // ball pit
    [dot(22, 15, 8), MINT], [dot(43, 13, 8), TOMATO], [dot(12, 30, 9), VIOLET], [dot(52, 29, 9), MUSTARD], [dot(32, 28, 10), CORAL],
    [path('M5 36h54l-5 21q-1 3-4 3H14q-3 0-4-3z'), CREAM], [dot(21, 47, 5), TOMATO, 0], [dot(33, 50, 5), MINT, 0], [dot(45, 46, 5), VIOLET, 0],
    [oval(19, 12, 2.2, 1.4, -35), CREAM, 0], [oval(40, 10, 2.2, 1.4, -35), CREAM, 0], [oval(29, 24, 2.6, 1.7, -35), CREAM, 0],
  ]),
  tonaring: sticker([ // a phone that has something to say
    [rect(17, 4, 30, 56, 6, -7), PLUM], [rect(20.5, 10, 23, 42, 2, -7), MINT, 0],
    [path('M6 19q0-4 4-4h42q5 0 5 4v13q0 4-5 4H26l-9 8 1-8h-8q-4 0-4-4z'), CREAM], [dot(20, 25.5, 3), TOMATO, 0], [dot(31.5, 25.5, 3), TOMATO, 0], [dot(43, 25.5, 3), TOMATO, 0],
    [dot(55, 14, 7), TOMATO, 2.5], line('M55 10.5v4M55 17.6v.1', CREAM, 2.6),
  ]),
  projekt: sticker([ // the next line, ticked off
    [rect(11, 9, 42, 51, 5), KRAFT], [rect(16, 15, 32, 40, 1.5), CREAM, 2.5], [rect(23, 4, 18, 10, 3), VIOLET],
    line('M32 24h11M32 35h11M32 46h8', PLUM, 3.5), line('M20 23.5l3 3 5-6M20 34.5l3 3 5-6', LEAF, 3.8), [rect(20.5, 43, 6, 6, 1), 'none', 2.5],
  ]),
  genvag: sticker([ // an arrow through the wall
    [rect(23, 4, 19, 56, 2), CORAL], line('M23 18h19M23 46h19M32 4v14M32 46v14', PLUM, 2.5),
    [path('M20 21l6 4 7-6 6 6 7-1-3 8 4 7-8 1-5 6-7-5-8 2 1-8-4-7z'), PLUM, 2],
    [path('M3 27h34v-9l23 14-23 14v-9H3z'), MINT],
  ]),
  inredare: sticker([...bookcase(3.5, 19, KRAFT), ...bookcase(23.5, 13, MUSTARD), ...bookcase(43.5, 19, KRAFT)]),
  skruv: sticker([ // ramp with a hex key
    line('M44 5q12 2 12 15M47 14q-3-7-15-7', TOMATO, 4), [path('M4 56 52 27l8 3v26z'), KRAFT], [path('M4 56 52 27l3 5.5L13 57z'), SAND, 2.5],
    line('M41 56V41M52 56V35', PLUM, 3), line('M11 31V14q0-4 4-4h14', PLUM, 8.5), line('M11 31V14q0-4 4-4h14', CREAM, 3.6),
  ]),
  bulle: sticker([ // cinnamon bun
    line('M15 12q-4-4 0-8M32 9q-4-4 0-8M49 12q-4-4 0-8', CORAL, 3.5),
    [path('M6 38Q6 16 32 16t26 22q0 21-26 21T6 38z'), SAND], line('M14 39q0-15 18-15 17 0 17 13 0 13-16 13-13 0-13-11 0-8 12-8 9 0 9 6 0 5-8 5', COFFEE, 5),
    ...([[20, 25], [44, 26], [27, 34], [53, 41], [40, 52], [17, 50]] as const).map(([x, y]): Part => [rect(x, y, 4, 3.4, 1), '#FFFFFF', 0]),
  ]),
  garn: sticker([ // yarn and needles
    line('M8 6l34 40M56 6 22 46', PLUM, 6), line('M8 6l34 40', MUSTARD, 2.6), line('M56 6 22 46', MINT, 2.6), [dot(8, 6, 4.5), MUSTARD, 2.5], [dot(56, 6, 4.5), MINT, 2.5],
    line('M43 53q9 8 18-1', PLUM, 6), line('M43 53q9 8 18-1', TOMATO, 2.8), [dot(31, 38, 20), TOMATO],
    line('M14 32q16-14 34-2M12 40q18-15 38-3M15 48q16-12 34-3', CORAL, 3), line('M25 20q-8 18 4 37M35 19q12 18 4 37', CREAM, 2.4),
  ]),
  kvitto: sticker([ // receipt on its way back
    [path('M17 5l5 3 5-3 5 3 5-3 5 3 5-3v44l-5 3-5-3-5 3-5-3-5 3-5-3z'), '#FFFFFF'], line('M23 16h18M23 23h12M23 30h15', PLUM, 3), line('M23 38h18', TOMATO, 4),
    line('M8 45q8 15 27 13 16-2 21-15', PLUM, 9), line('M8 45q8 15 27 13 16-2 21-15', MINT, 4.5), [path('M3 50 6 32l15 10z'), MINT],
  ]),
  semester: sticker([ // singing along
    [path('M6 40q0-18 18-18t18 18-18 19S6 58 6 40z'), CORAL], [path('M15 41h20q0 13-10 13t-10-13z'), '#7A1F38', 2.5], [path('M5 25q5-3 11-3 1-8 9-8t9 8q6 0 11 4-20 5-40-1z'), MUSTARD],
    [oval(17, 33, 5, 3.6), PLUM, 0], [oval(31, 33, 5, 3.6), PLUM, 0], line('M17 32h14', PLUM, 2.5), ...note(39, 3, VIOLET, 0.95), ...note(46, 34, TOMATO, 0.72),
  ]),
  motion: sticker([ // striding with poles
    line('M3 22h10M2 32h8M5 42h9', TOMATO, 4), line('M50 19 60 58M27 27 17 58', PLUM, 3.5),
    line('M35 38 26 47l-1 11M36 38l9 8 1 12', PLUM, 8.5), line('M35 38 26 47l-1 11M36 38l9 8 1 12', VIOLET, 4), line('M39 23l11-1M34 24l-7 5', PLUM, 8), line('M39 23l11-1M34 24l-7 5', SAND, 4),
    [path('M31 20q8-4 12 1l-2 18H29z'), '#D6F23A'], line('M30.5 31h11', CREAM, 3), [dot(40, 11, 7.5), SAND], line('M33 9q7-3 14 0', TOMATO, 4),
  ]),
  tomte: sticker([...gift(4, 9, 1, TOMATO, CREAM, -10), ...gift(37, 5, 0.85, MINT, VIOLET, 14), ...gift(19, 33, 1.12, VIOLET, MUSTARD, 4), line('M17 2v3M34 3v7M57 38v7M9 42v8', PLUM, 3)]),
};
