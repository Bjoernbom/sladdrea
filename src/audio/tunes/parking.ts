import type { Tune } from '../tunes';
import { MOTIF_MINOR, up } from './motif';

// ------------------------------------------------------------------ parking: "Bilen stod på rad F"
// Cold neon and a heroic synth, for somebody who is only looking for their car.
const ice = { boom: '9...9...9...9...', snare: '....8.......8...', hat: '6.4.6.4.6.4.6.44', frost: '5.3.7.3.5.3.7.3.' };
const verse = `a4:6 e5:6 d5:4 | c5:6 a4:6 c5:4 | g4:6 e5:6 d5:4 | d5:6 b4:4 -:6 | a4:6 e5:6 g5:4 | a5:6 f5:6 c5:4 | d5:4 f5:4 a5:4 f5:4 | g#5:4 e5:4 b4:4 -:4`;
const row = 'Am|F|C|G|Am|F|Dm7|E7';
const lamps = '-:8 -:4 c6:2 e6:2 | -:16 | -:8 -:4 g5:2 c6:2 | -:8 -:2 b5:2 d6:2 g6:2 | -:8 -:4 c6:2 e6:2 | -:16 | -:16 | -:8 -:4 b5:2 g#5:2';
const m = up(MOTIF_MINOR, 9);
const refrain = `${m} | a5:6 e5:2 c5:6 -:2 | b4:4 d5:4 g5:4 b5:4 | ${m} | c6:4 a5:4 b5:4 g5:4 | a5:8 -:8`;
const rowB = 'F,Cmaj7|Dm,E7|Am|G|F,Cmaj7|Dm,E7|F,G|Am';
export const parking: Tune = {
  bpm: 138, gain: 0.97, pump: 0.3, echo: { steps: 3, fb: 0.4, vol: 0.5 },
  lead: { inst: 'fizz', vol: 0.185, pan: -0.05, echo: 0.35, dual: 11, glide: 0.04, wobble: 9, cut: 3000 }, lead2: { inst: 'bell', vol: 0.25, pan: 0.25, echo: 0.4 },
  bass: { inst: 'growl', vol: 0.42, rel: 0.02, cut: 760 }, riff: { inst: 'square', vol: 0.08, pan: 0.45, oct: 1, echo: 0.35, rel: 0.02, cut: 2600 }, comp: { inst: 'pad', vol: 0.065, pan: -0.2, rel: 0.2 },
  kit: { boom: 0.5, snare: 0.3, hat: 0.1, frost: 0.17, crash: 0.18, tom: 0.32, open: 0.13, clap: 0.24, shaker: 0.11 },
  parts: {
    I: { chords: 'Am|F|Dm7|E7', riff: '1.5.8.5.0.5.8.5.', bass: '1.......1.....a.', drums: { frost: ice.frost, boom: '9.......9.......' }, fill: { tom: '........7.7.5.79', snare: '....5...5.5.5579' }, hot: { drums: { snare: ice.snare } } },
    A: { chords: row, lead: verse, bass: '1.11.11.1.11.1.a', comp: 'x-------x-------', drums: { ...ice, crash: '8...............|................|................|................' }, half: { snare: '....8.....5.8.5.' }, fill: { snare: '....8...5.5.7579' },
      hot: { riff: '1585158515851585', drums: { open: '..6...6...6...6.' } } },
    a: { chords: row, lead: verse, lead2: lamps, bass: '1.81.18.1.81.18a', riff: '1.5.8.5.1.5.8.5.', drums: { ...ice, open: '..5...5...5...5.' }, half: { tom: '........7.7.5.5.' }, fill: { snare: '....8...5.5.7579', tom: '........7.7.5.5.' },
      hot: { drums: { clap: '....7.......7...', shaker: '3535353535353535' } } },
    B: { chords: rowB, lead: refrain, bass: '1.1.1.1.1.1.1.a.', comp: 'x-------x-------', lead2: '-:16 | -:16 | -:8 -:2 e5:2 a5:2 c6:2 | -:16 | -:16 | -:16 | -:16 | -:4 e5:2 a5:2 c6:2 b5:2 a5:2 e5:2', drums: { boom: ice.boom, clap: '....7.......7...', snare: ice.snare, open: '..6...6...6...6.', hat: '6363636363636363', crash: '9...............|................|................|................' }, half: { snare: '....8...5.5.7.7.' }, fill: { snare: '....8...55557799', tom: '..........7.7.5.' },
      hot: { riff: '8580858085808580', drums: { shaker: '5353535353535353' } } },
    // row F, or E. Or the other car park.
    D: { chords: 'Dm9|Am|Bbmaj7|F|Dm9|Am|Bm7b5|E7', lead2: 'f5:6 a5:6 e5:4 | c5:6 e5:6 a4:4 | d5:6 f5:6 a5:4 | c6:6 a5:6 f5:4 | f5:6 a5:6 c6:4 | e6:6 c6:6 a5:4 | d5:4 f5:4 a5:4 b5:4 | g#5:2 b5:2 d6:2 b5:2 e6:4 -:4',
      bass: '1-------1-----a-', comp: 'x---------------', riff: '........8.5.3.5.', drums: { frost: '7.3.5.3.7.3.5.3.', boom: '9.....5.........', clap: '........7.......' }, half: { tom: '........7.5.7.5.' }, fill: { snare: '4.4.5.5.66667799', boom: '9...9...9...9...' },
      hot: { drums: { hat: '6363636363636363', open: '..5...5...5...5.' } } },
  }, form: 'IAaBDaB',
};
