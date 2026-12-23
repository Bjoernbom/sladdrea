/**
 * The shop's own two bars: down a third, three steps up, and home by way of the dominant. The aisle sings it (SFX "song"),
 * the menu and the podium play it straight, and every race tune has it in the refrain in its own rhythm and mode.
 * Fits the chords I,ii | IV,V7 in major and VI,IIImaj7 | iv,V7 in minor.
 */
export const MOTIF = 'c5:6 a4:2 d5:4 e5:4 | f5:2 e5:2 c5:4 g4:2 b4:2 d5:2 b4:2';
export const MOTIF_MINOR = 'c5:6 ab4:2 d5:4 eb5:4 | f5:2 eb5:2 c5:4 g4:2 b4:2 d5:2 b4:2';

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const shift = (name: string, n: number): [string, number] => {
  const k = NAMES.indexOf(({ Db: 'C#', 'D#': 'Eb', Gb: 'F#', 'G#': 'Ab', 'A#': 'Bb' } as Record<string, string>)[name] ?? name) + n;
  return [NAMES[((k % 12) + 12) % 12], Math.floor(k / 12)];
};
/** Moves a melody n semitones. */
export const up = (line: string, n: number) => line.replace(/([a-g][#b]?)(\d)(?=:)/g, (_, p: string, o: string) => {
  const [q, d] = shift(p[0].toUpperCase() + p.slice(1), n); return q.toLowerCase() + (Number(o) + d);
});
/** Moves a chord row n semitones. */
export const upChords = (row: string, n: number) => row.replace(/(^|[|,])([A-G][#b]?)/g, (_, s: string, p: string) => s + shift(p, n)[0]);
