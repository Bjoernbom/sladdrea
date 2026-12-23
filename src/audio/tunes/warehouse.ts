import type { Tune } from '../tunes';
import { MOTIF_MINOR, up } from './motif';

// ------------------------------------------------------------------ warehouse: "Gång 42, fack 9"
// Funk for forklift and pallet rack: the synth asks for the aisle, the horns answer with the shelf.
const groove = { boom: '9..5..7.....7...|9..5..7...6...4.', snare: '....9..2.3..9..3', hat: '7353735373537363', clang: '...............5|..........6.....' };
const row = 'Em7|A7|Em7|D,B7|Em7|A7|Cmaj7|B7';
const ask = `e5:3 d5:1 e5:2 g5:2 -:8 | e5:3 d5:1 c#5:2 a4:2 -:8 | e5:3 d5:1 e5:2 g5:2 -:2 b5:2 a5:2 g5:2 | a5:2 f#5:2 d5:2 a4:2 d#5:2 f#5:2 b4:4
  | e5:3 d5:1 e5:2 g5:2 -:8 | e5:3 d5:1 c#5:2 a4:2 -:8 | g5:3 g5:1 e5:2 c5:2 -:2 b4:2 c5:2 e5:2 | d#5:2 -:2 f#5:2 -:2 a5:2 b5:1 a5:1 f#5:4`;
const reply = `-:8 -:2 b4:1 -:1 d5:2 e5:2 | -:8 -:2 g4:1 -:1 a4:2 c#5:2 | -:16 | -:16 | -:8 -:2 b4:1 -:1 d5:2 e5:2 | -:8 -:2 c#5:1 -:1 e5:2 g5:2 | -:16 | -:16`;
const m = up(MOTIF_MINOR, 4);
const refrain = `${m} | e5:6 g5:2 b5:6 -:2 | d5:4 b4:2 d5:2 g5:6 -:2 | ${m} | g5:4 e5:4 a5:4 f#5:4 | e5:2 -:2 e5:2 -:2 b5:4 -:4`;
export const warehouse: Tune = {
  bpm: 120, gain: 1.02, pump: 0.18, echo: { steps: 3, fb: 0.28, vol: 0.4 },
  lead: { inst: 'square', vol: 0.18, pan: 0.05, echo: 0.22, dual: 8, cut: 3000, glide: 0.02 }, lead2: { inst: 'brass', vol: 0.21, pan: -0.12, echo: 0.22, dual: 10, cut: 3800 },
  bass: { inst: 'growl', vol: 0.5, rel: 0.015, cut: 1100 }, riff: { inst: 'nylon', vol: 0.32, pan: 0.42, oct: 1 }, comp: { inst: 'square', vol: 0.08, pan: -0.38, rel: 0.012, cut: 2600 },
  kit: { boom: 0.55, open: 0.13, hat: 0.13, clap: 0.26, clang: 0.17, chain: 0.13, crash: 0.18, snare: 0.32, tom: 0.32, shaker: 0.13 },
  parts: {
    I: { chords: 'Em7|Em7|Em7|B7', bass: '1..1..8.1.1.5.7.|1..1..8.7.5.3.a.', drums: { boom: groove.boom, hat: groove.hat, clang: '7..7..7...7.....|7..7..7.....5.5.' }, fill: { snare: '....7..5.5.57799' }, hot: { riff: '..5.8.5...5.8.7.' } },
    A: { chords: row, lead: ask, lead2: reply, bass: '1..1..8.1.1.5.7.|1..1..8.7.5.3.a.', drums: { ...groove, crash: '8...............|................|................|................' }, half: { snare: '....9..5..5.7.77' }, fill: { snare: '....9...5.5.7799', tom: '........7.5.7...' },
      hot: { riff: '8.5.7.5.8.5.7.5.', drums: { open: '..5...5...5...5.' } } },
    B: { chords: 'Cmaj7,Gmaj7|Am7,B7|Em|G|Cmaj7,Gmaj7|Am7,B7|C,D|Em', lead2: refrain, lead: '-:16 | -:16 | -:8 -:2 b4:1 d5:1 e5:2 b4:2 | -:8 -:2 g4:1 b4:1 d5:2 b4:2 | -:16 | -:16 | -:16 | -:16',
      bass: '1.1.8.1.1.1.8.a.', comp: '..x...x...x...x.', drums: { boom: '9...7...9...7..5', snare: '....9.......9...', open: '..6...6...6...6.', hat: '7.3.7.3.7.3.7.33', crash: '8...............|................|................|................' }, half: { tom: '........7.7.6.5.' }, fill: { boom: '9...9...9...9...', clang: '7...7...7...7...', snare: '..5...5...5.7799' },
      hot: { riff: '1580158015801580', drums: { clap: '....7.......7..5', shaker: '5353535353535353' } } },
    a: { chords: row, lead: ask, lead2: reply, bass: '1..1.18.1.11.57a|1..1.18.7.5535.a', comp: '..x..x....x..x..', riff: '........8.5.7.5.', drums: { ...groove, clap: '....6.......6...', chain: '..........6...6.' }, half: { snare: '....9..5..5.7.77' }, fill: { snare: '....9...5555779.', clang: '..............7.' },
      hot: { drums: { open: '..5...5...5...5.', shaker: '3535353535353535' } } },
    // someone has left the forklift running
    D: { chords: 'Em|Em|Em|Em|C|D|B7|B7', lead: '-:16 | -:8 -:4 b4:2 d5:2 | e5:2 -:14 | -:8 -:4 d5:2 b4:2 | c5:6 g4:2 e5:8 | d5:6 a4:2 f#5:8 | d#5:2 -:2 d#5:2 -:2 f#5:2 -:2 f#5:2 -:2 | a5:2 -:2 a5:2 -:2 b5:1 a5:1 f#5:1 d#5:1 b4:2 -:2',
      bass: '1.....8.......7.|1..1..8.7.5.3.5.', drums: { boom: '9.......9.......|9.....9...9.....', clang: '..5..7..5..7..5.|..5..7....7.7...', chain: '....6.......6...', hat: '..3...3...3...3.' }, half: { tom: '....5...7.7.5.5.' }, fill: { snare: '4444555566778899', boom: '9...9...9.9.9999' },
      hot: { riff: '1.5.8.5.0.5.8.5.', drums: { snare: '....9.......9...' } } },
  }, form: 'IABaDAB',
};
