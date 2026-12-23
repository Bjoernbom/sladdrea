import type { Tune } from '../tunes';
import { MOTIF, up, upChords } from './motif';

// ------------------------------------------------------------------ results: "Kvitto, tack"
// The podium: a brass band with confetti in its instruments, playing the shop's motif as loud as it is allowed to.
const parade = { kick: '9...6.7.9...6.7.', snare: '4.3.8.344.3.8.35', clap: '....8.......8...', shaker: '5353535353535353' };
const m = up(MOTIF, 10 - 12);
const theme = `${m} | bb4:4 d5:4 f5:6 -:2 | eb5:4 c5:2 eb5:2 g5:6 f5:2 | ${m} | eb5:4 g5:4 f5:4 a5:4 | bb5:4 f5:2 f5:2 bb5:4 -:4`;
const row = 'Bb,Cm7|Eb,F7|Bb|Eb|Bb,Cm7|Eb,F7|Eb,F7|Bb';
const cheers = '-:16 | -:16 | -:8 -:2 f5:2 bb5:2 d6:2 | -:8 -:2 g5:2 bb5:2 eb6:2 | -:16 | -:16 | -:16 | -:8 -:2 d6:2 bb5:2 f5:2';
const song = `d5:4 d5:2 f5:4 d5:2 bb4:4 | f#5:4 f#5:2 a5:4 f#5:2 d5:4 | g5:4 g5:2 bb5:4 g5:2 d5:4 | f5:8 d5:4 -:4 | g5:4 g5:2 bb5:4 g5:2 eb5:4 | gb5:4 gb5:2 bb5:4 gb5:2 eb5:4 | f5:4 bb5:4 a5:4 f5:4 | c6:4 a5:4 f5:4 -:4`;
export const results: Tune = {
  bpm: 126, gain: 1, echo: { steps: 4, fb: 0.2, vol: 0.32 },
  lead: { inst: 'brass', vol: 0.25, pan: 0.05, echo: 0.22, dual: 8, cut: 3800 }, lead2: { inst: 'vibes', vol: 0.4, pan: 0.25, echo: 0.3 },
  bass: { inst: 'growl', vol: 0.44, rel: 0.04, cut: 560 }, comp: { inst: 'brass', vol: 0.075, pan: -0.3, rel: 0.03, cut: 2400 }, riff: { inst: 'marimba', vol: 0.22, pan: -0.45, oct: 1 },
  kit: { kick: 0.52, clap: 0.32, hat: 0.18, shaker: 0.15, crash: 0.2, snare: 0.24, tom: 0.34, open: 0.12, surdo: 0.35 },
  parts: {
    I: { chords: 'Eb,F7|Bb,F7', lead: 'eb5:2 eb5:2 g5:4 f5:2 f5:2 a5:4 | bb5:6 f5:2 a5:4 -:4', bass: '1---1---1---1-a-', comp: 'x-x-x---x-x-x---', drums: { kick: '9...9...9...9...', snare: '5.5.7...5.5.7...', crash: '9...............|9...............' }, fill: { tom: '........7.7.6.55' } },
    A: { chords: row, lead: theme, lead2: cheers, bass: '1---5-1-8---5-a-', comp: '..x-..x-..x-..x-', drums: { ...parade, crash: '9...............|................|................|................' }, half: { tom: '........7.5.7.5.' }, fill: { snare: '4.3.8.345.5.7579' } },
    // everybody links arms, including fourth place
    B: { chords: 'Bb|D7|Gm|Bb|Eb|Ebm|Bb,F|F7', lead2: song, bass: '1-----5-8---5-a-', comp: 'x---..x---..x-..', riff: '1.5.8.0.8.5.8.5.', drums: { kick: '8.....5.8.....5.', clap: '....6.......6...', shaker: parade.shaker, surdo: '....7.......7...' }, half: { snare: '........5.5.7.5.' }, fill: { snare: '5...5...55557799', tom: '........7.7.6.5.' } },
    a: { chords: row, lead: theme, lead2: cheers, bass: '1-1-5-1-8-8-5-a-', comp: '..x-..x-..x-..x-', riff: '8.5.8.0.8.5.8.0.', drums: { ...parade, open: '..6...6...6...6.', crash: '9...............|................|................|................' }, half: { tom: '........7.5.7.5.' }, fill: { snare: '4.3.8.345.5.7579', tom: '........7...7.7.' } },
    C: { chords: 'Gm|Eb|F7|G7', lead: '-:4 d5:2 d5:2 g5:4 -:4 | -:4 eb5:2 eb5:2 g5:4 -:4 | -:4 f5:2 f5:2 a5:4 -:4 | b5:8 g5:4 -:4', lead2: 'bb5:2 g5:2 -:12 | bb5:2 g5:2 -:12 | c6:2 a5:2 -:12 | -:16', bass: '1-..1-..1-..1-a-', drums: { surdo: '8...8...8...8...', snare: '4.3.4.3.4.3.4.34', clap: '....7...7.7.....' }, fill: { snare: '55556666777788.9', kick: '9...9...9...9...' } },
    // the last time round, one step up, for the photograph
    U: { chords: upChords(row, 2), lead: up(theme, 2), lead2: up(cheers, 2), bass: '1-1-5-1-8-8-5-a-', comp: '..x-..x-..x-..x-', riff: '8.5.8.0.8.5.8.0.', drums: { ...parade, open: '..6...6...6...6.', crash: '9...............|................|................|................' }, half: { tom: '........7.5.7.5.' }, fill: { snare: '7...7...7.......', kick: '9...9...9.......', tom: '7...7...7.......' } },
    R: { chords: 'C|F7', lead2: '-:4 e5:2 g5:2 c6:4 g5:4 | -:4 eb5:2 a5:2 c6:4 a5:4', bass: '1-----5-8-----a-', comp: 'x-----x-........', drums: { shaker: parade.shaker, clap: '....6.......6...' }, fill: { tom: '........7.7.6.55', snare: '....5...5.5.7579' } },
  }, form: 'IABaCUR',
};
