import type { ThemeId } from '../shared/types';
import type { Drum, Tone } from './samples';
import { garden } from './tunes/garden';
import { market } from './tunes/market';
import { menu } from './tunes/menu';
import { night } from './tunes/night';
import { parking } from './tunes/parking';
import { playland } from './tunes/playland';
import { restaurant } from './tunes/restaurant';
import { results } from './tunes/results';
import { showroom } from './tunes/showroom';
import { warehouse } from './tunes/warehouse';

/**
 * All tunes are written for this game. A bar is 16 steps (sixteenths) unless the tune says otherwise. Chords split a bar with ",".
 * Melody: "e5:3 -:1 f#5:4 | ..." = note:steps, "-" is a rest, "|" must fall on a bar line.
 * Riff patterns pick chord tones: 1 root, 3, 5, 7 (or 6th), 8 octave, 0 tenth, 2 ninth, a = half step below the next root; "-" holds, "." rests.
 * Hits (comp chords): x = strike, "-" holds. Patterns with "|" alternate bar by bar. Drums: 1-9 = strength.
 * half / fill replace drums in the middle and last bar. hot is laid on top while the tempo is raised (last lap).
 */
export type Wave = 'reed' | 'sub' | 'growl' | 'square' | 'fizz' | 'flute' | 'pad' | 'brass' | 'ep';
export interface Voice { inst: Tone | Wave; vol: number; pan?: number; echo?: number; oct?: number; rel?: number; dual?: number; glide?: number; wobble?: number; cut?: number }
type Beat = Partial<Record<Drum, string>>;
export interface Section { chords: string; lead?: string; lead2?: string; bass?: string; riff?: string; comp?: string; drums: Beat; half?: Beat; fill?: Beat; hot?: { lead2?: string; bass?: string; riff?: string; comp?: string; drums?: Beat } }
export interface Tune {
  bpm: number; gain: number; bar?: number; swing?: [unit: number, first: number]; pump?: number;
  echo?: { steps: number; fb: number; vol: number };
  lead: Voice; lead2?: Voice; bass: Voice; riff?: Voice; comp?: Voice; kit?: Partial<Record<Drum, number>>;
  parts: Record<string, Section>; form: string;
}

export type TuneId = ThemeId | 'menu' | 'results';
export const TUNES: Record<TuneId, Tune> = { menu, showroom, warehouse, restaurant, parking, playland, garden, market, night, results };

// ------------------------------------------------------------------ compiler

export type Part = 'lead' | 'lead2' | 'bass' | 'riff' | 'comp';
/** hot: only while the tempo is raised. */
export type Ev = ({ part: Part; midi: number[]; len: number; vel: number } | { drum: Drum; vel: number }) & { hot?: boolean };
export interface Score { steps: Ev[][]; bars: number }

const PC: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const pcOf = (s: string) => PC[s[0].toLowerCase()] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
export const midiOf = (s: string) => pcOf(s) + 12 * (Number(s.at(-1)) + 1);

