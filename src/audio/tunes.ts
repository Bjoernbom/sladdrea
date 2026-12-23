import type { ThemeId } from '../shared/types';
import type { Drum, Tone } from './samples';
import { garden } from './tunes/garden';
import { market } from './tunes/market';
import { night } from './tunes/night';

/**
 * All tunes are written for this game. A bar is 16 steps (sixteenths).
 * Melody: "e5:3 -:1 f#5:4" = note:steps, "-" is a rest.
 * Riff patterns pick chord tones: 1 root, 3, 5, 7 (or 6th), 8 octave, 0 tenth, 2 ninth, a = half step below the next root; "-" holds, "." rests.
 * Hits (comp chords): x = strike, "-" holds. Patterns with "|" alternate bar by bar. Drums: 1-9 = strength.
 */
export type Wave = 'reed' | 'sub' | 'growl' | 'square' | 'fizz' | 'flute' | 'pad' | 'brass' | 'ep';
export interface Voice { inst: Tone | Wave; vol: number; pan?: number; echo?: number; oct?: number; rel?: number; dual?: number; glide?: number; wobble?: number; cut?: number }
export interface Section { chords: string; lead?: string; lead2?: string; bass?: string; riff?: string; comp?: string; drums: Partial<Record<Drum, string>>; fill?: Partial<Record<Drum, string>> }
export interface Tune {
  bpm: number; gain: number; swing?: [unit: number, first: number]; pump?: number;
  echo?: { steps: number; fb: number; vol: number };
  lead: Voice; lead2?: Voice; bass: Voice; riff?: Voice; comp?: Voice; kit?: Partial<Record<Drum, number>>;
  parts: Record<string, Section>; form: string;
}

// ------------------------------------------------------------------ menu: "Gratis pepparkaka i entrén"
const menuDrums = { brush: '4...7.3.4...7.3.', kick: '6.........4.....', hat: '..3...4...3...4.' };
const menuA = `-:2 g4:2 bb4:2 d5:4 c5:2 bb4:4  g4:6 f4:2 g4:8  -:2 ab4:2 c5:2 eb5:4 d5:2 c5:4  eb5:6 f5:2 b4:8
  -:2 bb4:2 d5:2 f5:4 d5:2 bb4:4  e5:6 d5:2 c5:4 bb4:4`;
const menu: Tune = {
  bpm: 108, gain: 1, swing: [2, 0.61], echo: { steps: 6, fb: 0.25, vol: 0.5 },
  lead: { inst: 'vibes', vol: 0.5, pan: 0.15, echo: 0.3 }, lead2: { inst: 'flute', vol: 0.17, pan: -0.25, echo: 0.35, wobble: 8 },
  bass: { inst: 'sub', vol: 0.4, rel: 0.05 }, comp: { inst: 'ep', vol: 0.12, pan: -0.15, rel: 0.12 }, riff: { inst: 'nylon', vol: 0.26, pan: 0.4, oct: 1 },
  kit: { brush: 0.36, kick: 0.45, hat: 0.22, rim: 0.2 },
  parts: {
    A: { chords: 'Ebmaj7|Ebmaj7|Abmaj7|Db9|Gm7|C7|Fm9|Bb7', lead: menuA + ' ab4:4 c5:4 eb5:4 g5:4  f5:6 d5:2 ab4:4 bb4:4', bass: '1---..5-8---5-a-|1---..5-3---5-a-', comp: '......x-....x---|..x-..x-......x-', drums: menuDrums },
    C: { chords: 'Ebmaj7|Ebmaj7|Abmaj7|Db9|Gm7|C7|Fm9,Bb7|Eb6', lead: menuA + ' c5:2 ab4:2 c5:2 eb5:2 d5:4 c5:4  bb4:4 g4:4 eb4:8', bass: '1---..5-8---5-a-|1---..5-3---5-a-', comp: '......x-....x---|..x-..x-......x-', riff: '................|........5.8.3.0.', drums: { ...menuDrums, rim: '....5.......5...' } },
    B: { chords: 'Abmaj7|Abm6|Gm7|C7|Fm7|Bb7|Ebmaj7|Fm7,Bb7',
      lead2: `c5:8 eb5:4 g5:4  f5:6 eb5:2 b4:8  d5:8 f5:4 bb5:4  g5:6 e5:2 bb4:8
        ab5:4 g5:2 f5:2 eb5:4 c5:4  d5:4 eb5:2 f5:2 ab5:4 f5:4  g5:12 -:4  -:2 ab4:2 c5:2 f5:2 d5:2 bb4:2 ab4:2 f4:2`,
      bass: '1-----5-8-----a-', comp: '..x---..x-....x-', riff: '1.5.8.0.8.5.3.5.', drums: { brush: '3.3.7.3.3.3.7.3.', kick: '6.....3...4.....', rim: '..4...4.....4...' } },
  }, form: 'ACBC',
};

