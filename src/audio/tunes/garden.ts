import type { Tune } from '../tunes';
import { MOTIF, up } from './motif';

// ------------------------------------------------------------------ garden: "Vattna lagom"
// Ska in the greenhouse: a cheerful flute, off-beats among the pots, and a brass section that waters too much.
const ska = { kick: '....7.......7...|....7.....5.7...', rim: '....7.......7...', hat: '6.4.6.4.6.4.6.4.', wood: '................|..........5..5..' };
const hook = `a5:2 a5:2 f5:2 c5:4 d5:2 f5:4 | a5:2 a5:2 f5:2 d5:4 e5:2 f5:4 | d5:2 f5:2 bb5:2 a5:4 g5:2 f5:4 | g5:4 e5:2 g5:6 -:4
  | a5:2 a5:2 f5:2 c5:4 d5:2 f5:4 | a5:2 a5:2 f5:2 d5:4 e5:2 f5:4 | bb5:2 a5:2 g5:2 d5:2 e5:2 g5:2 bb5:4 | a5:4 f5:4 -:8`;
const row = 'F|Dm|Bbmaj7|C7|F|Dm|Gm7,C7|F6';
const drops = '-:16 | -:16 | -:16 | -:8 -:4 bb4:2 g4:2 | -:16 | -:16 | -:16 | -:8 c5:2 a4:2 f4:4';
const m = up(MOTIF, 5);
const refrain = `${m} | f5:4 a5:4 c6:6 -:2 | a5:4 f5:2 d5:2 a5:6 -:2 | ${m} | d5:4 g5:4 e5:4 bb5:4 | a5:4 f5:4 f5:4 -:4`;
const under = 'a4:8 f4:8 | f4:8 a4:8 | bb4:8 d5:8 | c5:8 -:8 | a4:8 f4:8 | f4:8 a4:8 | bb4:8 g4:8 | c5:8 a4:4 -:4';
export const garden: Tune = {
  bpm: 152, gain: 1.11, echo: { steps: 3, fb: 0.22, vol: 0.4 },
  lead: { inst: 'flute', vol: 0.2, pan: 0.1, echo: 0.28, wobble: 9, glide: 0.015 }, lead2: { inst: 'brass', vol: 0.175, pan: -0.2, echo: 0.2, dual: 8, cut: 3200 },
  bass: { inst: 'growl', vol: 0.42, rel: 0.03, cut: 560 }, comp: { inst: 'nylon', vol: 0.21, pan: -0.35 }, riff: { inst: 'marimba', vol: 0.2, pan: 0.45, oct: 1, echo: 0.2 },
  kit: { kick: 0.48, rim: 0.22, hat: 0.15, wood: 0.13, conga: 0.22, pop: 0.12, crash: 0.13, clap: 0.22, snare: 0.24, open: 0.1, shaker: 0.12, brush: 0.2 },
  parts: {
    I: { chords: 'F|Dm|Gm7|C7', comp: '..x...x...x...x.', bass: '1-..3-..5-..a-..', drums: { hat: ska.hat, pop: '........5.......|............5.7.' }, fill: { snare: '....5..5..5.7579' }, hot: { riff: '8.5.0.5.8.5.3.5.' } },
    A: { chords: row, lead: hook, bass: '1-..3-..5-..3-a-|1-..5-..8-..5-a-', comp: '..x...x...x...x.', drums: { ...ska, crash: '6...............|................|................|................' }, half: { conga: '........5.7.5.77' }, fill: { snare: '......5.5.5.7579' },
      hot: { lead2: under, drums: { open: '..6...6...6...6.', clap: '....6.......6...' } } },
    a: { chords: row, lead: hook, lead2: drops, bass: '1-.13-.35-.53-a-|1-.15-.58-.85-a-', comp: '..x...x...x...x.', riff: '................|........8.5.3.5.', drums: { ...ska, conga: '..5...7...5..75.' }, half: { snare: '........5.5.7.7.' }, fill: { conga: '....5.7.5.7.7579', pop: '........5.5.7.7.' },
      hot: { drums: { open: '..6...6...6...6.', clap: '....6.......6...', shaker: '5353535353535353' } } },
    B: { chords: 'F,Gm7|Bb,C7|F|Dm|F,Gm7|Bb,C7|Gm7,C7|F', lead2: refrain, lead: '-:16 | -:16 | -:8 -:2 c6:2 a5:2 f5:2 | -:8 -:2 a5:2 f5:2 d5:2 | -:16 | -:16 | -:16 | -:16',
      bass: '1-1-5-5-1-1-5-a-', comp: '..x...x...x...x.', drums: { kick: '8...8...8...8...', snare: '....7.......7...', open: '..6...6...6...6.', hat: '6.4.6.4.6.4.6.4.', crash: '8...............|................|................|................' }, half: { conga: '........5.7.7.77' }, fill: { snare: '..5...5.5.5.7799' },
      hot: { riff: '1.5.8.0.8.5.8.0.', drums: { clap: '....6.......6..5', shaker: '5353535353535353' } } },
    // the watering can: marimba drips, flute shakes off
    D: { chords: 'Dm|Gm7|C7|F|Dm|Gm7|C7|C7', lead: '-:8 -:2 a5:2 f5:2 d5:2 | -:16 | -:8 -:2 bb5:2 g5:2 e5:2 | -:16 | d5:2 f5:2 a5:4 -:8 | d5:2 g5:2 bb5:4 -:8 | e5:2 g5:2 bb5:2 g5:2 c6:2 bb5:2 g5:2 e5:2 | c6:2 -:2 c6:2 -:2 c6:2 bb5:2 g5:4',
      bass: '1-----5-8-----a-', riff: '1.5.8...........|0.8.5.8.3.5.8.5.', comp: '......x.......x.', drums: { brush: '4...6...4...6...', wood: '..5...5...5..5..', pop: '....5.......5...|..............5.' }, half: { conga: '....5...5.7.5.77' }, fill: { snare: '4.4.5.5.55667799', kick: '8...8...8...8...' },
      hot: { drums: { kick: '8...8...8...8...', open: '..6...6...6...6.' } } },
  }, form: 'IAaBDaB',
};