const QUAL: Record<string, number[]> = { // root, 3, 5, 7/6, 9
  '': [0, 4, 7, 12, 14], m: [0, 3, 7, 12, 14], maj7: [0, 4, 7, 11, 14], m7: [0, 3, 7, 10, 14], '7': [0, 4, 7, 10, 14], '9': [0, 4, 7, 10, 14], '13': [0, 4, 9, 10, 14],
  m9: [0, 3, 7, 10, 14], '6': [0, 4, 7, 9, 14], m6: [0, 3, 7, 9, 14], dim7: [0, 3, 6, 9, 12], sus4: [0, 5, 7, 12, 14], m7b5: [0, 3, 6, 10, 12],
};
export interface Chord { root: number; iv: number[] }
export function chord(name: string): Chord {
  const m = /^([A-G][#b]?)(.*)$/.exec(name)!, iv = QUAL[m[2]];
  if (!iv) throw new Error(`chord ${name}`);
  return { root: ((pcOf(m[1]) % 12) + 12) % 12, iv };
}
export const chordsOf = (s: Section) => s.chords.split('|').map(b => b.split(',').map(chord));

/** Close voicing around middle C: the tones that matter, folded into f3..e4. */
function voicing(c: Chord): number[] {
  const iv = c.iv[3] === 12 ? [0, c.iv[1], c.iv[2]] : [c.iv[1], c.iv[2], c.iv[3], ...(c.iv[4] === 14 ? [] : [0])];
  return iv.map(i => 53 + (((c.root + i - 5) % 12) + 12) % 12).sort((a, b) => a - b);
}

export function parseLine(line: string, bar = 16) {
  const out: { midi: number | null; len: number }[] = [];
  let pos = 0;
  for (const tok of line.trim().split(/\s+/)) {
    if (tok === '|') { if (pos % bar) throw new Error(`bar line at step ${pos}: ${line}`); continue; }
    const [n, l] = tok.split(':');
    out.push({ midi: n === '-' ? null : midiOf(n), len: Number(l) });
    pos += Number(l);
  }
  return out;
}

export function compile(t: Tune): Score {
  const steps: Ev[][] = [], B = t.bar ?? 16, half = B / 2, beat = B / 4;
  const secs = [...t.form].map(k => t.parts[k]);
  secs.forEach((sec, si) => {
    const base = steps.length, bars = chordsOf(sec), n = bars.length;
    for (let i = 0; i < n * B; i++) steps.push([]);
    const at = (bar: number, st: number) => { const b = bars[bar]; return b[Math.floor(st * b.length / B)]; };
    const nextRoot = (bar: number) => bar + 1 < n ? bars[bar + 1][0].root : chordsOf(secs[(si + 1) % secs.length])[0][0].root;
    const line = (part: 'lead' | 'lead2', src: string | undefined, hot?: true) => {
      const v = t[part];
      if (!src || !v) return;
      let pos = 0;
      for (const { midi, len } of parseLine(src, B)) {
        if (midi !== null) steps[base + pos].push({ part, midi: [midi + 12 * (v.oct ?? 0)], len, vel: pos % half === 0 ? 1 : pos % beat === 0 ? 0.92 : 0.82, hot });
        pos += len;
      }
      if (pos !== n * B) throw new Error(`${part}: ${pos} steps, expected ${n * B} (${sec.chords})`);
    };
    const pattern = (part: 'bass' | 'riff' | 'comp', src: string | undefined, hot?: true) => {
      const pat = src?.split('|'), v = t[part];
      if (!pat || !v) return;
      for (let bar = 0; bar < n; bar++) {
        const p = pat[bar % pat.length];
        if (p.length !== B) throw new Error(`${part} pattern ${p}`);
        for (let st = 0; st < B; st++) {
          const ch = p[st];
          if (ch === '.' || ch === '-') continue;
          let len = 1;
          while (st + len < B && p[st + len] === '-') len++;
          const c = at(bar, st), lo = part === 'bass' ? 28 : 36, root = lo + (((c.root - lo) % 12) + 12) % 12, vel = st % beat === 0 ? 1 : 0.8;
          let midi: number[];
          if (part === 'comp') midi = voicing(c);
          else if (ch === 'a') { const nr = lo + (((nextRoot(bar) - lo) % 12) + 12) % 12; midi = [nr > lo ? nr - 1 : nr + 11]; }
          else midi = [root + ({ '1': 0, '3': c.iv[1], '5': c.iv[2], '7': c.iv[3], '8': 12, '0': 12 + c.iv[1], '2': 14 } as Record<string, number>)[ch]];
          steps[base + bar * B + st].push({ part, midi: midi.map(m => m + 12 * (v.oct ?? 0)), len, vel, hot });
        }
      }
    };
    const beats = (bar: number, set: Beat | undefined, hot?: true) => {
      for (const [d, pats] of Object.entries(set ?? {})) {
        const all = pats!.split('|'), p = all[bar % all.length];
        if (p.length !== B) throw new Error(`${d} pattern ${p}`);
        for (let st = 0; st < B; st++) if (p[st] !== '.') steps[base + bar * B + st].push({ drum: d as Drum, vel: Number(p[st]) / 9, hot });
      }
    };
    line('lead', sec.lead); line('lead2', sec.lead2); line('lead2', sec.hot?.lead2, true);
    for (const part of ['bass', 'riff', 'comp'] as const) { pattern(part, sec[part]); pattern(part, sec.hot?.[part], true); }
    for (let bar = 0; bar < n; bar++) {
      beats(bar, bar === n - 1 && sec.fill ? { ...sec.drums, ...sec.fill } : bar === n / 2 - 1 && sec.half ? { ...sec.drums, ...sec.half } : sec.drums);
      beats(bar, sec.hot?.drums, true);
    }
  });
  return { steps, bars: steps.length / B };
}
