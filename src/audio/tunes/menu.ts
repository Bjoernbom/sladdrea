import type { Tune } from '../tunes';
import { MOTIF, up, upChords } from './motif';

// ------------------------------------------------------------------ menu: "Gratis pepparkaka i entrén"
// Lift music with good manners. Then the lift goes one floor too far, and nobody mentions it.
const soft = { brush: '4...7.3.4...7.3.', kick: '6.........4.....', hat: '..3...4...3...4.' };
const m = up(MOTIF, 3);
const verse = `${m} | g5:4 -:2 bb4:2 eb5:4 g5:2 f5:2 | eb5:4 g5:2 eb5:2 a4:2 c5:2 eb5:4
  | ${m} | eb5:4 b4:4 d5:2 f5:2 ab5:4 | g5:4 eb5:2 bb4:2 eb5:4 -:4`;
const row = 'Eb,Fm7|Ab,Bb7|Ebmaj7|Cm7,F9|Eb,Fm7|Ab,Bb7|Abm6,Bb7|Eb6';
const answer = `-:16 | -:16 | -:8 bb5:4 g5:4 | -:8 c6:4 a5:4 | bb4:8 c5:8 | c5:8 bb4:8 | b4:8 bb4:8 | -:8 g4:2 bb4:2 eb5:4`;
export const menu: Tune = {
  bpm: 110, gain: 0.97, swing: [2, 0.61], echo: { steps: 6, fb: 0.25, vol: 0.5 },
  lead: { inst: 'vibes', vol: 0.5, pan: 0.15, echo: 0.3 }, lead2: { inst: 'flute', vol: 0.17, pan: -0.25, echo: 0.35, wobble: 8 },
  bass: { inst: 'sub', vol: 0.4, rel: 0.05 }, comp: { inst: 'ep', vol: 0.12, pan: -0.15, rel: 0.12 }, riff: { inst: 'nylon', vol: 0.24, pan: 0.4, oct: 1 },
  kit: { brush: 0.36, kick: 0.45, hat: 0.22, rim: 0.2, clink: 0.13, conga: 0.18, shaker: 0.12 },
  parts: {
    I: { chords: 'Ebmaj7|Fm7,Bb7', bass: '1-----5-8---5-a-', comp: 'x-----x-........', riff: '..5.8.0.8.5.3.5.', drums: { brush: soft.brush }, fill: { conga: '........5.6.5.7.' } },
    A: { chords: row, lead: verse, bass: '1---..5-8---5-a-|1---..5-3---5-a-', comp: '......x-....x---|..x-..x-......x-', drums: soft, half: { rim: '........5..5..6.' }, fill: { conga: '........5.6.5.7.' } },
    B: { chords: 'Cm7|F9|Bb7|Ebmaj7|Abmaj7|Adim7|Gm7,C7|Fm7,Bb7',
      lead2: `g5:3 g5:1 eb5:4 c5:4 eb5:4 | a5:6 g5:2 eb5:8 | f5:3 f5:1 d5:4 bb4:4 d5:4 | g5:6 f5:2 d5:8
        | c6:3 c6:1 ab5:4 g5:4 eb5:4 | c6:4 a5:2 gb5:2 eb5:4 c5:4 | bb5:4 g5:2 d5:2 e5:4 bb5:4 | ab5:2 f5:2 c5:4 bb5:2 ab5:2 f5:2 d5:2`,
      lead: '-:16 | -:8 -:2 c5:2 eb5:2 a5:2 | -:16 | -:8 -:2 bb4:2 d5:2 g5:2 | -:16 | -:16 | -:16 | -:16',
      bass: '1-----5-8-----a-', comp: '..x---..x-....x-', riff: '1.5.8.0.8.5.3.5.', drums: { brush: '3.3.7.3.3.3.7.3.', kick: '6.....3...4.....', rim: '..4...4.....4...' }, fill: { conga: '....5.5.6.6.7.7.' } },
    C: { chords: row, lead: verse, lead2: answer, bass: '1-..5-8-3-..5-a-', comp: '......x-....x---|..x-..x-......x-', riff: '................|........5.8.3.0.', drums: { ...soft, shaker: '3.5.3.5.3.5.3.5.', rim: '....5.......5...' }, half: { conga: '........5.6.5.7.' } },
    // the lift stops between two floors
    D: { chords: 'Ebmaj7|Ebmaj7|Cm7,F#7|B7', bass: '1-----5-8-----a-', comp: '..x-........x-..', lead: '-:4 g5:2 eb5:2 -:8 | -:4 g5:2 eb5:2 -:8 | -:4 g5:2 eb5:2 -:4 e5:2 c#5:2 | -:4 f#5:2 d#5:2 -:4 a5:2 f#5:2', drums: { brush: soft.brush, clink: '................|................|........7.......|7.......7.......' }, fill: { conga: '5...5...6.6.7.7.' } },
    U: { chords: upChords(row, 1), lead: up(verse, 1), lead2: up(answer, 1), bass: '1-..5-8-3-..5-a-', comp: '..x-..x-......x-', riff: '1.5.8.0.8.5.8.5.', drums: { ...soft, shaker: '3.5.3.5.3.5.3.5.', rim: '..4...4.....4..4' }, half: { conga: '........5.6.5.7.' } },
    R: { chords: 'Fm7|Bb7', lead: '-:4 ab5:2 f5:2 -:4 c5:4 | -:4 ab5:2 f5:2 -:4 d5:4', bass: '1-----5-8-----a-', comp: '..x-........x-..', drums: { brush: soft.brush, clink: '7...............|................' }, fill: { conga: '....5...5.6.7.7.' } },
  }, form: 'IABCDUR',
};
