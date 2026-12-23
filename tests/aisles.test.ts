import { describe, expect, it } from 'vitest';
import { aisleAt, goodAisles, nextAisle } from '../src/sim/aisles';
import { Track } from '../src/sim/track';
import { TRACKS } from '../src/tracks';

describe.each(TRACKS)('gångarna på $id', def => {
  const t = new Track(def), L = t.length, all = goodAisles(def), at = (i: number) => def.goods[i].u * L, total = L * 3;
  it('stiger längs varvet, och varje vara har sin egen', () => {
    expect(new Set(all).size).toBe(def.goods.length); expect(all).toEqual([...all].sort((a, b) => a - b));
    let last = 1; for (let s = 0; s < L; s++) { const n = aisleAt(t, s); expect(n).toBeGreaterThanOrEqual(last); expect(n).toBeLessThanOrEqual(42); last = n; }
  });
  it('hyllorna intill en vara har varans nummer', () => { def.goods.forEach((_, i) => { for (const d of [-13, -5, 0, 5, 13]) expect(aisleAt(t, at(i) + d)).toBe(all[i]); }); });
  it('listan visar nästa plats som ligger framför', () => {
    for (let slot = 0; slot < 3; slot++) {
      expect(nextAisle(def, L, slot, -5, total)?.aisle).toBe(all[slot]);                       // from the starting grid
      expect(nextAisle(def, L, slot, 0, total)?.aisle).toBe(all[slot]);                        // race.ts counts from the line: what stands among the carts is not the next one
      expect(nextAisle(def, L, slot, at(slot) - 1, total)?.aisle).toBe(all[slot]);
      expect(nextAisle(def, L, slot, at(slot) + 3, total)?.aisle).toBe(all[slot + 3]);         // missed: the other one
      expect(nextAisle(def, L, slot, at(slot + 3) + 3, total)?.aisle).toBe(all[slot]);         // and then round again
      expect(nextAisle(def, L, slot, L + at(slot) + 3, total)?.aisle).toBe(all[slot + 3]);     // the second lap is like the first
    }
  });
  it('hoppar över platsen där listan nyss blev klar, och allt efter målet', () => {
    for (let i = 0; i < 6; i++) {
      expect(nextAisle(def, L, i % 3, at(i), total, i)?.aisle).toBe(all[(i + 3) % 6]);
      expect(nextAisle(def, L, i % 3, at(i) - 20, total, i)?.aisle).toBe(all[i]);
    }
    for (let slot = 0; slot < 3; slot++) expect(nextAisle(def, L, slot, total - L + at(slot + 3) + 3, total)).toBeNull();
  });
});
