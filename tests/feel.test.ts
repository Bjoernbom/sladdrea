import { expect, it } from 'vitest';
import { Track } from '../src/sim/track';
import { TRACKS } from '../src/tracks';
import { PEOPLE, average } from './human';

/** Can people, not bots, drive this? Before the drift was reworked a normal person hit the wall 5.3 times a lap and got 34 % of the drifts right. */
const trs = TRACKS.map(d => new Track(d));
const all = (p: typeof PEOPLE[0]) => { const r = trs.map(t => average(t, p, 5)), m = (k: string) => r.reduce((s, x: any) => s + x[k], 0) / r.length;
  const o = { t: m('t'), wall: m('bumps'), post: m('posts'), off: m('off'), good: m('good') }; console.log(p.name, Object.entries(o).map(([k, v]) => `${k} ${v.toFixed(1)}`).join('  ')); return o; };
it('vanliga människor klarar kurvorna och får till sladdarna', () => {
  const novice = all(PEOPLE[0]), normal = all(PEOPLE[1]), good = all(PEOPLE[2]), plain = all(PEOPLE[3]);
  expect(novice.wall).toBeLessThan(2.5); expect(novice.good).toBeGreaterThan(55);
  expect(normal.wall).toBeLessThan(0.6); expect(normal.good).toBeGreaterThan(75); expect(normal.off).toBeLessThan(4);
  expect(good.t).toBeLessThan(normal.t); expect(normal.t).toBeLessThan(plain.t - 1);   // skill pays, and so does drifting
}, 30000);
it('men vagnen kör inte sig själv', () => {
  const asleep = all({ ...PEOPLE[3], name: 'sover', asleep: true }); expect(asleep.off).toBeGreaterThan(40); expect(asleep.t).toBeGreaterThan(45);
}, 30000);
