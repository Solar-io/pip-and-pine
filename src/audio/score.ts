import { sections, type Id } from '../contract';
import { moods, type Mood, type Piece } from './pieces';
import type { Strike } from './voices';

export type Score = Mood;

export function arrangement(id: Id): Score {
  if (id === 'rally' || id === 'overcrest') return 'race';
  if (id === 'angler') return 'table'; // unhurried, for a long afternoon on the water
  if (id === 'tansy') return 'wander';
  if (id === 'mudpie') return 'derby';
  if (id === 'rustwood') return 'timberline';
  if (id === 'rush') return 'rapids';
  if (id === 'rumble') return 'stadium';
  if (id === 'thunderbell') return 'bellbout';
  if (id === 'runner' || id === 'climb') return 'trail';
  const has = (key: keyof typeof sections) => sections[key].some((k) => k === id);
  if (has('Arcade')) return 'arcade';
  if (has('Tower defense')) return 'defense';
  if (has('Card games')) return 'parlour';
  if (has('Board games')) return 'boards';
  if (has('Puzzles')) return 'puzzle';
  if (has('Dice games')) return 'dice';
  return 'table';
}

// How one tune grows and falls away before the next one in its mood takes over.
// Each part is eight bars: which section, and who is playing.
export const form = [
  { use: 'A', part: 'intro' },
  { use: 'A', part: 'tune' },
  { use: 'A', part: 'full' },
  { use: 'B', part: 'tune' },
  { use: 'A', part: 'answer' },
  { use: 'B', part: 'full' },
  { use: 'B', part: 'breath' },
  { use: 'A', part: 'full' },
  { use: 'A', part: 'outro' },
] as const;
type Part = (typeof form)[number]['part'];

const names: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const pitch = (name: string) => {
  const shift = name[1] === '#' ? 1 : name.length > 2 && name[1] === 'b' ? -1 : 0;
  return names[name[0].toLowerCase()] + shift;
};
const note = (token: string) => (token === '.' ? 0 : pitch(token) + 12 * (Number(token.at(-1)) + 1));
const shapes: Record<string, number[]> = {
  '': [0, 4, 7], m: [0, 3, 7], '7': [4, 10, 12], m7: [3, 7, 10], maj7: [4, 7, 11], '6': [4, 7, 9], m6: [3, 7, 9],
};
export function chord(name: string) {
  const [, letter, accidental = '', kind] = /^([A-G])([#b]?)(.*)$/.exec(name)!;
  const root = (names[letter.toLowerCase()] + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0) + 12) % 12;
  // Bass between E2 and E-flat3; chord notes folded into the octave above G3.
  return { root: 40 + ((root + 8) % 12), tones: shapes[kind].map((n) => 55 + ((root + n + 5) % 12)).sort((a, b) => a - b) };
}

type Bar = ReturnType<typeof chord> & { line: number[] };
const parsed = new Map<Piece, Record<'A' | 'B', Bar[]>>();
export function bars(piece: Piece) {
  let found = parsed.get(piece);
  if (!found) {
    const read = ({ chords, tune }: Piece['A']) => {
      const lines = tune.split('|');
      return chords.split(' ').map((name, i) => ({ ...chord(name), line: lines[i].split(' ').map(note) }));
    };
    parsed.set(piece, (found = { A: read(piece.A), B: read(piece.B) }));
  }
  return found;
}

const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
const steps = (piece: Piece) => piece.style.bass.length;
const length = (piece: Piece) => form.length * 8 * steps(piece);
export const cycle = (mood: Score) => moods[mood].reduce((sum, piece) => sum + length(piece), 0);

// A pure function of the step number: pausing and resuming picks up the same bar.
// `combat` adds the war drums while a tower-defense wave is on the field.
// Returns the step's duration in seconds (every tune counts in eighth notes).
export function step(mood: Score, index: number, play: Strike, combat = false) {
  const list: Piece[] = moods[mood];
  const round = Math.floor(index / cycle(mood));
  let at = index % cycle(mood), pick = 0;
  while (at >= length(list[pick])) at -= length(list[pick++]);
  const piece = list[pick], style = piece.style, count = steps(piece);
  const section = Math.floor(at / (8 * count));
  const bar = Math.floor(at / count) % 8;
  const i = at % count;
  const time = 30 / piece.tempo;
  const { use, part } = form[section];
  // Later visits to the whole playlist trade the two lead instruments.
  const lead = round % 2 ? style.answer : style.lead;
  const answer = round % 2 ? style.lead : style.answer;
  const { root, tones, line } = bars(piece)[use][bar];
  const is = (...parts: Part[]) => parts.includes(part);
  const ending = part === 'outro' && bar === 7;

  const low = style.bass[i];
  if (low !== '.' && !(part === 'intro' && bar < 2) && !(ending && i)) {
    play('bass', hz(root + (low === 'f' ? 7 : low === 'o' ? 12 : 0)), .074);
  }
  const hand = style.chords[i];
  if (hand !== '.' && part !== 'breath' && !ending) {
    const level = style.comp === 'pad' ? .026 : .036;
    if (hand === 'x') tones.forEach((n, k) => play(style.comp, hz(n), level - k * .004, k * .012));
    else play(style.comp, hz(tones[(Number(hand) - 1) % tones.length]), level + .006);
  }
  // The breath holds only the chord under a sparse tune.
  if (part === 'breath' && !i) tones.forEach((n) => play('pad', hz(n), .022));

  const n = line[i];
  if (n && !(part === 'intro' && bar < 4)) {
    const voice = is('answer', 'outro') || (part === 'tune' && use === 'B') ? answer : lead;
    play(voice, hz(n), is('breath', 'intro') ? .052 : .078, i % 2 ? .012 : 0);
    // Full parts shadow the tune an octave away on the strong beats.
    if (part === 'full' && !(i % 4)) play(answer, hz(n > 72 ? n - 12 : n + 12), .024, .02);
  }
  // Between phrases the second voice answers with a chord note.
  if (part === 'answer' && bar % 2 && i === count - 2 && !n) play(lead, hz(tones[2] + 12), .036);

  const drum = style.drums[i];
  if (!is('intro', 'breath') && !ending) {
    if (drum === 'k') play('skin', 92, .092);
    else if (drum === 't') play('skin', 150, .058);
    else if (drum === 'h') play('sand', 520, .04);
    else if (drum === 'w') play('wood', 640, .032);
    // A small fill turns each full part into the next.
    if (part === 'full' && bar === 7 && i >= count - 3) play('skin', 110 + i * 14, .05);
  }
  if (combat) {
    if (!(i % 2)) play('skin', i % 4 ? 130 : 78, i ? .07 : .11);
    if (i === 3 || i === 7) play('sand', 700, .048, time / 2);
    if (!i && !(bar % 2)) play('horn', hz(root + 12), .056);
  }
  return time;
}
