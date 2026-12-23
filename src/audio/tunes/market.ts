import type { Tune } from '../tunes';

// ------------------------------------------------------------------ market: "Medar på kredit"
// A sleigh with a loose runner: minor in the verses, and the refrain turns the same root to major.
const trot = { kick: '8.....5.8...5...', snare: '....7..3....7...', chain: '7.4.6.4.7.4.6.44', wood: '6.36..6.6.36..6.|6.36..6.6.36.636' };
const verse = `d5:3 a4:1 d5:2 f5:2 e5:3 c#5:1 a4:4  f5:3 e5:1 f5:2 a5:2 g5:2 e5:2 d5:4  g5:3 f5:1 g5:2 bb5:2 a5:2 g5:2 d5:2 bb4:2  c#5:2 e5:2 g5:2 f5:2 e5:4 -:4
  d5:3 a4:1 d5:2 f5:2 e5:3 c#5:1 a4:4  f5:2 d5:2 bb4:2 d5:2 f5:3 g5:1 f5:4  bb5:3 a5:1 g5:2 d5:2 c#5:2 e5:2 a5:2 g5:2  f5:2 e5:2 d5:4 -:2 a4:2 d5:4`;
const refrain = `f#5:4 a5:6 f#5:2 d5:4  e5:2 f#5:2 d5:4 b4:8  b4:2 d5:2 g5:4 b5:6 a5:2  a5:3 g5:3 e5:2 c#5:8
  f#5:4 a5:6 c#6:2 a5:4  b5:3 a5:1 f#5:4 d5:8  e5:2 g5:2 b5:4 a5:2 g5:2 c#5:4  d5:6 a4:2 d5:8`;
export const market: Tune = {
  bpm: 140, gain: 0.92, swing: [1, 0.54], echo: { steps: 3, fb: 0.24, vol: 0.4 },
  lead: { inst: 'reed', vol: 0.17, pan: 0.08, dual: 10, wobble: 12, echo: 0.22, cut: 4000 }, lead2: { inst: 'bell', vol: 0.3, pan: -0.2, echo: 0.35 },
  bass: { inst: 'sub', vol: 0.42, rel: 0.04 }, comp: { inst: 'nylon', vol: 0.19, pan: -0.35 }, riff: { inst: 'toy', vol: 0.17, pan: 0.45, oct: 1, echo: 0.3 },
  kit: { kick: 0.48, snare: 0.18, chain: 0.17, wood: 0.13, clap: 0.24, crash: 0.16, tom: 0.3, frost: 0.14 },
  parts: {
    I: { chords: 'Dm|Bb|Gm|A7', riff: '1.5.8.5.0.8.5.8.', bass: '1-------5---5-a-', comp: 'x-------x-------', drums: { chain: trot.chain, kick: '8.......8.......' }, fill: { tom: '........7.5.7.79', snare: '........5.5.5579' } },
    A: { chords: 'Dm|Dm|Gm|A7|Dm|Bb|Gm,A7|Dm', lead: verse, bass: '1-..5-..8-..5-a-', comp: '..x-..x-..x-..x-', drums: { ...trot, crash: '8...............|................|................|................' }, fill: { snare: '....7...5.5.7579' } },
    C: { chords: 'Dm|Dm|Gm|A7|Dm|Bb|Gm,A7|Dm', lead: verse, lead2: `-:12 a5:2 d6:2  -:12 f6:2 d6:2  -:12 d6:2 g5:2  -:8 a5:2 c#6:2 e6:4  -:12 a5:2 d6:2  -:12 d6:2 bb5:2  -:16  -:8 f6:2 e6:2 d6:4`,
      bass: '1-.15-..8-.85-a-', comp: '..x-..x-..x-..xx', riff: '8.5.0.5.8.5.0.5.', drums: { ...trot, frost: '..5...5...5...5.' }, fill: { snare: '....7...5.5.7579', tom: '........7.5.7...' } },
    B: { chords: 'D|Bm7|G|A7|F#m7|Bm7|Em7,A7|D6', lead2: refrain, lead: refrain, bass: '1---5-1-8---5-a-', comp: 'x-.x-.x-x-.x-.x-', riff: '1.5.8.0.8.5.8.0.', drums: { kick: '8...5...8...5...', clap: '....7.......7...', chain: '7.5.7.5.7.5.7.55', frost: '..4...4...4...4.', crash: '8...............|................|................|................' }, fill: { snare: '....5...55557799', tom: '........7.7.5.5.' } },
  }, form: 'IABCB',
};