// ------------------------------------------------------------------ showroom: "Pilen pekar åt soffan"
const bossa = { surdo: '3...8.....3.8...', kick: '8.....5.8.....5.', shaker: '7353735373537353', rim: '7..7..7...7..7..|..7...7..7..7...' };
const showA = `a4:3 a4:1 b4:2 a4:3 f#5:3 e5:2 d5:2  -:2 d5:2 b4:3 g#4:3 b4:6  g4:3 g4:1 b4:2 d5:3 g5:3 f#5:2 e5:2  -:2 f#5:2 c#5:3 b4:3 a4:6`;
const showroom: Tune = {
  bpm: 126, gain: 1, swing: [1, 0.53], echo: { steps: 3, fb: 0.22, vol: 0.4 },
  lead: { inst: 'marimba', vol: 0.55, pan: 0.1, echo: 0.25 }, lead2: { inst: 'flute', vol: 0.15, pan: -0.2, echo: 0.3, wobble: 10, glide: 0.03 },
  bass: { inst: 'sub', vol: 0.4, rel: 0.04 }, comp: { inst: 'nylon', vol: 0.17, pan: -0.35 }, riff: { inst: 'ep', vol: 0.1, pan: 0.45, oct: 2, echo: 0.3 },
  kit: { surdo: 0.4, kick: 0.45, shaker: 0.13, rim: 0.2, conga: 0.22, crash: 0.15, snare: 0.22, clap: 0.2 },
  parts: {
    A: { chords: 'Dmaj7|Fdim7|Em7|A13|Dmaj7|D9|Gmaj7|Gm6', lead: showA + ` a4:3 a4:1 b4:2 a4:3 f#5:3 a5:4  -:2 e5:2 c5:3 a4:3 f#5:6  g5:3 f#5:3 d5:2 b4:3 d5:3 b4:2  bb4:3 d5:3 e5:2 g5:8`,
      bass: '1--.5.8-1--.5.a-|1--.5.5-8--.5.a-', comp: 'x-.x-.x-..x-.x-.|..x-.x-.x-.x-.x-', drums: { ...bossa, crash: '9...............|................|................|................' }, fill: { conga: '......7.5.7.7579' } },
    C: { chords: 'Dmaj7|Fdim7|Em7|A13|F#m7|B7|Em7,A7|D6', lead: showA + ` a5:3 e5:3 c#5:2 e5:3 c#5:3 a4:2  d#5:3 f#5:3 a5:2 f#5:8  g5:2 e5:2 b4:2 d5:2 c#5:3 e5:3 g4:2  f#4:2 a4:2 b4:2 d5:4 -:6`,
      lead2: '-:16 -:12 f5:4  e5:16  c#5:12 -:4  e5:16  f#5:8 d#5:8  g5:8 e5:8  a5:10 -:6', bass: '1--.5.8-1--.5.a-|1--.5.5-8--.5.a-', comp: 'x-.x-.x-..x-.x-.|..x-.x-.x-.x-.x-', riff: '5.8.0.8.5.8.0.8.', drums: { ...bossa, conga: '..5...7...5..75.' }, fill: { snare: '........5.5.7579' } },
    B: { chords: 'Bm7|E9|Bm7|E9|Gmaj7|F#7|Em9|A7',
      lead2: `f#5:6 d5:2 b4:4 d5:4  e5:3 d5:3 g#4:6 -:4  f#5:3 f#5:3 a5:2 f#5:4 d5:4  b4:2 d5:2 e5:2 g#5:6 -:4
        b5:6 a5:2 f#5:4 d5:4  e5:3 c#5:3 a#4:6 -:4  g4:2 b4:2 d5:2 f#5:4 e5:2 d5:4  c#5:2 e5:2 g5:2 b5:2 a5:4 -:4`,
      lead: `-:16 -:12 g#5:2 b5:2  -:16 -:12 b5:2 g#5:2  -:16 -:12 a#5:2 c#6:2  -:16 -:12 a5:1 g5:1 e5:1 c#5:1`,
      bass: '1--.1-5-8--.5-a-', comp: 'x---..x-..x-..x-', riff: '........7.5.3.5.', drums: { ...bossa, clap: '....6.......6...' }, fill: { conga: '....7.5.7.7.7579' } },
  }, form: 'ACBC',
};

