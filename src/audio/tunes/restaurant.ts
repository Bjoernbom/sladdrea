import type { Tune } from '../tunes';
import { MOTIF, up, upChords } from './motif';

// ------------------------------------------------------------------ restaurant: "Fri påfyllning av brunsås"
// Dance-band swing with accordion. The piano and the accordion fight over the last meatball,
// and of course everything goes up half a step before the end.
const swing = { kick: '8...5...8...5...', snare: '....7.......7..3', hat: '6...6.4.6...6.4.', wood: '..............5.|......5.........' };
const verse = `g5:2 e5:4 d5:2 b4:4 d5:4 | g#5:2 e5:4 d5:2 b4:4 d5:4 | a5:2 e5:4 c5:2 a4:4 c5:4 | a5:2 f#5:4 e5:2 d5:4 c5:4
  | b5:2 g5:4 e5:2 d5:4 b4:4 | c6:2 g5:4 eb5:2 c5:4 a4:4 | b4:2 d5:2 g5:4 f#5:2 e5:2 a4:4 | g5:4 -:2 d5:2 g5:4 -:4`;
const row = 'G|E7|Am7|D7|G|Cm6|G,D7|G6';
const plates = `-:16 | -:8 -:4 e6:2 b5:2 | -:16 | -:8 -:4 a5:2 f#5:2 | -:16 | -:8 -:4 c6:2 g5:2 | -:16 | -:8 -:2 b5:2 d6:2 g5:2`;
const m = up(MOTIF, 7);
const refrain = `${m} | g5:4 d5:2 b4:2 g4:4 -:4 | d#5:2 f#5:4 a5:2 f#5:4 d#5:4 | e5:2 g5:4 b5:2 g5:4 e5:4 | c#5:2 e5:4 g5:2 e5:4 c#5:4 | d5:4 f#5:4 a5:4 c6:4 | a5:2 f#5:2 d5:2 -:2 d5:4 -:4`;
const rowB = 'G,Am7|C,D7|G|B7|Em|A7|D7|D7';
const under = `b4:8 d4:8 | b4:8 g#4:8 | c5:8 e4:8 | f#4:8 a4:8 | b4:8 g4:8 | eb5:8 g4:8 | d4:8 c5:8 | b4:4 -:4 d5:4 -:4`;
export const restaurant: Tune = {
  bpm: 146, gain: 0.95, swing: [2, 0.62], echo: { steps: 2, fb: 0.12, vol: 0.25 },
  lead: { inst: 'reed', vol: 0.205, pan: 0.12, dual: 11, wobble: 15, echo: 0.2, cut: 4000 }, lead2: { inst: 'piano', vol: 0.85, pan: -0.3 },
  bass: { inst: 'sub', vol: 0.36, rel: 0.03 }, comp: { inst: 'brass', vol: 0.085, pan: -0.25, rel: 0.025, cut: 2600 }, riff: { inst: 'toy', vol: 0.16, pan: 0.45, oct: 1 },
  kit: { kick: 0.46, snare: 0.22, hat: 0.18, wood: 0.15, clink: 0.14, crash: 0.16, clap: 0.24, tom: 0.3, brush: 0.2 },
  parts: {
    I: { chords: 'G|E7|Am7|D7', bass: '1---3---5---a---', riff: '8...0...8.5.3.5.', drums: { hat: swing.hat, kick: swing.kick, clink: '..............6.|......7.......5.' }, fill: { snare: '5...5.5.6.6.7.8.' }, hot: { comp: '..x-..x-..x-..x-' } },
    A: { chords: row, lead: verse, bass: '1---3---5---a---|1---5---8---a---', comp: '..x-..x-..x-..x-', drums: { ...swing, crash: '7...............|................|................|................' }, half: { snare: '....7...5.5.7.5.' }, fill: { snare: '....7...7.5.7.7.', clink: '........7.....5.' },
      hot: { lead2: under, drums: { clap: '....7.......7...' } } },
    a: { chords: row, lead: verse, lead2: plates, bass: '1---3---5-5-a-a-|1---5---8-7-5-a-', comp: '..x-..x-......x-', riff: '..8.0.8...8.0.8.', drums: { ...swing, brush: '..5...5...5...5.' }, half: { tom: '........7.5.7.5.' }, fill: { tom: '........7.5.8...', snare: '....7...5.5.7.7.' },
      hot: { drums: { clap: '....7.......7...', clink: '......5.......5.' } } },
    B: { chords: rowB, lead: refrain, lead2: '-:16 | -:16 | -:8 g5:2 b5:2 d6:4 | -:16 | -:16 | -:16 | -:16 | -:8 -:4 d6:2 a5:2', bass: '1---5---1---a---|1---5---8---a---', comp: 'x---..x-....x---', drums: { kick: '8...8...8...8...', clap: '....7.......7...', hat: swing.hat, crash: '8...............|................|................|................' }, half: { snare: '........5.5.7.5.' }, fill: { snare: '7...7...5.5.7.9.', tom: '7...7...........' },
      hot: { riff: '8.0.8.5.8.0.8.5.', drums: { snare: '..4...4...4...4.' } } },
    // piano: "is that one taken?" accordion: "yes."
    D: { chords: 'G|G|C|C|G|E7|Am7|Eb7', lead2: '-:2 b5:2 d6:2 b5:4 -:6 | -:16 | -:2 c6:2 e6:2 c6:4 -:6 | -:16 | -:2 d6:2 b5:2 g5:4 -:6 | -:16 | -:2 c6:2 a5:2 e5:4 c5:2 e5:4 | -:16',
      lead: '-:16 | -:2 b4:2 d5:2 b4:4 -:6 | -:16 | -:2 c5:2 e5:2 c5:4 -:6 | -:16 | -:2 d5:2 b4:2 g#4:4 -:6 | -:16 | eb5:2 -:2 eb5:2 -:2 eb5:2 f5:2 g5:2 bb5:2',
      bass: '1---3---5---3---|1---3---5---a---', drums: { hat: swing.hat, kick: '7.......5.......', wood: '....6.......6...' }, half: { clink: '........7...5...' }, fill: { snare: '5...5...6.6.7799', kick: '9...9...9...9...' }, hot: { comp: '..x-..x-..x-..x-', drums: { clap: '....7.......7...' } } },
    U: { chords: upChords(row, 1), lead: up(verse, 1), lead2: up(plates, 1), bass: '1---3---5-5-a-a-|1---5---8-7-5-a-', comp: '..x-..x-..x-..x-', riff: '..8.0.8...8.0.8.', drums: { ...swing, clap: '....7.......7...', crash: '9...............|................|................|................' }, half: { tom: '........7.5.7.5.' }, fill: { snare: '....7...5.5.7.7.', tom: '........7.5.8...' },
      hot: { drums: { brush: '..6...6...6...6.', clink: '......5.......5.' } } },
    V: { chords: upChords('G,Am7|C,D7|G|B7|Em|A7|G,D7|G', 1), lead: up(refrain.replace('d5:4 f#5:4 a5:4 c6:4 | a5:2 f#5:2 d5:2 -:2 d5:4 -:4', 'b4:4 d5:4 f#5:4 a5:4 | g5:2 -:2 d5:2 -:2 g5:4 -:4'), 1), bass: '1---5---1---a---|1---5---8---a---', comp: 'x---..x-....x---', riff: '8.0.8.5.8.0.8.5.', drums: { kick: '8...8...8...8...', clap: '....7.......7...', hat: swing.hat, brush: '..5...5...5...5.' }, half: { snare: '........5.5.7.5.' }, fill: { snare: '7...7...7.......', tom: '7...7...7.......', clink: '........8...5.4.' },
      hot: { drums: { snare: '..4...4...4...4.' } } },
    R: { chords: 'Am7|D7', lead2: 'c6:2 a5:4 e5:2 c5:4 -:4 | a5:2 f#5:4 c5:2 d5:4 -:4', bass: '1---3---5---a---', drums: { hat: swing.hat, wood: '....6.......6...' }, fill: { snare: '5...5.5.6.6.7.8.' }, hot: { comp: '..x-..x-..x-..x-' } },
  }, form: 'IAaBDUVR',
};
