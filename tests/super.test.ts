import { expect, it } from 'vitest';
import { addTally, awards, noTally } from '../src/awards';
import { Kart, T } from '../src/sim/kart';
import { Entity, GIFT } from '../src/sim/items';
import { Track } from '../src/sim/track';
import { TRACKS } from '../src/tracks';

const DT = 1 / 60, none = { steer: 0, drift: false, brake: false }, tr = new Track(TRACKS[0]);
const fresh = (c: any = 'projekt') => { const k = new Kart('a', c, tr); k.place(2, 0); k.assist = 1; return k; };
const run = (k: Kart, sec: number, inp = none) => { for (let i = 0; i < sec * 60; i++) k.step(inp, DT, i * DT); };

it('garnet bromsar en stund och släpper sedan', () => {
  const a = fresh(), b = fresh(); run(a, 1.5); run(b, 1.5); expect(b.curse('tangle', 2)).toBe(true); expect(b.spell).toBe('tangle');
  run(a, 1.5); run(b, 1.5); expect(b.speed).toBeLessThan(a.speed * 0.8); run(b, 1); expect(b.spell).toBe(null);
});
it('skydd och rusch stoppar andras trick', () => {
  const k = fresh(); k.shield = true; expect(k.curse('notice', 3)).toBe(false); expect(k.shield).toBe(false); expect(k.noticeT).toBe(0);
  const r = fresh(); r.rush = true; expect(r.curse('wobble', 3)).toBe(false);
});
it('kvittot lämnar tillbaka en träff, bara en', () => {
  const k = fresh('kvitto'); k.receiptT = 10; expect(k.refund()).toBe(true); expect(k.spin).toBe(0); k.immune = 0; expect(k.refund()).toBe(false); expect(k.hit()).toBe(true);
});
it('genvägen går rakt igenom', () => {
  const k = fresh('genvag'); k.ghostT = 5; const x = k.x; k.collide({ x: k.x + 0.5, y: k.y, z: k.z, rush: false, speed: 5 }); expect(k.x).toBe(x); expect(k.hit()).toBe(false);
});
it('rampen ger luft och landning på banan', () => {
  const k = fresh('skruv'); run(k, 1.5); expect(k.launch()).toBe(true); expect(k.launch()).toBe(false); let top = 0;
  for (let i = 0; i < 120; i++) { k.step(none, DT, 0); top = Math.max(top, k.y - tr.ground(k.s, k.d)); } expect(top).toBeGreaterThan(1); expect(k.air).toBe(false); expect(k.speed).toBeGreaterThan(T.vmax * 0.8);
});
it('klappen träffar när den landar men inte medan den faller', () => {
  const p = tr.pos(30, 0), e = new Entity({ id: 'g', type: 'gift', owner: 'b', x: p.x, z: p.z, h: p.h, s: 30, d: 0 }, tr), at = { id: 'a', x: p.x, y: e.y, z: p.z };
  expect(e.touches(at)).toBe(false); while (e.age < GIFT.land + 0.05) e.step(DT, () => undefined); expect(e.touches(at)).toBe(true); expect(e.touches({ ...at, id: 'b' })).toBe(false);
});
it('alla får ett pris, inget pris delas ut två gånger, och det stämmer', () => {
  const sum: any = {}; addTally(sum, { a: { ...noTally(), spin: 5, hits: 1 }, b: { ...noTally(), spin: 3 }, c: noTally() }); addTally(sum, { a: { ...noTally(), spin: 1 }, b: { ...noTally(), wrong: 4.6 } });
  const w = awards(['a', 'b', 'c'], sum); expect(w.map(q => q.id)).toEqual(['a', 'b', 'c']); expect(w[0].title).toBe('Flest krockar'); expect(w[0].why).toContain('6'); expect(w[1].title).toBe('Sämst på att följa pilar');
  const many = awards(['1', '2', '3', '4', '5', '6', '7', '8'], {}); expect(many.length).toBe(8); expect(new Set(many.map(q => q.title)).size).toBe(8);
  const bots = awards(['a'], { a: { ...noTally(), spin: 3 }, bot0: { ...noTally(), spin: 9 } }); expect(bots[0].title).toBe('Karusellpriset'); expect(bots[0].why).toContain('3');
});
it('kvittot gäller även den som kör på i rusch, och genvägen skakar av sig garnet', () => {
  const k = fresh('kvitto'); k.receiptT = 10; expect(k.collide({ x: k.x + 0.5, y: k.y, z: k.z, rush: true, speed: 30 })).toBe(true); expect(k.spin).toBe(0); expect(k.receiptT).toBe(0);
  const g = fresh('genvag'); g.tangleT = 2; g.ghostT = 5; expect(g.spell).toBe('ghost');
});