// ------------------------------------------------------------------ warehouse: "Gång 42, fack 9"
const four = { boom: '9...9...9...9...', open: '..6...6...6...6.', hat: '6.3.6.3.6.3.6.33', clap: '....8.......8...' };
const wareA = `e4:2 -:1 e4:1 g4:2 b4:2 -:2 a4:2 g4:2 d5:2  b4:6 -:2 e4:2 g4:2 a4:2 b4:2  c5:2 -:1 c5:1 g4:2 e5:2 -:2 d5:2 c5:2 g4:2  a4:6 -:2 f#4:2 a4:2 d5:2 f#5:2
  e5:2 -:1 e5:1 d5:2 b4:2 -:2 a4:2 b4:2 g4:2  d5:6 -:2 b4:2 d5:2 g5:2 d5:2  e5:3 c5:3 a4:2 c5:3 e5:3 a5:2  f#5:4 d#5:4 b4:4 a4:4`;
const warehouse: Tune = {
  bpm: 140, gain: 1, pump: 0.55, echo: { steps: 3, fb: 0.35, vol: 0.45 },
  lead: { inst: 'square', vol: 0.17, pan: 0.05, echo: 0.3, dual: 9, cut: 3400 }, lead2: { inst: 'fizz', vol: 0.15, pan: -0.1, echo: 0.4, dual: 14, glide: 0.04, cut: 4200, wobble: 9 },
  bass: { inst: 'growl', vol: 0.44, rel: 0.02, cut: 900 }, riff: { inst: 'fizz', vol: 0.15, pan: 0.4, oct: 2, echo: 0.35, rel: 0.02, cut: 2800 }, comp: { inst: 'pad', vol: 0.075, pan: -0.3, rel: 0.15 },
  kit: { boom: 0.55, open: 0.15, hat: 0.12, clap: 0.3, clang: 0.22, chain: 0.13, crash: 0.2, snare: 0.28 },
  parts: {
    I: { chords: 'Em|Em|C|D', bass: '1.11.81.1.11.815', riff: '1.5.8...1.5.0...', drums: { boom: four.boom, hat: four.hat, clang: '...7..5.........|......7......5..', chain: '........6.......' }, fill: { snare: '5.5.5.5.55557799' } },
    A: { chords: 'Em|Em|C|D|Em|G|Am|B7', lead: wareA, bass: '1.11.81.1.11.815', drums: { ...four, clang: '...6............|......6..5......', crash: '9...............|................|................|................' }, fill: { snare: '........5.5.7799' } },
    C: { chords: 'Em|Em|C|D|Em|G|Am|B7', lead: wareA, bass: '1.11.81.1.11.815', riff: '8.5.8.0.8.5.3.5.', comp: 'x-------x-------', drums: { ...four, clang: '...6......7.....|......6..5....5.', chain: '..........6...6.' }, fill: { snare: '....5...5.5.7799' } },
    B: { chords: 'Cmaj7|D|Bm|Em|C|D|B7|B7', lead2: `g5:6 e5:2 g4:8  f#5:6 d5:2 a4:8  d5:3 f#5:3 b5:2 a5:4 f#5:4  g5:3 f#5:3 e5:2 b4:8  e5:3 e5:3 g5:2 e5:4 c5:4  f#5:3 f#5:3 a5:2 f#5:4 d5:4
        d#5:2 f#5:2 a5:2 b5:4 a5:2 f#5:2 d#5:2  b4:2 b4:2 -:2 b4:2 d#5:2 f#5:2 a5:2 b5:2`, bass: '1..1..1...1..8..', riff: '1358013580135803', comp: 'x---------------', drums: { boom: '9.....9...9.....', clap: four.clap, hat: '6363636363636363', clang: '..............5.|7...............' }, fill: { boom: '9...9...9.9.9999', snare: '4444555566778899' } },
  }, form: 'IACBC',
};

