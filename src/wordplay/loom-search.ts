import { loomAccepts, loomWords } from './loom-list';
import { axes, capacity, center, finished, goals, line, premium, preview, seat, size, step, touches, tradesLeft, value,
  type Loom, type LoomAction, type Stitch } from './loom-rules';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const all = (1 << 26) - 1;
const bit = (c: string) => 1 << (c.charCodeAt(0) - 65);

// For an empty square compute its perpendicular alphabet just once per turn.
// A perpendicular run is completely determined by old tiles plus this letter.
function alphabetAt(board: string, at: number, d: number) {
  const before = step(at, -d), after = step(at, d);
  const left = before >= 0 && board[before] !== '.' ? line(board, before, d).word : '';
  const right = after >= 0 && board[after] !== '.' ? line(board, after, d).word : '';
  if (!left && !right) return all;
  let mask = 0;
  for (const c of alphabet) if (loomAccepts(left + c + right)) mask |= bit(c);
  return mask;
}

// Index only short prefixes. Longer ones narrow the parent's sorted interval
// on demand instead of allocating a node for every suffix in the dictionary.
function bound(words: string[], text: string, lo: number, hi: number) {
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (words[mid] < text) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
const prefixes = new Map<string, [number, number]>();
function range(words: string[], prefix: string, lo: number, hi: number) {
  if (prefix.length <= 3) {
    const found = prefixes.get(prefix);
    if (found) return found;
  }
  const start = bound(words, prefix, lo, hi);
  const stop = words[start]?.startsWith(prefix) ? bound(words, prefix + '[', start, hi) : start;
  if (prefix.length <= 3) prefixes.set(prefix, [start, stop]);
  return [start, stop];
}
export type Candidate = { tiles: Stitch[]; score: number; rank: number; words: string[]; leave: string };

// Value a flexible next rack, avoid hanging big letters by fresh premiums,
// and hurry to shed expensive tiles as the public supply runs out.
function leaveValue(leave: string, remaining: number) {
  const vowels = [...leave].filter(c => 'AEIOU'.includes(c)).length;
  const costs = [...leave].reduce((sum, c) => sum + value(c), 0);
  if (!remaining) return -costs;
  const duplicates = leave.length - new Set(leave).size;
  return 4 * (leave.includes('?') ? 1 : 0) + 1.6 * (leave.includes('S') ? 1 : 0) -
    Math.abs(vowels - leave.length * .41) - duplicates * 1.4 - costs * (remaining < 10 ? .45 : .17) -
    (leave.includes('Q') && !leave.includes('U') ? 3 : 0);
}
function ranked(s: Loom, tiles: Stitch[], leave: string): Candidate | undefined {
  const check = preview(s, tiles);
  if (check.error) return;
  const remaining = s.bag.length;
  let rank = check.score + leaveValue(leave, remaining);
  if (!remaining && !leave) rank += 30;
  for (const t of tiles) for (const d of [1, -1, size, -size]) {
    const j = step(t.at, d);
    if (j >= 0 && check.board[j] === '.' && premium(j)) rank -= .4 + .22 * value(t.letter);
  }
  // Rotate a contested motif out from under the next player when possible.
  if (check.motif >= 0 && goals(s)[check.motif].bonus >= 6) rank += .8;
  return { tiles: tiles.slice(), score: check.score, words: check.words, leave, rank };
}

// Generate starts no farther from a connection than the rack can reach. A
// start walks existing letters for free; only empty squares consume a tile.
// Each start gets a slice before longer branches get another look. Ordered
// short extensions first, then every remaining length if no move was seen.
export function options(s: Loom, budget = 38000) {
  const result: Candidate[] = [];
  if (finished(s)) return result;
  const rack = s.hands[seat(s)];
  const board = s.board.toUpperCase(), opening = board[center] === '.';
  const words = loomWords(), draft: Stitch[] = [];
  const starts: { first: number; dir: number; anchor: number; needed: number }[] = [];
  const masks = new Map<number, number>();
  const seen = new Set<string>();
  let visits = 0, witnessOnly = false;
  for (const dir of axes) for (let i = 0; i < board.length; i++) {
    const prev = step(i, -dir);
    if (prev >= 0 && board[prev] !== '.') continue;
    let needed = 0;
    for (let j = i; j >= 0; j = step(j, dir)) {
      if (board[j] !== '.') continue;
      if (++needed > rack.length) break;
      if (opening ? j === center : touches(board, j)) {
        starts.push({ first: i, dir, anchor: j, needed });
        break;
      }
    }
  }
  starts.sort((a, b) => a.needed - b.needed);
  function extend(i: number, d: number, anchor: number, prefix: string, lo: number, hi: number, hand: string, stop: number) {
    if (i < 0 || visits >= stop || (witnessOnly && result.length)) return;
    const fixed = board[i] !== '.', next = step(i, d);
    if (!fixed && !hand) return;
    const key = d * 256 + i;
    let allowed = all;
    if (!fixed) {
      if (!masks.has(key)) masks.set(key, alphabetAt(board, i, d === size ? 1 : size));
      allowed = masks.get(key)!;
      if (!allowed) return;
    }
    const choices = fixed ? board[i] : new Set(hand);
    for (const tile of choices) {
      if (visits >= stop || (witnessOnly && result.length)) return;
      const rest = fixed ? hand : hand.replace(tile, '');
      for (const c of tile === '?' ? alphabet : tile) {
        if (!(allowed & bit(c))) continue;
        // In the proof scan, a matching physical tile always dominates a
        // wild: saving the wild can never remove a legal continuation.
        if (witnessOnly && tile === '?' && hand.includes(c)) continue;
        if (visits >= stop || (witnessOnly && result.length)) return;
        visits++;
        const word = prefix + c;
        const [from, end] = range(words, word, lo, hi);
        if (from === end) continue;
        if (!fixed) draft.push({ at: i, letter: tile === '?' ? c.toLowerCase() : c });
        if (i >= anchor && draft.length && words[from] === word && (next < 0 || board[next] === '.')) {
          // One tile intersecting two lines can be found in both directions.
          const id = draft.length === 1 ? `${draft[0].at}${draft[0].letter}` : '';
          if (!id || !seen.has(id)) {
            if (id) seen.add(id);
            const choice = ranked(s, draft, rest);
            if (choice) result.push(choice);
          }
        }
        if (end - from > 1 || words[from] !== word) extend(next, d, anchor, word, from, end, rest, stop);
        if (!fixed) draft.pop();
      }
    }
  }
  const slice = Math.max(1, Math.floor(budget / Math.max(1, starts.length)));
  const pending = [];
  for (const start of starts) {
    const stop = visits + slice;
    extend(start.first, start.dir, start.anchor, '', 0, words.length, rack, stop);
    if (visits >= stop) pending.push(start);
  }
  // Budget exhaustion is not a pass. Only when the fast scan found nothing,
  // prove absence (or find a witness) over the unfinished anchor intervals.
  // Each live prefix can now occur just once per start: its fixed letters
  // and greedy physical assignments determine the remaining rack. Bound the
  // witness scan by dictionary prefixes times 26 possible outgoing letters.
  const proofBound = 1 + size * words.length * alphabet.length;
  witnessOnly = true;
  for (const start of pending) {
    if (result.length) break;
    extend(start.first, start.dir, start.anchor, '', 0, words.length, rack, visits + proofBound);
  }
  return result;
}
export function computer(s: Loom): LoomAction {
  let best: Candidate | undefined;
  for (const c of options(s)) if (!best || c.rank > best.rank) best = c;
  if (best) return { type: 'play', tiles: best.tiles };
  if (finished(s)) return { type: 'pass' };
  if (s.bag.length && tradesLeft(s)) {
    const rack = [...s.hands[seat(s)]].filter(c => c !== '?').sort((a, b) => value(b) - value(a));
    if (rack.length) return { type: 'swap', letters: rack.slice(0, s.bag.length).join('') };
  }
  return { type: 'pass' };
}
