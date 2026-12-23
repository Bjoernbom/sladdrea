import type { Tune } from '../tunes';

// ------------------------------------------------------------------ market: "Medar på kredit"
// An accordion waltz whose sleigh has got loose: four waltz bars (6 steps each) per bar of 24, so a waltz bar is one beat at 148.
// Minor in the verses; in the refrain the same root turns major.
const run = { kick: '8.....6.....8.....6.....', snare: '......7...........7...3.', frost: '7.4.4.6.4.4.7.4.4.6.4.4.', wood: '........................|............6...6.6.....' };
const verse = `a4:2 d5:2 f5:2 a5:4 f5:2 e5:2 f5:2 e5:2 d5:6 | a4:2 c#5:2 e5:2 g5:4 e5:2 g5:2 a5:2 g5:2 e5:6 | bb4:2 d5:2 g5:2 bb5:4 g5:2 bb5:2 a5:2 g5:2 d5:6 | a5:2 g5:2 f5:2 e5:4 c#5:2 e5:6 -:6
  | a4:2 d5:2 f5:2 a5:4 f5:2 e5:2 f5:2 e5:2 d5:6 | bb4:2 d5:2 f5:2 bb5:4 g5:2 f5:2 g5:2 f5:2 d5:6 | g5:2 a5:2 bb5:2 d5:4 g5:2 c#5:2 e5:2 g5:2 a5:6 | f5:2 e5:2 c#5:2 d5:6 -:12`;
const row = 'Dm|A7|Gm|A7|Dm|Bb|Gm,A7|Dm';
// the shop's motif, galloping
const m = 'd5:8 b4:4 e5:6 f#5:6 | g5:4 f#5:2 d5:6 a4:2 c#5:2 e5:2 c#5:6';
const refrain = `${m} | d5:4 f#5:2 a5:6 f#5:4 d5:2 a5:6 | g5:4 e5:2 c#5:6 e5:4 c#5:2 a4:6 | ${m} | e5:4 g5:2 b5:6 a5:4 g5:2 e5:6 | d5:6 a4:4 a4:2 d5:6 -:6`;
const rowB = 'D,Em7|G,A7|D|A7|D,Em7|G,A7|Em7,A7|D';
const bells = '-:24 | -:24 | -:18 d6:2 bb5:2 g5:2 | -:18 a5:2 c#6:2 e6:2 | -:24 | -:24 | -:24 | -:12 a5:2 f5:2 a5:2 d6:6';
const under = 'f4:12 a4:12 | e4:12 a4:12 | g4:12 bb4:12 | c#5:12 a4:12 | f4:12 a4:12 | d5:12 bb4:12 | g4:12 c#5:12 | a4:12 -:12';
export const market: Tune = {
  bpm: 222, bar: 24, gain: 0.98, echo: { steps: 4, fb: 0.22, vol: 0.35 },
  lead: { inst: 'reed', vol: 0.185, pan: 0.08, dual: 10, wobble: 10, echo: 0.2, cut: 4000 }, lead2: { inst: 'bell', vol: 0.28, pan: -0.2, echo: 0.3 },
  bass: { inst: 'growl', vol: 0.44, rel: 0.03, cut: 520 }, comp: { inst: 'reed', vol: 0.085, pan: -0.3, rel: 0.015, cut: 2600 }, riff: { inst: 'toy', vol: 0.16, pan: 0.45, oct: 1, echo: 0.2 },
  kit: { kick: 0.48, snare: 0.2, frost: 0.2, chain: 0.13, wood: 0.13, clap: 0.24, crash: 0.16, tom: 0.32, open: 0.1 },
  parts: {
    I: { chords: 'Dm|A7|Gm|A7', bass: '1-----5-----1-----5-----', comp: '..x.x...x.x...x.x...x.x.', drums: { frost: run.frost }, fill: { tom: '............7.5.5.7.7.7.', snare: '......5.....5.5.5.7.7.9.' }, hot: { drums: { kick: run.kick } } },
    A: { chords: row, lead: verse, bass: '1---..5---..1---..5---a-', comp: '..x.x...x.x...x.x...x.x.', drums: { ...run, crash: '8.......................|........................|........................|........................' }, half: { snare: '......7.....5.5.5.7.5.5.' }, fill: { snare: '......7...5.7.5.5.7.7.9.' },
      hot: { lead2: under, drums: { open: '....6.....6.....6.....6.' } } },
    a: { chords: row, lead: verse, lead2: bells, bass: '1---1-5---5-1---1-5---a-', comp: '..x.x...x.x...x.x...x.x.', riff: '8...5.0...5.8...5.0...5.', drums: { ...run, chain: '......6...........6.....' }, half: { tom: '............7.5.5.7.5.5.' }, fill: { snare: '......7...5.7.5.5.7.7.9.', tom: '............7.....7.....' },
      hot: { drums: { open: '....6.....6.....6.....6.', clap: '......6...........6.....' } } },
    B: { chords: rowB, lead: refrain, lead2: '-:24 | -:24 | -:12 a5:2 d6:2 f#6:2 -:6 | -:12 a5:2 c#6:2 e6:2 -:6 | -:24 | -:24 | -:24 | -:12 d6:2 a5:2 f#5:2 -:6', bass: '1---5-1---5-1---5-1---a-', comp: '..x.x...x.x...x.x...x.x.', drums: { kick: '8.....8.....8.....8.....', clap: '......7...........7.....', frost: '7.5.5.7.5.5.7.5.5.7.5.5.', open: '....5.....5.....5.....5.', crash: '9.......................|........................|........................|........................' }, half: { snare: '............5.5.5.7.7.7.' }, fill: { snare: '5.....5.....5.5.5.7.7.9.', tom: '7.....7.....7.....7.....' },
      hot: { riff: '8.5.8.0.5.8.8.5.8.0.5.8.', drums: { chain: '7.....7.....7.....7.....', snare: '....4.....4.....4.....4.' } } },
    // downhill, nobody steering: only bells, tubs and a held breath
    D: { chords: 'Gm|Dm|A7|Dm|Bb|Gm|A7|A7', lead2: 'd5:6 g5:6 bb5:6 g5:6 | a5:6 f5:6 d5:12 | c#5:6 e5:6 g5:6 e5:6 | f5:6 e5:6 d5:12 | d5:6 f5:6 bb5:6 f5:6 | g5:6 bb5:6 d6:12 | c#6:6 a5:6 e6:6 c#6:6 | a5:6 -:6 c#6:6 -:6',
      lead: '-:24 | -:24 | -:24 | -:24 | -:24 | -:24 | e5:2 f5:2 e5:2 c#5:6 g5:2 a5:2 g5:2 e5:6 | a5:2 g5:2 e5:2 c#5:2 e5:2 g5:2 a5:6 -:6', bass: '1-----------5---------a-', riff: '1...5...8...5...8...5...', drums: { frost: '7.....5.....7.....5.....', kick: '8...........8...........' }, half: { tom: '............7.....5.5.5.' }, fill: { snare: '4.4.4.5.5.5.6.6.6.7.8.9.', kick: '8.....8.....8.....8.....' },
      hot: { comp: '..x.x...x.x...x.x...x.x.', drums: { open: '....5.....5.....5.....5.' } } },
  }, form: 'IAaBDaB',
};
