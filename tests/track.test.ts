import { describe, expect, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Track } from '../src/sim/track';
import { TRACKS } from '../src/tracks';

const COL: Record<string, string> = { boost: '#f50', ramp: '#06f', slip: '#0cc', slow: '#a50', belt: '#888', post: '#000', mover: '#f0f' };
describe.each(TRACKS)('bana $id', def => {
  const t = new Track(def);
  it('är körbar: lagom lång, inga för snäva kurvor, inga överlapp', () => {
    if (process.env.PLOT) {
      const B = t.bounds, S = t.samples;
      let o = S.map((c, i) => { const e = S[(i + 1) % t.n]; return `<line x1="${c.x}" y1="${-c.z}" x2="${e.x}" y2="${-e.z}" stroke="hsl(${200 + c.y * 15} 50% 75%)" stroke-width="${2 * c.w}"/>`; }).join('');
      for (const f of def.features) { const q = t.pos(f.u * t.length, 'd' in f ? f.d * t.at(f.u * t.length).w : 0); o += `<circle cx="${q.x}" cy="${-q.z}" r="2" fill="${COL[f.kind]}"/>`; }
      for (let k = 0; k < 10; k++) { const q = t.pos(k / 10 * t.length, 0); o += `<text x="${q.x}" y="${-q.z}" font-size="7">.${k}</text>`; }
      mkdirSync('shots', { recursive: true });
      writeFileSync(`shots/${def.id}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="460" viewBox="${B.minX - 15} ${-B.maxZ - 15} ${B.maxX - B.minX + 30} ${B.maxZ - B.minZ + 30}"><rect x="-99" y="-999" width="2000" height="2000" fill="#fff"/>${o}<text x="${B.minX}" y="${-B.minZ + 8}" font-size="9">${def.id} ${t.length.toFixed(0)}m r=${(1 / Math.max(...S.map(c => Math.abs(c.k)))).toFixed(1)}</text></svg>`);
    }
    expect(t.length).toBeGreaterThan(600); expect(t.length).toBeLessThan(1000);
    for (const c of t.samples) expect(1 / Math.max(1e-6, Math.abs(c.k)), `radie vid ${c.x.toFixed(0)},${c.z.toFixed(0)}`).toBeGreaterThan(c.w + Math.max(c.sl, c.sr) + 1);
    for (let i = 0; i < t.n; i += 3) for (let j = i + 60; j < t.n && j < i + t.n - 60; j += 3) {
      const a = t.samples[i], b = t.samples[j], gap = Math.hypot(a.x - b.x, a.z - b.z) - a.w - b.w - Math.max(a.sl, a.sr) - Math.max(b.sl, b.sr);
      if (Math.abs(a.y - b.y) < 4.5) expect(gap, `överlapp ${a.x.toFixed(0)},${a.z.toFixed(0)} / ${b.x.toFixed(0)},${b.z.toFixed(0)}`).toBeGreaterThan(1.5);
    }
  });
  it('har fria varor och paket, och inga hinder på insidan av kurvor', () => {
    const L = t.length, solid = def.features.filter(f => f.kind === 'post' || f.kind === 'mover');
    for (const f of solid) for (const u of def.boxes) expect(Math.abs(t.delta(f.u * L, u * L)), `${f.look} ${f.u} vid paketen ${u}`).toBeGreaterThan(8);
    for (const f of solid) for (const g of def.goods) {
      const w = t.at(g.u * L).w, side = f.kind === 'post' ? Math.abs(f.d - g.d) * w - f.r : 0;
      expect(Math.max(Math.abs(t.delta(f.u * L, g.u * L)) - 6, side - 2.2), `${f.look} ${f.u} vid varan ${g.u}`).toBeGreaterThan(0);
    }
    for (const f of solid) if (f.kind === 'post') expect(f.d * t.at(f.u * L).k, `${f.look} ${f.u} står på insidan`).toBeLessThan(0.016);
  });
  it('projicerar tillbaka till samma (s, d)', () => {
    for (let s = 3; s < t.length; s += 17) for (const d of [-5, 0, 5]) {
      const w = t.pos(s, d), q = t.project(w.x, w.z, Math.round(s / t.step) % t.n);
      expect(Math.abs(t.delta(s, q.s))).toBeLessThan(0.6); expect(Math.abs(q.d - d)).toBeLessThan(0.3);
    }
  });
});