// ------------------------------------------------------------------ restaurant: "Fri påfyllning av brunsås"
const polka = { kick: '8...7...8...7...', snare: '..5...5...5...55', wood: '7.......7.4.....' };
const restA = `d5:2 b4:2 d5:2 g5:2 f#5:1 g5:1 f#5:2 d5:4  e5:2 d5:2 b4:2 g#4:2 b4:4 d5:4  c5:2 a4:2 c5:2 e5:2 d#5:1 e5:1 a5:2 e5:4  f#5:2 e5:2 c5:2 a4:2 d5:4 -:4
  g5:3 f#5:1 g5:2 b5:2 a5:2 g5:2 d5:4  eb5:3 d5:1 eb5:2 g5:2 eb5:2 c5:2 g4:4  b4:2 d5:2 g5:2 d5:2 c5:2 a4:2 f#4:2 a4:2  g4:2 b4:2 g4:2 -:2 g5:2 -:6`;
const restaurant: Tune = {
  bpm: 134, gain: 1, swing: [2, 0.545], echo: { steps: 2, fb: 0.12, vol: 0.25 },
  lead: { inst: 'reed', vol: 0.17, pan: 0.12, dual: 13, wobble: 17, echo: 0.2, cut: 4200 }, lead2: { inst: 'toy', vol: 0.3, pan: -0.35, oct: 1 },
  bass: { inst: 'brass', vol: 0.4, rel: 0.05, cut: 700, wobble: 9 }, comp: { inst: 'reed', vol: 0.075, pan: -0.25, rel: 0.03, dual: 9 }, riff: { inst: 'piano', vol: 0.32, pan: 0.45, oct: 1 },
  kit: { kick: 0.45, snare: 0.16, wood: 0.16, clink: 0.14, crash: 0.16, clap: 0.25, tom: 0.3 },
  parts: {
    A: { chords: 'G|E7|Am|D7|G|Cm|G,D7|G', lead: restA, bass: '1-..5-..1-..5-a-', comp: '..x-..x-..x-..x-', drums: { ...polka, clink: '................|............7...' }, fill: { snare: '..5...5.7.7.7...', clink: '........7..75...' } },
    C: { chords: 'G|E7|Am|D7|G|Cm|G,D7|G', lead: restA, lead2: restA, bass: '1-..5-..8-..5-a-', comp: '..x-..x-..x-..x-', riff: '..8.0.8...8.0.8.', drums: { ...polka, clap: '..5...5...5...5.', clink: '......5.........' }, fill: { tom: '........7.5.8...', snare: '..5...5.7.7.7...' } },
    B: { chords: 'Em|B7|Em|B7|C|G|A7|D7', lead: `e5:1 f#5:1 g5:2 e5:2 b4:2 g5:4 e5:4  d#5:1 e5:1 f#5:2 d#5:2 b4:2 a4:4 b4:4  e5:1 f#5:1 g5:2 b5:2 g5:2 e5:4 g5:4  a5:2 f#5:2 d#5:2 f#5:2 b4:4 -:4
        g5:3 e5:1 c5:2 e5:2 g5:2 a5:2 g5:4  d5:3 b4:1 g4:2 b4:2 d5:2 e5:2 d5:4  c#5:2 e5:2 a5:2 g5:2 e5:2 c#5:2 a4:2 c#5:2  d5:2 -:2 d5:2 -:2 d5:1 e5:1 f#5:1 a5:1 c6:2 -:2`,
      bass: '1---5---1---5-a-', comp: '..x-..x-..x-..x-', riff: '........8.5.3.5.|........0.8.5.8.', drums: { kick: '8.......8.......', snare: '..4.5.4...4.5.45', clink: '7.......5.......', crash: '7...............|................|................|................' }, fill: { snare: '7...7...55555579', tom: '7...7...........' } },
  }, form: 'ACBC',
};

