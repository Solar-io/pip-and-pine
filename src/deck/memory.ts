import type { Game, Mode } from '../contract';
import { chairName, pace, seatStrip } from '../seats';
import { rank } from '../cards/rules';
import { back, element, face, nameOf } from '../cards/art';
import { present } from '../farkle-pace';
import { cards, control, index, keyboard, list, record, restore, shuffled, table } from './common';
import { delay, preferences } from './memory-speed';

export interface Memory {
  deal: number[];
  found: (number | null)[]; // one owner chair per rank, ace through eight
  up: number[];
  tries: number;
  together: boolean;
  // Saved only for tables of two to four; older saves have neither.
  chairs?: number;
  seen?: number[]; // the latest cards turned face up, two per try
}
export type Flip = number | 'continue'; // 'continue' turns a miss back over
let refocus = false; // the miss on show was picked from the keyboard
const SEEN = 12, RECALL = 8; // cards kept for the table's notes; fewer for a rival's memory
export const chairs = (s: Memory) => s.chairs ?? (s.together ? 2 : 1);
const mode = (s: Memory): Mode => s.together ? 'together' : 'solo';
const score = (s: Memory, seat: number) => s.found.filter(owner => owner === seat).length;
const left = (s: Memory) => s.found.filter(owner => owner === null).length;
const misses = (s: Memory) => s.tries - (8 - left(s)) - Number(s.up.length === 2);
// A miss changes seats only after everyone has seen the two cards.
const turn = (s: Memory) => misses(s) % chairs(s);
const same = (s: Memory, a: number, b: number) => rank(s.deal[a]) === rank(s.deal[b]);
function result(s: Memory) {
  if (left(s)) return null;
  const n = chairs(s);
  if (n === 1) return `All pairs in ${s.tries} tries!`;
  const scores = Array.from({ length: n }, (_, i) => score(s, i)), most = Math.max(...scores);
  const best = scores.flatMap((k, i) => k === most ? [i] : []);
  if (best.length > 1) return n === 2 ? 'Tie · four pairs each'
    : `Tie at ${most} · ${best.map(i => chairName(i, mode(s))).join(' & ')}`;
  const who = !s.together && !best[0] ? 'You win' : `${chairName(best[0], mode(s))} wins`;
  return n === 2 ? `${who} ${most}–${8 - most}!` : `${who} with ${most} pairs!`;
}
function valid(s: unknown): s is Memory {
  const sized = record(s, 'deal found up tries together chairs seen');
  if (!sized && !record(s, 'deal found up tries together')) return false;
  const state = s as unknown as Memory;
  if (sized && !(index(state.chairs, 5) && state.chairs > 1)) return false;
  const n = chairs(state);
  if (typeof state.together !== 'boolean' || !cards(state.deal, 16)
    || !state.deal.every(c => c < 26 && rank(c) <= 8) || !list(state.found, 8)
    || !state.found.every(owner => owner === null || index(owner, n))
    || !cards(state.up, 0, 2) || !index(state.tries, Number.MAX_SAFE_INTEGER)) return false;
  const missed = misses(state);
  if (missed < 0 || state.found.some(owner => owner !== null && missed < owner) || (!left(state) && state.up.length)
    || !state.up.every(i => i < 16 && state.found[rank(state.deal[i]) - 1] === null)
    || (state.up.length === 2 && same(state, state.up[0], state.up[1]))) return false;
  if (!sized) return true;
  const seen = state.seen!;
  if (!list(seen, state.up.length, SEEN + 1) || !seen.every(i => index(i, 16))) return false;
  const paired = seen.length - state.up.length;
  if (paired % 2 || paired > SEEN || !state.up.every((i, j) => seen[paired + j] === i)) return false;
  for (let i = 0; i < paired; i += 2) {
    const [a, b] = [seen[i] as number, seen[i + 1] as number];
    if (a === b || (same(state, a, b) && state.found[rank(state.deal[a]) - 1] === null)) return false;
  }
  return true;
}
/** What each chair's latest try came to, walked back from whose turn it is. */
function notes(s: Memory) {
  const n = chairs(s), said: string[] = Array(n).fill(''), seen = s.seen ?? [];
  let seat = turn(s), end = seen.length - s.up.length;
  if (s.up.length === 2) said[seat] = 'No match';
  for (; end >= 2; end -= 2) {
    const match = same(s, seen[end - 2], seen[end - 1]);
    if (!match) seat = (seat + n - 1) % n;
    const r = rank(s.deal[seen[end - 1]]);
    said[seat] ||= match ? `Matched ${r === 1 ? 'aces' : `${r}s`}` : 'No match';
  }
  return said;
}
/**
 * A computer knows only cards it has watched turn face up, and only the last
 * few. Anything else is a guess drawn from public counts.
 */
