import type { Tune } from '../tunes';

// ------------------------------------------------------------------ garden: "Vattna lagom"
const stroll = { kick: '8.......6..5....', brush: '..3.6..3..3.6.3.', shaker: '5373537353735373', wood: '......5...4.....|..4...5.......4.' };
const sproutA = `-:2 c5:2 f5:2 a5:3 g5:1 f5:2 c5:4  e5:3 g5:3 e5:2 c5:6 -:2  -:2 d5:2 f5:2 bb5:3 a5:1 g5:2 f5:4  e5:3 f5:3 g5:2 bb5:4 g5:4
  a5:3 c6:3 a5:2 f5:2 g5:2 a5:4  f#5:3 a5:3 f#5:2 d5:6 -:2`;
export const garden: Tune = {
  bpm: 122, gain: 1, swing: [1, 0.55], echo: { steps: 3, fb: 0.24, vol: 0.4 },
  lead: { inst: 'flute', vol: 0.18, pan: 0.1, echo: 0.3, wobble: 9, glide: 0.02 }, lead2: { inst: 'vibes', vol: 0.4, pan: -0.2, echo: 0.3 },
  bass: { inst: 'sub', vol: 0.4, rel: 0.04 }, comp: { inst: 'nylon', vol: 0.18, pan: -0.35 }, riff: { inst: 'marimba', vol: 0.2, pan: 0.45, oct: 1, echo: 0.2 },
  kit: { kick: 0.42, brush: 0.3, shaker: 0.12, wood: 0.13, conga: 0.2, pop: 0.12, crash: 0.13, clap: 0.2 },
  parts: {
    A: { chords: 'F|Am7|Bb|C7|F|D7|Gm7|C7', lead: sproutA + ' -:2 g5:2 bb5:2 d6:3 c6:1 bb5:2 g5:4  e5:2 g5:2 bb5:2 a5:2 g5:4 -:4',
      bass: '1--.5.--8--.5.a-|1--.3.5-8--.5.a-', comp: '..x-..x-..x-..xx|..x-..x-.x..x-x-', drums: { ...stroll, crash: '6...............|................|................|................' }, fill: { conga: '........5.7.7579' } },
    C: { chords: 'F|Am7|Bb|C7|F|D7|Gm7,C7|F6', lead: sproutA + ' g5:2 bb5:2 a5:2 g5:2 e5:2 g5:2 c5:4  f5:2 a5:2 f5:2 c5:2 f5:4 -:4',
      lead2: '-:16  -:10 g4:2 c5:2 e5:2  -:16  -:16  c5:8 a4:8  -:10 a4:2 d5:2 f#5:2  -:16  -:8 a4:2 c5:2 f5:4',
      bass: '1--.5.--8--.5.a-|1--.3.5-8--.5.a-', comp: '..x-..x-..x-..xx|..x-..x-.x..x-x-', riff: '1.5.8.5.0.8.5.8.', drums: { ...stroll, conga: '..5...7...5..75.' }, fill: { conga: '....5.7.5.7.7579', pop: '........5.5.7.7.' } },
    B: { chords: 'Bbmaj7|C|Am7|Dm7|Gm7|C7|F|Gm7,C7', lead2: `d5:6 f5:2 a5:4 f5:4  g5:6 e5:2 c5:8  c5:3 e5:3 g5:2 e5:4 c5:4  f5:6 e5:2 d5:4 a4:4
        bb4:3 d5:3 g5:2 f5:4 d5:4  e5:3 g5:3 bb5:2 a5:4 g5:4  a5:6 f5:2 c5:8  -:2 bb4:2 d5:2 g5:2 e5:2 g5:2 bb5:2 c6:2`,
      lead: '-:16  -:8 g5:2 c6:2 e6:4  -:16  -:16  -:16  -:16  -:8 a5:2 c6:2 f6:4  -:16',
      bass: '1-----5-8---5-a-', comp: 'x---..x-..x-..x-', riff: '........8.5.3.5.|........5.8.0.8.', drums: { kick: '8.....5...6.....', clap: '....5.......5...', shaker: '3535353535353535', pop: '..........5.....|......5.......4.' }, fill: { conga: '....5...5.7.7579' } },
  }, form: 'ACBC',
};