// ------------------------------------------------------------------ parking: "Bilen stod på rad F"
const ice = { boom: '9.....5.9.......|9.....5...9.....', snare: '....8.......8...', hat: '6.4.6.4.6.4.6.44', frost: '5.3.7.3.5.3.7.3.' };
const parkA = `e5:4 c5:2 a4:4 g4:2 a4:4  b4:4 d5:2 e5:6 -:4  e5:2 g5:4 e5:2 d5:2 c5:2 a4:4  b4:6 g4:2 b4:4 d5:4  c5:4 e5:2 a5:4 g5:2 e5:4  g5:6 e5:2 d5:4 c5:4  d5:2 f5:4 a5:2 c6:4 a5:4  b5:4 a5:4 g#5:4 e5:4`;
const parking: Tune = {
  bpm: 132, gain: 1, pump: 0.25, echo: { steps: 3, fb: 0.42, vol: 0.55 },
  lead: { inst: 'fizz', vol: 0.14, pan: -0.05, echo: 0.4, dual: 11, glide: 0.05, wobble: 10, cut: 3000 }, lead2: { inst: 'bell', vol: 0.27, pan: 0.25, echo: 0.45 },
  bass: { inst: 'growl', vol: 0.4, rel: 0.03, cut: 620 }, riff: { inst: 'bell', vol: 0.13, pan: 0.45, oct: 2, echo: 0.45 }, comp: { inst: 'pad', vol: 0.065, pan: -0.2, rel: 0.3 },
  kit: { boom: 0.5, snare: 0.3, hat: 0.1, frost: 0.17, crash: 0.18, tom: 0.3, open: 0.12 },
  parts: {
    I: { chords: 'Fmaj7|G6|Am7|Em7', riff: '1..5..0.8..5..3.', bass: '1---------------', comp: 'x---------------', drums: { frost: ice.frost, boom: '9.......9.......' }, fill: { tom: '........7.7.5.79', snare: '............5579' } },
    A: { chords: 'Fmaj7|G6|Am7|Em7|Fmaj7|C|Dm7|Esus4,E7', lead: parkA, bass: '1.11.11.1.11.1.a', riff: '5..8..0...5.8...', comp: 'x---------------', drums: { ...ice, crash: '8...............|................|................|................' }, fill: { snare: '....8...5.5.7579' } },
    B: { chords: 'Dm9|Am|Dm9|Am|Bbmaj7|F|G|E7', lead2: `a5:3 f5:3 d5:2 e5:8  c5:3 e5:3 a5:2 e5:8  a5:3 c6:3 a5:2 f5:4 e5:4  e5:6 d5:2 c5:4 a4:4  d5:3 f5:3 a5:2 d5:4 f5:4  c5:3 f5:3 a5:2 c6:8  b5:3 g5:3 d5:2 b4:4 d5:4  g#4:2 b4:2 d5:2 e5:2 g#5:4 b5:4`,
      bass: '1...1...8...1.5.', comp: 'x-------x-------', riff: '................|........1.5.8.0.', drums: { boom: '9...9...9...9...', open: '..5...5...5...5.', clap: '....6.......6...', frost: '7.3.5.3.7.3.5.3.' }, fill: { snare: '4.4.5.5.66667799' } },
    C: { chords: 'Fmaj7|G6|Am7|Em7|Fmaj7|C|Dm7|Esus4,E7', lead: parkA, lead2: '-:12 c6:2 a5:2  -:12 d6:2 b5:2  -:12 c6:2 e6:2  -:12 g5:2 b5:2  -:12 c6:2 a5:2  -:12 e6:2 c6:2  -:12 f6:2 d6:2  -:16', bass: '1.81.18.1.81.18a', riff: '1..5..8...5.0...', comp: 'x-------x-------', drums: { ...ice, open: '..5...5...5...5.' }, fill: { snare: '....8...5.5.7579' } },
  }, form: 'IABC',
};

