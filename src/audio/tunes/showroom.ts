import type { Tune } from '../tunes';
import { MOTIF, up, upChords } from './motif';

// ------------------------------------------------------------------ showroom: "Pilen pekar åt soffan"
// Polite lift bossa. The brass gets in on the second floor and the whole thing comes off its rails, one key up.
const bossa = { surdo: '3...8.....3.8...', kick: '8.....5.8.....5.', shaker: '7353735373537353', rim: '7..7..7...7..7..|..7...7..7..7...' };
const samba = { surdo: '....9.......9..5', kick: '9..69..69..69..6', shaker: '7365736573657365', rim: '7.7..7.7.7..7.7.', snare: '..34..3...34..35' };
const hook = `f#5:3 f#5:3 a5:2 f#5:2 e5:2 d5:4 | d#5:3 d#5:3 f#5:2 d#5:2 c#5:2 b4:4 | e5:3 e5:3 g5:2 e5:2 d5:2 b4:4 | c#5:3 e5:3 g5:2 a5:6 -:2
  | f#5:3 f#5:3 a5:2 f#5:2 e5:2 d5:4 | a#4:3 c#5:3 e5:2 f#5:6 -:2`;
const first = hook + ' | b4:2 d5:2 f#5:2 d5:2 g#5:3 f#5:3 e5:2 | a5:4 g5:2 e5:2 c#5:4 -:4';
const second = hook + ' | g5:3 e5:3 b4:2 c#5:3 e5:3 g5:2 | f#5:2 d5:2 -:2 a4:2 d5:4 -:4';
const row1 = 'Dmaj7|B7|Em7|A7|Dmaj7|F#7|Bm7,E9|A7', row2 = 'Dmaj7|B7|Em7|A7|Dmaj7|F#7|Em7,A7|D6';
const m = up(MOTIF, 2);
const brass = `${m} | d5:4 f#5:4 a5:6 f#5:2 | e5:4 c#5:2 e5:2 g5:6 -:2 | ${m} | d5:3 bb4:3 d5:2 e5:3 g5:3 bb5:2 | a5:4 f#5:4 e5:2 c#5:2 a4:4`;
const rowB = 'D,Em7|G,A7|D|A7|D,Em7|G,A7|Gm6|D,A7';
const counter = `a4:8 d5:8 | a4:8 f#4:8 | g4:8 b4:8 | -:8 e5:2 c#5:2 a4:2 e4:2 | a4:8 d5:8 | e4:8 -:2 c#5:2 e5:2 c#5:2 | b4:8 e4:8 | a4:8 g4:4 -:4`;
const counter2 = counter.replace('b4:8 e4:8 | a4:8 g4:4 -:4', 'b4:8 a4:8 | a4:4 f#4:4 -:8');
export const showroom: Tune = {
  bpm: 132, gain: 1.01, swing: [1, 0.53], echo: { steps: 3, fb: 0.22, vol: 0.4 },
  lead: { inst: 'marimba', vol: 0.72, pan: 0.1, echo: 0.25 }, lead2: { inst: 'brass', vol: 0.185, pan: -0.15, echo: 0.2, dual: 7, cut: 3200 },
  bass: { inst: 'growl', vol: 0.42, rel: 0.03, cut: 620 }, comp: { inst: 'nylon', vol: 0.17, pan: -0.35 }, riff: { inst: 'ep', vol: 0.1, pan: 0.45, oct: 2, echo: 0.3 },
  kit: { surdo: 0.4, kick: 0.45, shaker: 0.13, rim: 0.2, conga: 0.22, crash: 0.15, snare: 0.2, clap: 0.2, clink: 0.14, tom: 0.28, open: 0.09, brush: 0.25 },
  parts: {
    I: { chords: 'Dmaj7|Em7,A7|Dmaj7|Em7,A7', bass: '1--.5.8-1--.5.a-', comp: 'x-.x-.x-..x-.x-.|..x-.x-.x-.x-.x-', riff: '5.8.0.8.5.8.0.8.', drums: { shaker: bossa.shaker, rim: bossa.rim, clink: '7...............|................|................|................' }, fill: { conga: '....5.5.7.5.7579' },
      hot: { drums: { kick: samba.kick } } },
    A: { chords: row1, lead: first, bass: '1--.5.8-1--.5.a-|1--.5.5-8--.5.a-', comp: 'x-.x-.x-..x-.x-.|..x-.x-.x-.x-.x-', drums: bossa, half: { conga: '........7.5.7.7.' }, fill: { conga: '......7.5.7.7579' },
      hot: { lead2: counter, drums: { open: '..5...5...5...5.', clap: '....6.......6...' } } },
    a: { chords: row2, lead: second, bass: '1--.5.8-1-1-5.a-|1--.5.5-8-8-5.a-', comp: 'x-.x-.x-..x-.x-.|..x-.x-.x-.x-.x-', riff: '........5.8.0.8.', drums: { ...bossa, conga: '..5...7...5..75.' }, half: { snare: '........5.5.7.7.' }, fill: { snare: '....5...5.5.7579', tom: '........7.7.8.8.' },
      hot: { lead2: counter2, drums: { open: '..5...5...5...5.', clap: '....6.......6...' } } },
    B: { chords: rowB, lead2: brass, lead: '-:16 | -:16 | -:8 -:2 a5:2 d6:2 a5:2 | -:8 -:2 g5:2 c#6:2 g5:2 | -:16 | -:16 | -:16 | -:16',
      bass: '1..11.5.8..81.a.', comp: 'x-.x-.x-x-.x-.x-', drums: { ...samba, crash: '8...............|................|................|................' }, half: { tom: '........7.5.7.5.' }, fill: { snare: '5.5.5.5.55557799', tom: '........8.7.6.5.' },
      hot: { riff: '8.0.8.5.8.0.8.5.', drums: { open: '..6...6...6...6.', clap: '....7.......7...' } } },
    // ding. Wrong floor.
    X: { chords: 'Bm7|E9|Cm7|F9,Bb7', lead: 'f#5:3 d5:3 b4:2 -:8 | g#5:3 e5:3 d5:2 -:8 | g5:3 eb5:3 c5:2 -:8 | a5:3 g5:3 eb5:2 d5:2 f5:2 ab5:4', bass: '1-------5-----a-', comp: '........x-.x-.x-', riff: '........8.5.3.5.', drums: { shaker: '5.3.5.3.5.3.5.3.', rim: '..........7..7..', clink: '................|................|8...............|................' }, fill: { surdo: '7...7...7.7.7777', snare: '....3.3.4.5.6789' },
      hot: { drums: { kick: '9...9...9...9...' } } },
    U: { chords: upChords(row2, 1), lead: up(second, 1), bass: '1.1.5.8-1.1.5.a-|1.1.5.5-8.8.5.a-', comp: 'x-.x-.x-..x-.x-.|..x-.x-.x-.x-.x-', riff: '5.8.0.8.5.8.0.8.', drums: { ...samba, crash: '8...............|................|................|................' }, half: { conga: '....5.5.7.5.7.7.' }, fill: { snare: '....5...5.5.7579', tom: '........7.7.8.8.' },
      hot: { lead2: up(counter2, 1), drums: { open: '..5...5...5...5.', clap: '....6.......6...' } } },
    V: { chords: upChords(rowB, 1), lead2: up(brass, 1), lead: '-:16 | -:16 | -:8 -:2 bb5:2 eb6:2 bb5:2 | -:8 -:2 ab5:2 d6:2 ab5:2 | -:16 | -:16 | -:8 -:2 c6:2 b5:2 ab5:2 | -:16',
      bass: '1..11.5.8..81.a.', comp: 'x-.x-.x-x-.x-.x-', riff: '1.5.8.5.0.5.8.5.', drums: { ...samba, conga: '..5..57...5..75.' }, half: { tom: '........7.5.7.5.' }, fill: { snare: '7...7...7.7.7777', kick: '9...9...9...9...' },
      hot: { drums: { open: '..6...6...6...6.', clap: '....7.......7...' } } },
    R: { chords: 'Em7|A7', lead: 'g5:3 e5:3 b4:2 -:8 | g5:3 e5:3 c#5:2 -:8', bass: '1-------5-----a-', comp: '........x-.x-.x-', drums: { shaker: bossa.shaker, clink: '8...............|................' }, fill: { conga: '....5...7.5.7579' }, hot: { drums: { kick: '9...9...9...9...' } } },
  }, form: 'IAaBXUVR',
};
