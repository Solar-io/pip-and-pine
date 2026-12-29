// What Spades, Hearts and Dominoes sound like: cards on cloth, ivory on walnut, and a short
// phrase when something happens that everybody at the table would look up for.
import type { Id } from '../contract';
import type { Dominoes } from '../dominoes/types';
import type { Hearts, Spades } from '../tricks/types';
import { QUEEN_SPADES } from '../tricks/common';
import type { Strike, Voice } from './voices';

type Note = [Voice, number, number, number?];
const suit = (card: number) => Math.floor(card / 13);

function tricks(id: 'spades' | 'hearts', action: { type: string; card?: number }, before: Spades | Hearts, after: Spades | Hearts): Note[] {
  if (action.type === 'deal') return Array.from({ length: 6 }, (_, k): Note => ['paper', 430 + (k % 2) * 260, .085, k * .058]);
  if (action.type === 'bid') return [['wood', 520, .1], ['wood', 700, .08, .09]];
  if (action.type === 'pass') return [0, .07, .14].map((delay, k): Note => ['paper', 560 + k * 90, .1, delay]);
  const card = action.card ?? 0, lead = after.trick[0]?.card ?? card;
  const notes: Note[] = [['paper', 490, .13], ['paper', 770, .08, .036], ['wood', 275, .08, .07]];
  if (card === QUEEN_SPADES && id === 'hearts') notes.push(['bell', 233, .09, .1], ['bell', 196, .09, .28]);
  else if (id === 'spades' && suit(card) === 3 && suit(lead) !== 3) notes.push(['skin', 110, .13, .06], ['stone', 390, .08, .07]);
  if (after.broken && !before.broken) notes.push(...(id === 'hearts' ? [['glass', 880, .07, .16], ['glass', 740, .06, .25], ['glass', 587, .06, .34]] : [['horn', 196, .07, .16], ['horn', 294, .06, .3]]) as Note[]);
  // The cards are gathered in.
  if (after.trick.length === 4) notes.push(['paper', 380, .08, .34], ['paper', 300, .07, .42], ['wood', 210, .07, .5]);
  if (after.phase === 'summary') {
    const { last } = after;
    if (last && 'moon' in last && last.moon !== null) [523, 659, 784, 1047, 1319].forEach((hz, k) => notes.push(['bell', hz, .08, .7 + k * .13]));
    else if (last && 'teams' in last) {
      const { contract, nil } = last.teams[0];
      notes.push(...(contract + nil >= 0 ? [['marimba', 523, .08, .7], ['marimba', 659, .08, .82], ['marimba', 784, .08, .94]] : [['reed', 330, .07, .7], ['reed', 262, .08, .9]]) as Note[]);
    }
  }
  return notes;
}

function bones(action: { type: string }, before: Dominoes, after: Dominoes): Note[] {
  if (action.type === 'variant' || action.type === 'deal') // turned face down and stirred
    return Array.from({ length: 9 }, (_, k): Note => ['stone', [430, 520, 380, 610, 470, 560, 400, 640, 500][k], .1 - k * .005, k * .062]);
  if (action.type === 'draw') return [['paper', 300, .08], ['stone', 470, .09, .07]];
  if (action.type === 'pass') return [['wood', 230, .13], ['skin', 120, .08, .004], ['wood', 230, .11, .17], ['skin', 120, .07, .174]]; // knock, knock
  const notes: Note[] = [['stone', 455, .14], ['wood', 640, .09, .01], ['skin', 140, .08, .012]];
  const scored = after.event?.scored ?? 0;
  for (let k = 0; k < Math.min(4, scored / 5); k++) notes.push(['bell', [659, 784, 988, 1175][k], .07, .15 + k * .1]);
  if (after.phase !== before.phase) notes.push(['stone', 380, .1, .24], ['stone', 330, .09, .32]);
  return notes;
}

/** False for any other game. */
export function bigTableCue(id: Id, action: unknown, play: Strike, before: unknown, after: unknown) {
  if (id !== 'spades' && id !== 'hearts' && id !== 'dominoes') return false;
  const a = action as { type: string };
  const notes = id === 'dominoes' ? bones(a, before as Dominoes, after as Dominoes) : tricks(id, a, before as Spades, after as Spades);
  for (const [voice, hz, level, delay] of notes) play(voice, hz, level, delay);
  return true;
}