// ------------------------------------------------------------------ playland: "Lilla Kalle väntar i kassan"
const hyper = { boom: '9...9...9...9...', clap: '....8.......8...', hat: '3.7.3.7.3.7.3.77', pop: '......5....5....|..5.......5..5..' };
const playA = `c#5:2 a5:2 f#5:2 -:1 f#5:1 e5:2 f#5:2 a5:2 c#6:2  b5:2 g#5:2 -:2 e5:2 g#5:2 b5:2 g#5:4  g#5:2 e5:2 c#5:2 -:1 c#5:1 e5:2 g#5:2 b5:2 e5:2  a5:2 c#6:2 -:2 a5:2 f#5:4 -:4
  c#5:2 a5:2 f#5:2 -:1 f#5:1 a5:2 d6:2 c#6:2 a5:2  b5:2 e6:2 -:2 b5:2 g#5:2 f#5:2 e5:4  a5:1 -:1 a5:1 -:1 c#6:2 e6:4 c#6:2 a5:4  g#5:2 b5:2 -:2 f5:2 g#5:2 c#6:2 b5:4`;
const playland: Tune = {
  bpm: 162, gain: 1, pump: 0.6, echo: { steps: 3, fb: 0.28, vol: 0.4 },
  lead: { inst: 'toy', vol: 0.56, pan: 0.05, echo: 0.25 }, lead2: { inst: 'square', vol: 0.11, pan: -0.1, echo: 0.35, dual: 12, glide: 0.025, wobble: 14, cut: 5200 },
  bass: { inst: 'growl', vol: 0.42, rel: 0.02, cut: 1100 }, comp: { inst: 'fizz', vol: 0.065, pan: -0.2, rel: 0.03, dual: 16, cut: 5000 }, riff: { inst: 'square', vol: 0.085, pan: 0.45, oct: 2, echo: 0.3, rel: 0.01, cut: 4500 },
  kit: { boom: 0.55, clap: 0.32, hat: 0.13, pop: 0.2, crash: 0.18, snare: 0.28 },
  parts: {
    A: { chords: 'Dmaj7|E|C#m7|F#m7|Dmaj7|E|A|C#7', lead: playA, bass: '..1...1...1...15', comp: '..x-..x-..x-..x-', drums: { ...hyper, crash: '9...............|................|................|................' }, fill: { snare: '........5.5.7799' } },
    C: { chords: 'Dmaj7|E|C#m7|F#m7|Dmaj7|E|A|C#7', lead: playA, lead2: playA, bass: '..1..81...1..815', comp: '..x-..x-..x-..x-', riff: '1580158015801580', drums: hyper, fill: { snare: '....5...5.5.7799', pop: '5.5.5.5.7.7.7777' } },
    B: { chords: 'F#m7|Bm7|E7|Amaj7|Dmaj7|Bm7|E7|E7', lead2: `a5:4 c#6:4 e6:4 c#6:4  d6:3 c#6:3 b5:2 f#5:8  g#5:4 b5:4 d6:4 b5:4  c#6:3 b5:3 a5:2 e5:8  f#5:2 a5:2 c#6:2 d6:2 c#6:2 a5:2 f#5:4  d6:2 b5:2 f#5:2 b5:2 d6:2 e6:2 d6:4  e6:3 d6:3 b5:2 g#5:3 b5:3 e5:2
        e5:1 g#5:1 b5:1 d6:1 e6:2 -:2 e5:1 g#5:1 b5:1 d6:1 e6:2 -:2`, lead: '-:16 -:8 f#6:2 d6:2 b5:4  -:16 -:8 e6:2 c#6:2 a5:4  -:16 -:16 -:16 -:16', bass: '1-----1-..1-----', comp: 'x-----x---x-----', drums: { boom: '9.....8...8.....', clap: '........9.......', hat: '3535353535353555', pop: '....5.....5.....' }, fill: { snare: '5...5...55557799', boom: '9...9...9.9.9.9.' } },
  }, form: 'ACBC',
};

