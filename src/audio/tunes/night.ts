import type { Tune } from '../tunes';

// ------------------------------------------------------------------ night: "Tassa förbi golvlamporna"
const tiptoe = { hat: '6...7.4.6...7.4.', rim: '....6.......6...', kick: '7.........4.....', brush: '3.2.5.2.3.2.5.2.' };
const nightA = `d5:2 -:2 a4:2 b4:2 -:2 f4:2 a4:4  ab4:6 f4:2 d4:4 -:4  d5:2 -:2 a4:2 b4:2 -:2 d5:2 f5:4  e5:6 c#5:2 a4:4 -:4
  -:2 bb4:2 d5:2 f5:4 e5:2 d5:4  bb4:6 g4:2 e5:4 -:4`;
export const night: Tune = {
  bpm: 128, gain: 1.2, swing: [2, 0.62], echo: { steps: 6, fb: 0.24, vol: 0.4 },
  lead: { inst: 'reed', vol: 0.17, pan: 0.08, echo: 0.3, cut: 2300, wobble: 7 }, lead2: { inst: 'vibes', vol: 0.4, pan: -0.25, echo: 0.4 },
  bass: { inst: 'sub', vol: 0.46, rel: 0.05 }, comp: { inst: 'ep', vol: 0.11, pan: -0.3, rel: 0.05 }, riff: { inst: 'nylon', vol: 0.24, pan: 0.42, oct: 1 },
  kit: { hat: 0.17, rim: 0.2, kick: 0.42, brush: 0.24, crash: 0.13, conga: 0.2, snare: 0.2 },
  parts: {
    I: { chords: 'Dm6|Bb7|Dm6|A7', lead2: '-:16  -:8 d5:2 ab4:2 -:4  -:16  -:8 c#5:2 g4:2 -:4', bass: '1...3...5...a...|1...7...5...a.a.', drums: { hat: tiptoe.hat, rim: tiptoe.rim }, fill: { conga: '........5.6.7.8.' } },
    A: { chords: 'Dm6|Bb7|Dm6|A7|Gm7|C9|Fmaj7|A7', lead: nightA + '  a4:2 c5:2 e5:4 -:2 d5:2 c5:4  g4:2 -:2 c#5:2 -:2 e5:2 -:2 a4:4',
      bass: '1...3...5...a...|1...7...5.5.a...', comp: '..x-......x-....|......x-......x-', drums: { ...tiptoe, crash: '6...............|................|................|................' }, fill: { conga: '........5.6.7.8.' } },
    C: { chords: 'Dm6|Bb7|Dm6|A7|Gm7|C9|Bb7,A7|Dm6', lead: nightA + '  f5:4 d5:2 ab4:2 g4:4 c#5:4  d5:2 -:2 a4:2 -:2 d4:4 -:4',
      lead2: '-:16  -:12 d5:2 f5:2  -:16  -:12 c#5:2 g5:2  -:16  -:12 bb5:2 g5:2  -:16  -:8 b5:2 a5:2 f5:4', bass: '1.1.3...5...a...|8...7...5.3.a...', comp: '..x-......x-....|......x-......x-', riff: '....8.0.....5.8.|........8.7.5.3.', drums: { ...tiptoe, conga: '......5.....5.6.' }, fill: { snare: '....4...5.5.6.8.' } },
    B: { chords: 'Gm7|C9|Fmaj7|Bb7|Gm6|Dm6|E7|A7', lead2: `bb4:4 d5:4 f5:4 a5:4  g5:6 e5:2 bb4:8  a4:4 c5:4 e5:4 g5:4  f5:6 d5:2 ab4:8  g4:2 bb4:2 d5:4 e5:8  f5:4 d5:2 b4:2 a4:8  g#4:2 b4:2 d5:4 e5:4 g#5:4  a5:4 g5:2 e5:2 c#5:4 -:4`,
      lead: '-:16  -:12 e4:2 g4:2  -:16  -:12 f4:2 d4:2  -:16  -:12 f4:2 a4:2  -:16  -:16', bass: '1...5...8...5.a.|1...3...5...a...', comp: 'x---....x---....', riff: '..5...8...5...3.', drums: { hat: '6.4.7.4.6.4.7.4.', kick: '7.......5.......', brush: '....6.......6...', conga: '..4...5...4...5.' }, fill: { snare: '....5...5.5.6.8.' } },
  }, form: 'IACBC',
};