export function chooseFlip(s: Memory): Flip {
  if (s.up.length === 2) return 'continue';
  const hidden = s.deal.map((_, i) => i).filter(i => s.found[rank(s.deal[i]) - 1] === null && !s.up.includes(i));
  const past = (s.seen ?? []).slice(0, (s.seen?.length ?? 0) - s.up.length).slice(-RECALL);
  const known = [...new Set(past)].filter(i => hidden.includes(i));
  const pair = s.up.length ? known.find(i => same(s, i, s.up[0]))
    : known.find(i => known.some(j => i !== j && same(s, i, j)));
  if (pair !== undefined) return pair;
  const fresh = hidden.filter(i => !known.includes(i));
  const from = fresh.length ? fresh : hidden;
  // Scrambled, so guesses don't settle into a loop, yet the same after a reload.
  const mix = [s.tries, s.up.length, ...s.seen ?? []].reduce((h, i) => Math.imul(h ^ i + 1, 0x5bd1e995) >>> 0, 1);
  return from[(mix >>> 16) % from.length];
}
export const pairs: Game<Memory, Flip> = {
  id: 'pairs', name: 'Memory', modes: ['solo', 'together'], minutes: '2–5 min', noUndo: true,
  seats: { solo: [1, 2, 3, 4], together: [2, 3, 4] }, chairs,
  blurb: 'Remember the hidden cards and find all eight pairs.', preferences,
  pitch: 'Turn two cards at a time and match their ranks. Find all eight pairs in as few tries as possible, or collect the most pairs against computer rivals or friends.',
  rules: [
    'There are eight pairs from ace to eight. Tap two different face-down cards. Two of the same rank are a match, regardless of suit. Each two flips count as one try.',
    'Matched cards stay face up. After a miss, study the cards: they turn back over by themselves. Choose Slow, Medium or Fast in Settings. There is no time limit on your turn.',
    'Solo: find all eight pairs in as few tries as you can, or add up to three computer rivals. Together: two to four players share the screen and Player 1 starts. A match earns a pair and another turn. After a miss, play passes to the next player when the cards turn back. Most pairs wins; sharing the most is a tie.',
    'Computer rivals only know cards they have seen face up, and remember just the last few.', keyboard
  ],
  initial(m, n = m === 'together' ? 2 : 1) {
    const state = { deal: shuffled(Array.from({ length: 16 }, (_, i) => i % 8 + (i < 8 ? 0 : 13))),
      found: Array(8).fill(null), up: [], tries: 0, together: m === 'together' };
    return n > 1 ? { ...state, chairs: n, seen: [] } : state;
  },
  valid: (s, m) => valid(s) && m === mode(s),
  turn, result,
  cpu: chooseFlip,
  // Rival flips go at the rival pace; their misses stay up as long as yours do.
  cpuBeats(_root, _s, action) {
    const ms = () => action === undefined ? 400 : action === 'continue' ? delay() / pace().scale : 1700;
    return [{ get ms() { return ms(); }, show() {} }];
  },
  move(s, a) {
    if (!left(s)) return s;
    if (s.up.length === 2) return a === 'continue' ? { ...s, up: [] } : s;
    if (!index(a, 16) || s.up.includes(a)) return s;
    const r = rank(s.deal[a]) - 1;
    if (s.found[r] !== null) return s;
    const log = s.seen && { seen: [...s.seen, a] };
    if (!s.up.length) return { ...s, up: [a], ...log };
    const tries = s.tries + 1;
    if (log) log.seen = log.seen.slice(-SEEN);
    if (rank(s.deal[s.up[0]]) !== r + 1) return { ...s, tries, up: [...s.up, a], ...log };
    const found = s.found.slice();
    found[r] = turn(s);
    return { ...s, found, tries, up: [], ...log };
  },
  render(root, s, ctx) {
    const seat = turn(s), miss = s.up.length === 2, n = chairs(s), done = result(s);
    const rival = !s.together && seat > 0, name = (i: number) => chairName(i, mode(s));
    const stat = s.together && n === 2 ? `P1 · ${score(s, 0)}   P2 · ${score(s, 1)}` : `${8 - left(s)} / 8`;
    const next = (seat + 1) % n;
    const prompt = miss ? n === 1 ? 'No match.' : `No match. ${!s.together && !next ? 'You are' : `${name(next)} is`} next.`
      : s.up.length ? rival ? 'Looking for its twin…' : 'Find its twin.' : rival ? 'Choosing a card…' : 'Flip a card.';
    const status = n === 1 ? `${s.tries} ${s.tries === 1 ? 'try' : 'tries'} · ${prompt}`
      : s.together ? `${name(seat)} · ${prompt}` : `${seat ? `${name(seat)}’s` : 'Your'} turn · ${prompt}`;
    const { board, locked, send } = table(root, ctx, 'pairs', stat, status, done);
    if (n > 1) {
      const said = notes(s);
      board.append(seatStrip(Array.from({ length: n }, (_, i) => ({ name: name(i), info: `${score(s, i)} ${score(s, i) === 1 ? 'pair' : 'pairs'}`,
        note: said[i], active: !done && i === seat }))));
    }
    const grid = element('div', 'pd-memory');
    s.deal.forEach((card, i) => {
      const owner = s.found[rank(card) - 1], matched = owner !== null;
      const visible = matched || s.up.includes(i);
      const label = `Row ${Math.floor(i / 4) + 1}, column ${i % 4 + 1}, ${visible ? nameOf(card) : 'face down'}`;
      const key = `flip-${i}`;
      const btn = control(key, label + (matched ? n > 1 ? `, ${name(owner)}` : ', matched' : ''),
        !locked && !miss && !visible ? () => {
          if (s.up.length) refocus = !!document.activeElement?.matches(':focus-visible');
          send(i, `flip-${(i + 1) % 16}`);
        } : undefined);
      btn.append(visible ? face(card) : back());
      if (matched) {
        btn.classList.add('pd-found');
        btn.append(element('span', 'pc-count', n === 1 ? '✓' : s.together ? `P${owner + 1}` : name(owner)));
      } else if (visible) btn.classList.add('pc-selected');
      grid.append(btn);
    });
    board.append(grid);
    if (!miss || locked) return;
    // Waits out dialogs and backgrounding; a reload starts the reveal again.
    return present(board, [{ get ms() { return delay(); }, show() {} }], () => {
      // Every card is disabled during a miss, so keyboard focus has to be handed back.
      const hand = refocus && document.activeElement === document.body;
      refocus = false;
      send('continue', `flip-${s.up[0]}`);
      if (hand) restore(root, `flip-${s.up[0]}`);
    });
  }
};