// ------------------------------------------------------------------ results: "Kvitto, tack"
const party = { kick: '8.....6.8.......', clap: '....7.......7...', hat: '5.3.5.3.5.3.5.3.', shaker: '3535353535353535' };
const results: Tune = {
  bpm: 116, gain: 1, swing: [1, 0.57], echo: { steps: 4, fb: 0.22, vol: 0.35 },
  lead: { inst: 'brass', vol: 0.2, pan: 0.05, echo: 0.25, dual: 8, cut: 3600 }, lead2: { inst: 'vibes', vol: 0.38, pan: 0.25, echo: 0.3 },
  bass: { inst: 'sub', vol: 0.42, rel: 0.05 }, comp: { inst: 'ep', vol: 0.09, pan: -0.3, rel: 0.06 }, riff: { inst: 'marimba', vol: 0.2, pan: -0.45, oct: 1 },
  kit: { kick: 0.5, clap: 0.36, hat: 0.18, shaker: 0.18, crash: 0.18, snare: 0.25 },
  parts: {
    A: { chords: 'Bb|Gm7|Eb|F|Bbmaj7|D7|Ebmaj7|F7', lead: `bb4:2 d5:2 f5:4 d5:2 f5:2 g5:4  f5:6 d5:2 bb4:4 -:4  g4:2 bb4:2 eb5:4 d5:2 eb5:2 g5:4  f5:4 c5:4 a4:4 -:4  bb4:2 d5:2 f5:4 bb5:4 a5:4  f#5:6 a5:2 c5:4 d5:4  g5:3 f5:3 eb5:2 g5:4 bb5:4  a5:4 g5:2 f5:2 eb5:2 c5:2 a4:4`,
      bass: '1--.1.5-8--.5.a-', comp: '..x-..x...x-..x.', riff: '................|........8.5.3.5.', drums: { ...party, crash: '8...............|................|................|................' }, fill: { snare: '........5.5.7579' } },
    B: { chords: 'Ebmaj7|Ebm6|Dm7|Gm7|Cm7|F7|Bb|Eb,F', lead2: `g5:8 bb5:4 g5:4  gb5:8 eb5:4 c5:4  f5:6 a5:2 f5:4 d5:4  d5:6 f5:2 bb4:8  eb5:3 g5:3 bb5:2 g5:4 eb5:4  c5:3 eb5:3 a5:2 g5:4 f5:4  bb5:4 f5:4 d5:4 bb4:4  g4:2 bb4:2 eb5:4 a4:2 c5:2 f5:4`,
      bass: '1-----5-8---5-a-', comp: 'x---..x---..x-..', riff: '1.5.8.0.8.5.8.5.', drums: { kick: '8.....5...6.....', clap: '....6.......6...', shaker: party.shaker }, fill: { snare: '....5...5.5.7579' } },
  }, form: 'AB',
};

export type TuneId = ThemeId | 'menu' | 'results';
export const TUNES: Record<TuneId, Tune> = { menu, showroom, warehouse, restaurant, parking, playland, garden, market, night, results };

// ------------------------------------------------------------------ compiler

export type Part = 'lead' | 'lead2' | 'bass' | 'riff' | 'comp';
export type Ev = { part: Part; midi: number[]; len: number; vel: number } | { drum: Drum; vel: number };
export interface Score { steps: Ev[][]; bars: number }

const PC: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const pcOf = (s: string) => PC[s[0].toLowerCase()] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
export const midiOf = (s: string) => pcOf(s) + 12 * (Number(s.at(-1)) + 1);

