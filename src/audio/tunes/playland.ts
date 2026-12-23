import type { Tune } from '../tunes';
import { MOTIF, up, upChords } from './motif';

// ------------------------------------------------------------------ playland: "Lilla Kalle väntar i kassan"
// Too much squash and a toy piano. It has hiccups, and after the hiccups it is even more excited.
const hyper = { boom: '9...9...9...9...', clap: '....8.......8...', hat: '3.7.3.7.3.7.3.77', pop: '....5...........|....5.......5.5.' };
const hook = `f#5:2 a5:2 -:2 f#5:2 a5:2 b5:2 a5:4 | f#5:2 b5:2 -:2 f#5:2 b5:2 a5:2 f#5:4 | g5:2 b5:2 -:2 g5:2 b5:2 d6:2 b5:4 | a5:2 -:2 a5:2 -:2 c#6:2 b5:2 a5:4
  | f#5:2 a5:2 -:2 f#5:2 a5:2 b5:2 d6:4 | e5:2 g#5:2 -:2 e5:2 g#5:2 b5:2 d6:4 | b5:2 a5:2 g5:2 b5:2 a5:2 g5:2 e5:4 | d5:2 -:2 d5:2 -:2 d6:4 -:4`;
const row = 'D|Bm|G|A|D|E7|G,A7|D';
const m = up(MOTIF, 2);
const refrain = `${m} | d5:4 a4:4 d5:4 f#5:4 | b5:6 a5:2 f#5:8 | ${m} | g5:4 b5:4 a5:4 c#6:4 | d6:4 -:4 d5:4 -:4`;
const rowB = 'D,Em|G,A|D|Bm|D,Em|G,A|G,A|D';
const balls = '-:16 | -:16 | -:2 a5:2 d6:2 a5:2 -:2 a5:2 d6:2 a5:2 | -:2 f#5:2 b5:2 f#5:2 -:2 f#5:2 b5:2 f#5:2 | -:16 | -:16 | -:16 | -:4 a5:2 d6:2 -:4 f#6:2 d6:2';
const under = 'd5:8 f#4:8 | b4:8 d5:8 | b4:8 g4:8 | c#5:8 e5:8 | d5:8 a4:8 | b4:8 g#4:8 | g4:8 c#5:8 | a4:8 f#4:4 -:4';
export const playland: Tune = {
  bpm: 160, gain: 0.95, pump: 0.5, echo: { steps: 3, fb: 0.26, vol: 0.4 },
  lead: { inst: 'toy', vol: 0.72, pan: 0.05, echo: 0.25 }, lead2: { inst: 'square', vol: 0.155, pan: -0.1, echo: 0.3, dual: 12, glide: 0.025, wobble: 12, cut: 4600 },
  bass: { inst: 'growl', vol: 0.42, rel: 0.02, cut: 1000 }, comp: { inst: 'fizz', vol: 0.085, pan: -0.2, rel: 0.02, cut: 4200 }, riff: { inst: 'square', vol: 0.075, pan: 0.45, oct: 2, echo: 0.25, rel: 0.01, cut: 4500 },
  kit: { boom: 0.55, clap: 0.32, hat: 0.13, pop: 0.2, crash: 0.18, snare: 0.28, open: 0.12, tom: 0.28, shaker: 0.11 },
  parts: {
    I: { chords: 'D|Bm|G|A', riff: '1.5.8.5.0.5.8.5.', drums: { boom: hyper.boom, pop: '..5...5...5...5.|..5...5...5.5.55' }, fill: { snare: '5.5.5.5.55557799' }, hot: { bass: '..1...1...1...1.' } },
    A: { chords: row, lead: hook, bass: '..1...1...1...15', comp: '..x-..x-..x-..x-', drums: { ...hyper, crash: '9...............|................|................|................' }, half: { snare: '........5.5.7.7.' }, fill: { snare: '........5.5.7799' },
      hot: { lead2: under, drums: { open: '..6...6...6...6.' } } },
    a: { chords: row, lead: hook, bass: '..1..81...1..815', comp: '..x-..x-..x-..x-', riff: '1580158015801580', drums: hyper, half: { tom: '........7.7.5.5.' }, fill: { snare: '....5...5.5.7799', pop: '5.5.5.5.7.7.7777' },
      hot: { drums: { open: '..6...6...6...6.', shaker: '5353535353535353' } } },
    B: { chords: rowB, lead2: refrain, lead: balls, bass: '1.1.1.1.1.1.1.a.', comp: '..x...x...x...x.', drums: { boom: hyper.boom, clap: hyper.clap, open: '..6...6...6...6.', hat: '3535353535353535', crash: '9...............|................|................|................' }, half: { snare: '....5...5.5.7.7.' }, fill: { snare: '5...5...55557799', pop: '..........5.7.7.' },
      hot: { riff: '8.0.8.5.8.0.8.5.', drums: { shaker: '5353535353535353' } } },
    // hic
    D: { chords: 'Bb|C|D|D|Bb|C|A7|A7', lead: 'd5:2 -:2 f5:2 -:2 bb5:4 -:4 | e5:2 -:2 g5:2 -:2 c6:4 -:4 | f#5:2 a5:2 d6:4 -:8 | -:16 | d5:2 -:2 f5:2 -:2 bb5:4 -:4 | e5:2 -:2 g5:2 -:2 c6:4 -:4 | c#5:2 e5:2 g5:2 a5:2 c#6:2 a5:2 g5:2 e5:2 | c#6:2 -:2 c#6:2 -:2 e6:2 c#6:2 a5:4',
      bass: '1---1---1-------', comp: 'x---x---........', drums: { boom: '9...9...9.......', clap: '........9.......', pop: '..............5.|............5.5.|........5.......|..5..5....5...77' }, half: { snare: '............7.7.' }, fill: { snare: '5...5...55557799', boom: '9...9...9.9.9.9.' },
      hot: { drums: { hat: '3535353535353535' } } },
    U: { chords: upChords(row, 2), lead: up(hook, 2), bass: '..1..81...1..815', comp: '..x-..x-..x-..x-', riff: '1580158015801580', drums: { ...hyper, crash: '9...............|................|................|................' }, half: { tom: '........7.7.5.5.' }, fill: { snare: '....5...5.5.7799', pop: '5.5.5.5.7.7.7777' },
      hot: { drums: { open: '..6...6...6...6.', shaker: '5353535353535353' } } },
    V: { chords: upChords(rowB, 2), lead2: up(refrain, 2), lead: up(balls, 2), bass: '1.1.1.1.1.1.1.a.', comp: '..x...x...x...x.', drums: { boom: hyper.boom, clap: hyper.clap, open: '..6...6...6...6.', hat: '3535353535353535' }, half: { snare: '....5...5.5.7.7.' }, fill: { snare: '5...5...55557799', tom: '7...7...7.7.5.5.' },
      hot: { riff: '8.0.8.5.8.0.8.5.', drums: { shaker: '5353535353535353' } } },
    R: { chords: 'G|A', lead: '-:2 b5:2 -:2 d6:2 -:2 b5:2 g5:4 | -:2 a5:2 -:2 c#6:2 -:2 a5:2 e5:4', bass: '..1...1...1...1.', drums: { boom: hyper.boom, pop: '5...5...5...5...' }, fill: { snare: '5.5.5.5.55557799' }, hot: { drums: { hat: hyper.hat } } },
  }, form: 'IAaBDUVR',
};
