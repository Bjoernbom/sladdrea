import { expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

/** The store and everything in it is invented. Another company's name or product names must not get in. */
const REAL = /\b(IKEA|BILLY|KALLAX|FRAKTA|KLIPPAN|MALM|HEMNES|LACK|EKTORP|TERTIAL|FEJKA|GURLI|LOHALS|HUVUDROLL|FJÄDRAR|PÅTÅR|FÄRGRIK|BLÅHAJ|PAX|BESTÅ|STRANDMON|LÖVBACKEN|DJUNGELSKOG|SMÅLAND|IVAR|RIBBA|TROFAST|FADO|VINTERFINT)\b|(?:0x|#)(?:0058[aA]3|[fF]{2}[dD][bB]00)|chair: 'POÄNG'/;
const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(`${d}/${e.name}`) : /\.(ts|css)$/.test(e.name) ? [`${d}/${e.name}`] : []));
it('bara egna namn i spelet', () => {
  for (const f of [...files('src'), 'index.html']) readFileSync(f, 'utf8').split('\n').forEach((l, i) => expect(REAL.exec(l)?.[0], `${f}:${i + 1}`).toBeUndefined());
});