const QUAL: Record<string, number[]> = { // root, 3, 5, 7/6, 9
  '': [0, 4, 7, 12, 14], m: [0, 3, 7, 12, 14], maj7: [0, 4, 7, 11, 14], m7: [0, 3, 7, 10, 14], '7': [0, 4, 7, 10, 14], '9': [0, 4, 7, 10, 14], '13': [0, 4, 9, 10, 14],
  m9: [0, 3, 7, 10, 14], '6': [0, 4, 7, 9, 14], m6: [0, 3, 7, 9, 14], dim7: [0, 3, 6, 9, 12], sus4: [0, 5, 7, 12, 14],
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

export function parseLine(line: string) {
  return line.trim().split(/\s+/).map(tok => { const [n, l] = tok.split(':'); return { midi: n === '-' ? null : midiOf(n), len: Number(l) }; });
}

export function compile(t: Tune): Score {
  const steps: Ev[][] = [];
  const secs = [...t.form].map(k => t.parts[k]);
  secs.forEach((sec, si) => {
    const base = steps.length, bars = chordsOf(sec), n = bars.length;
    for (let i = 0; i < n * 16; i++) steps.push([]);
    const at = (bar: number, st: number) => { const b = bars[bar]; return b[b.length > 1 && st >= 8 ? 1 : 0]; };
    const nextRoot = (bar: number) => bar + 1 < n ? bars[bar + 1][0].root : chordsOf(secs[(si + 1) % secs.length])[0][0].root;
    for (const part of ['lead', 'lead2'] as const) {
      const line = sec[part], v = t[part];
      if (!line || !v) continue;
      let pos = 0;
      for (const { midi, len } of parseLine(line)) {
        if (midi !== null) steps[base + pos].push({ part, midi: [midi + 12 * (v.oct ?? 0)], len, vel: pos % 8 === 0 ? 1 : pos % 4 === 0 ? 0.92 : 0.82 });
        pos += len;
      }
      if (pos !== n * 16) throw new Error(`${part}: ${pos} steps, expected ${n * 16} (${sec.chords})`);
    }
    for (const part of ['bass', 'riff', 'comp'] as const) {
      const pat = sec[part]?.split('|'), v = t[part];
      if (!pat || !v) continue;
      for (let bar = 0; bar < n; bar++) {
        const p = pat[bar % pat.length];
        if (p.length !== 16) throw new Error(`${part} pattern ${p}`);
        for (let st = 0; st < 16; st++) {
          const ch = p[st];
          if (ch === '.' || ch === '-') continue;
          let len = 1;
          while (st + len < 16 && p[st + len] === '-') len++;
          const c = at(bar, st), lo = part === 'bass' ? 28 : 36, root = lo + (((c.root - lo) % 12) + 12) % 12, vel = st % 4 === 0 ? 1 : 0.8;
          let midi: number[];
          if (part === 'comp') midi = voicing(c);
          else if (ch === 'a') { const nr = lo + (((nextRoot(bar) - lo) % 12) + 12) % 12; midi = [nr > lo ? nr - 1 : nr + 11]; }
          else midi = [root + ({ '1': 0, '3': c.iv[1], '5': c.iv[2], '7': c.iv[3], '8': 12, '0': 12 + c.iv[1], '2': 14 } as Record<string, number>)[ch]];
          steps[base + bar * 16 + st].push({ part, midi: midi.map(m => m + 12 * (v.oct ?? 0)), len, vel });
        }
      }
    }
    for (let bar = 0; bar < n; bar++) {
      const set = bar === n - 1 && sec.fill ? { ...sec.drums, ...sec.fill } : sec.drums;
      for (const [d, pats] of Object.entries(set)) {
        const all = pats!.split('|'), p = all[bar % all.length];
        if (p.length !== 16) throw new Error(`${d} pattern ${p}`);
        for (let st = 0; st < 16; st++) if (p[st] !== '.') steps[base + bar * 16 + st].push({ drum: d as Drum, vel: Number(p[st]) / 9 });
      }
    }
  });
  return { steps, bars: steps.length / 16 };
}
