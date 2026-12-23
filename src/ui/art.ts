/** Hand drawn inline SVG for the interface. No text, no fonts, all our own shapes. */
const L: Record<string, string> = {
  S: 'M49 17C42 5 12 5 12 24c0 19 38 13 38 33 0 20-34 19-41 4',
  L: 'M11 8v63h36',
  A: 'M7 72 30 9l23 63M17 52h26',
  D: 'M11 9v62h13c36 0 36-62 0-62z',
  R: 'M11 72V9h20c25 0 25 34 0 34H11m20 0 20 29',
  E: 'M47 9H11v62h36M11 40h29',
};
const glyphs = (word: string, at: (i: number) => string) => [...word].map((c, i) => `<path transform="${at(i)}" d="${L[c]}"/>`).join('');
// Each letter slides a little further out of the corner than the one before.
const sladd = glyphs('SLADD', i => `translate(${14 + i * 69} ${26 - i * i * 0.9}) rotate(${-9 + i * 4.5} 30 40)`);
const rea = glyphs('REA', i => `translate(${i * 56} 0) scale(.86)`);

export const LOGO = `<svg viewBox="0 0 400 236" role="img" aria-label="Sladdrea">
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M-6 176C70 128 150 226 250 142M-2 206C78 158 160 254 268 166" stroke="#6A3B80" stroke-width="13" stroke-dasharray="15 9" stroke-linecap="butt"/>
<g stroke="#FF5A36" stroke-width="25" transform="translate(5 9)">${sladd}</g>
<g stroke="#3B1B4A" stroke-width="29">${sladd}</g>
<g stroke="#FFF4E0" stroke-width="20">${sladd}</g>
<path d="M352 84c26 14 26 36 4 50" stroke="#FFF4E0" stroke-width="4"/>
</g>
<g transform="rotate(-7 280 170)">
<path d="M176 126h166l36 32a10 10 0 0 1 0 15l-36 33H176a12 12 0 0 1-12-12v-56a12 12 0 0 1 12-12z" fill="#241030" transform="translate(4 8)"/>
<path fill-rule="evenodd" d="M176 126h166l36 32a10 10 0 0 1 0 15l-36 33H176a12 12 0 0 1-12-12v-56a12 12 0 0 1 12-12zM355 157a9 9 0 1 0 .1 0z" fill="#FF5A36"/>
<g transform="translate(181 132)" fill="none" stroke="#3B1B4A" stroke-width="17" stroke-linecap="round" stroke-linejoin="round">${rea}</g></g></svg>`;

const ic = (d: string, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/>${extra}</svg>`;
export const ICON = {
  pause: ic('M8 5v14M16 5v14'),
  sound: ic('M4 10v4h3l5 4V6L7 10zM16 9c1.6 1.8 1.6 4.2 0 6M19 6c3 3.5 3 8.500 0 12'),
  muted: ic('M4 10v4h3l5 4V6L7 10zM16.500 9.500l5 5M21.500 9.500l-5 5'),
  back: ic('M14 5l-7 7 7 7'),
  share: ic('M12 15V4M7.500 8 12 3.500 16.500 8M5 13v6h14v-6'),
  pen: ic('M5 19l1-4L16 5l3 3L9 18z'),
  tick: ic('M4 13l5 5L20 6'),
  dice: ic('M5 7l7-4 7 4v10l-7 4-7-4zM5 7l7 4 7-4M12 11v10'),
  turn: ic('M7 20V10a5 5 0 0 1 10 0v7M13 14l4 4 4-4'),
};

/** Sale sticker with a wobbly saw edge: the SLADD button. */
export const STICKER = (() => {
  const n = 16, p: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? 43 : 49;
    p.push(`${(50 + Math.sin(a) * r).toFixed(1)} ${(50 - Math.cos(a) * r).toFixed(1)}`);
  }
  return `<svg viewBox="0 0 100 100"><path d="M${p.join('L')}z" fill="currentColor" stroke="currentColor" stroke-width="2.500" stroke-linejoin="round"/><circle cx="50" cy="50" r="37" fill="none" stroke="#3B1B4A" stroke-width="2" stroke-dasharray="5 4"/></svg>`;
})();

export const CART = `<svg viewBox="0 0 120 96" fill="none" stroke="#FFF4E0" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12h14l13 48h60l13-36H25M45 26l5 32M66 26v32M87 26l-5 32M33 60l-4 11h66"/><g class="wheel"><circle cx="40" cy="84" r="7" stroke="#FF5A36" stroke-dasharray="9 5.600"/></g><g class="wheel"><circle cx="86" cy="84" r="7" stroke="#FF5A36" stroke-dasharray="9 5.600"/></g></svg>`;

/** Three arc segments, one per charge level. pathLength 1 makes filling a single dashoffset. */
export const ARC = (() => {
  const pt = (deg: number) => { const a = (deg * Math.PI) / 180; return `${(70 + Math.sin(a) * 58).toFixed(1)} ${(66 - Math.cos(a) * 58).toFixed(1)}`; };
  const seg = [[-78, -31], [-23, 23], [31, 78]].map(([a, b]) => `M${pt(a)}A58 58 0 0 1 ${pt(b)}`);
  return `<svg viewBox="0 0 140 68" fill="none" stroke-linecap="round"><g stroke="#3B1B4A" stroke-width="16">${seg.map(d => `<path d="${d}"/>`).join('')}</g>${seg.map((d, i) => `<path class="fill f${i + 1}" pathLength="1" d="${d}"/>`).join('')}</svg>`;
})();

/** The stub everybody borrows and nobody returns, and the line it draws. */
export const PENCIL = '<svg viewBox="0 0 64 14"><path d="M14 2h42a5 5 0 0 1 5 5 5 5 0 0 1-5 5H14z" fill="#FF5A36" stroke="#241030" stroke-width="2" stroke-linejoin="round"/><path d="M14 2v10L2 7z" fill="#F0CE9E" stroke="#241030" stroke-width="2" stroke-linejoin="round"/><path d="M6.500 5.200 2 7l4.500 1.800z" fill="#241030"/></svg>';
export const STROKE = '<svg viewBox="0 0 100 30" preserveAspectRatio="none" fill="none" stroke="#3B1B4A" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"><path pathLength="1" vector-effect="non-scaling-stroke" d="M2 17 30 12 58 17 97 9 40 20 74 18"/></svg>';
