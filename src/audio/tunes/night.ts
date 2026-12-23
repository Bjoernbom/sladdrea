import type { Tune } from '../tunes';
import { MOTIF_MINOR, up } from './motif';

// ------------------------------------------------------------------ night: "Tassa förbi golvlamporna"
// Tiptoeing past the lamps, until somebody finds the switch: a disco under the tills that has to keep its voice down.
const disco = { boom: '9...9...9...9...', open: '..7...7...7...7.', clap: '....7.......7...', hat: '4.3.4.3.4.3.4.33' };
const hook = `d5:2 -:2 f5:2 d5:2 a5:4 g5:2 f5:2 | g5:2 -:2 f5:2 d5:2 b4:4 -:4 | d5:2 -:2 f5:2 d5:2 a5:4 c6:2 a5:2 | b5:4 g5:2 f5:2 d5:4 -:4
  | d5:2 -:2 f5:2 d5:2 a5:4 g5:2 f5:2 | g5:2 -:2 e5:2 c5:2 g5:4 -:4 | bb5:2 a5:2 g5:2 f5:2 d5:4 g5:4 | e5:2 g5:2 a5:2 c#6:2 a5:4 -:4`;
const row = 'Dm7|G7|Dm7|G7|Bbmaj7|C|Gm7|A7';
const strings = `-:16 | -:8 -:4 g5:1 f5:1 d5:1 b4:1 | -:16 | -:8 -:4 b5:1 g5:1 f5:1 d5:1 | -:16 | -:8 -:4 c6:1 g5:1 e5:1 c5:1 | -:16 | -:8 -:4 a5:1 g5:1 e5:1 c#5:1`;
const m = up(MOTIF_MINOR, 2);
const refrain = `${m} | d5:4 f5:4 a5:6 -:2 | c6:4 a5:2 g5:2 f5:6 -:2 | ${m} | d5:4 g5:4 a5:4 c#5:4 | d5:2 -:2 d5:2 -:2 a5:4 -:4`;
const under = 'a4:8 c5:8 | b4:8 f4:8 | a4:8 c5:8 | d5:8 b4:8 | a4:8 d5:8 | e4:8 c5:8 | bb4:8 g4:8 | a4:8 e4:4 -:4';
export const night: Tune = {
  bpm: 124, gain: 1.03, pump: 0.3, echo: { steps: 3, fb: 0.26, vol: 0.4 },
  lead: { inst: 'reed', vol: 0.25, pan: 0.08, echo: 0.25, cut: 2700, wobble: 7 }, lead2: { inst: 'fizz', vol: 0.16, pan: -0.2, echo: 0.35, cut: 3400, dual: 12, wobble: 9 },
  bass: { inst: 'growl', vol: 0.44, rel: 0.02, cut: 640 }, comp: { inst: 'nylon', vol: 0.18, pan: -0.36 }, riff: { inst: 'vibes', vol: 0.17, pan: 0.42, oct: 1, echo: 0.3 },
  kit: { boom: 0.52, open: 0.13, clap: 0.26, hat: 0.13, rim: 0.2, brush: 0.24, crash: 0.13, conga: 0.22, snare: 0.22, tom: 0.3, shaker: 0.12, kick: 0.42 },
  parts: {
    I: { chords: 'Dm6|Bb7|Dm6|A7', lead: '-:16 | -:8 d5:2 ab4:2 -:4 | -:16 | -:8 c#5:2 g4:2 -:4', bass: '1...3...5...a...|1...7...5...a.a.', drums: { hat: '6...7.4.6...7.4.', rim: '....6.......6...', kick: '7...............' }, fill: { conga: '........5.6.7.8.', boom: '9...9...9...9...' }, hot: { drums: { boom: disco.boom } } },
    A: { chords: row, lead: hook, bass: '1.8.1.8.1.8.1.a.', comp: '..x..x....x..x..', drums: { ...disco, crash: '7...............|................|................|................' }, half: { conga: '........5.6.7.77' }, fill: { snare: '....5...5.5.7.77' },
      hot: { lead2: under, drums: { shaker: '5353535353535353' } } },
    B: { chords: 'Bbmaj7,Fmaj7|Gm,A7|Dm|F|Bbmaj7,Fmaj7|Gm,A7|Gm,A7|Dm', lead2: refrain, lead: '-:16 | -:16 | -:8 -:2 a4:2 d5:2 f5:2 | -:8 -:2 a4:2 c5:2 f5:2 | -:16 | -:16 | -:16 | -:16',
      bass: '1.8.1.81.18.1.8a', comp: 'x...x...x...x...|x...x...x..x..x.', riff: '8.5.0.5.8.5.0.5.', drums: { ...disco, conga: '..4..5..4.4..5..', crash: '8...............|................|................|................' }, half: { tom: '........7.7.5.5.' }, fill: { snare: '5...5...5.5.7799', tom: '........7.7.6.5.' },
      hot: { drums: { shaker: '5353535353535353', snare: '....7.......7..4' } } },
    a: { chords: row, lead: hook, lead2: strings, bass: '1.81.18.1.81.18a', comp: '..x..x....x..x..', riff: '8.......5.......', drums: { ...disco, conga: '..4..5..4.4..5..' }, half: { snare: '........5.5.7.7.' }, fill: { snare: '....5...5.5.7799' },
      hot: { drums: { shaker: '5353535353535353', rim: '7..7..7...7..7..' } } },
    // the guard comes by with his torch; everyone stands still and is a lamp
    D: { chords: 'Dm6|Bb7|Dm6|A7|Gm7|C9|Bb7|A7', lead: 'd5:2 -:2 a4:2 b4:2 -:2 f4:2 a4:4 | ab4:6 f4:2 d4:4 -:4 | d5:2 -:2 a4:2 b4:2 -:2 d5:2 f5:4 | e5:6 c#5:2 a4:4 -:4 | -:2 bb4:2 d5:2 f5:4 -:2 d5:4 | bb4:6 g4:2 e5:4 -:4 | f5:4 d5:2 ab4:2 bb4:4 d5:4 | c#5:2 -:2 e5:2 -:2 g5:2 -:2 a5:2 -:2',
      bass: '1...3...5...a...|1...7...5.5.a...', riff: '......8.......5.|............0.8.', drums: { hat: '6...7.4.6...7.4.', rim: '....6.......6...', brush: '3.2.5.2.3.2.5.2.', kick: '7.........4.....' }, half: { conga: '........5.6.7.8.' }, fill: { snare: '4.4.4.4.55667799', boom: '9...9...9...9...' },
      hot: { drums: { boom: '9...9...9...9...', shaker: '5.3.5.3.5.3.5.3.' } } },
  }, form: 'IABaDaB',
};
