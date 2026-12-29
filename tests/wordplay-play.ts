// Run `bun tests/wordplay-play.ts` to repeat the paired seats. Opponents
// use the same public generation rules, not a fabricated stock of easy words.
import { dealRacks, setup, seat, computer, loomMove, loom, finished, preview, type Loom, type LoomAction } from '../src/wordplay/loom';
import { options, type Candidate } from '../src/wordplay/loom-search';
import { coord } from '../src/wordplay/ui';
import { openingLoom, contestedLoom, nearWinLoom } from './wordplay-fixtures';

export function seeded(seed: number) {
  let n = seed;
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}
export const begin = (seed: number) => setup(dealRacks(seeded(seed)));
export const play = (choice: Candidate): LoomAction => ({ type: 'play', tiles: choice.tiles });
export function describe(s: Loom, a: LoomAction) {
  if (a.type !== 'play') return a.type;
  const p = preview(s, a.tiles);
  if (p.error) throw Error(p.error);
  return `${p.words.join('/')} ${a.tiles.map(t => `${coord(t.at, 15)}=${t.letter}`).join(',')} +${p.score}`;
}
export function advance(s: Loom, action: LoomAction) {
  const next = loomMove(s, action);
  if (next === s) throw Error(`Illegal decision #${s.moves.length + 1}`);
  return next;
}

// Casual: short words from a small sample, take the best of the first four
// straightforward lines. Strategic: immediate score maximizer, full CPU budget.
// Both play, swap or pass, and neither sees the opposing rack or draw order.
function policy(s: Loom, style: 'casual' | 'strategic') {
  const list = options(s, style === 'casual' ? 6400 : undefined);
  if (!list.length) return computer(s);
  const basic = list.filter(c => c.tiles.length <= 4 && c.words.length <= 2 && !c.tiles.some(t => t.letter !== t.letter.toUpperCase()));
  const available = style === 'casual' ? (basic.length ? basic : list).slice(0, 4) : list;
  return play(available.reduce((a, b) => b.score > a.score ? b : a));
}
function paired(seed: number, style: 'casual' | 'strategic', cpu: number) {
  let s = begin(seed), lead = 0, reversals = 0, max = 0, changes = 0, passes = 0;
  const lines: string[] = [];
  while (!finished(s)) {
    const actor = seat(s), time = performance.now();
    const action = actor === cpu ? computer(s) : policy(s, style);
    if (actor === cpu) max = Math.max(max, performance.now() - time);
    const next = advance(s, action);
    if (action.type === 'swap') changes++;
    if (action.type === 'pass') passes++;
    const ahead = Math.sign(next.score[0] - next.score[1]);
    if (ahead && lead && ahead !== lead) reversals++;
    if (ahead) lead = ahead;
    if (seed === 1 && style === 'strategic' && cpu === 0 && (s.moves.length === 0 || s.moves.length === 13 || finished(next))) {
      const choices = options(s).sort((a, b) => b.rank - a.rank);
      const other = choices.find(c => describe(s, play(c)) !== describe(s, action) && c.words[0] !== choices[0].words[0]);
      lines.push(`  #${s.moves.length + 1} P${actor + 1} bag=${s.bag.length} ${s.score.join(':')} ${s.hands[actor]} · ${choices.length} options · ${describe(s, action)} vs ${other ? describe(s, play(other)) : 'none'} → ${next.score.join(':')}`);
    }
    s = next;
  }
  if (!loom.valid(JSON.parse(JSON.stringify(s)), 'together')) throw Error('Replay rejected');
  const margin = s.score[cpu] - s.score[1 - cpu];
  console.log(`seed=${seed} ${style} CPU=P${cpu + 1} ${s.score.join(':')} diff=${margin} turns=${s.moves.length} swaps=${changes} passes=${passes} leadChanges=${reversals} bag=${s.bag.length} ${s.idle === 4 ? 'standstill' : 'rack out'} maxCPU=${Math.round(max)}ms`);
  for (const line of lines) console.log(line);
  return Math.sign(margin);
}
// Compare continuations, not just a score table. Forks are legal, fully
// replayed histories on the very same draw. Never pass the leaves to CPU.
function decisions() {
  for (const recipe of [openingLoom, contestedLoom, nearWinLoom]) {
    const { state: s, action } = recipe();
    const choices = options(s).sort((a, b) => b.rank - a.rank);
    const first = preview(s, action.tiles).words[0];
    const other = choices.find(o => o.words[0] !== first);
    if (!other) throw Error('Need another legal line');
    console.log(`Seed 3 #${s.moves.length + 1} P${seat(s) + 1} bag=${s.bag.length} ${s.score.join(':')} · ${choices.length} options`);
    for (const a of [action, play(other)]) {
      const branch = advance(s, a);
      const reply = finished(branch) ? null : computer(branch);
      const after = reply ? advance(branch, reply) : branch;
      if (!loom.valid(after, 'together')) throw Error('Branch replay rejected');
      console.log(`  ${describe(s, a)} → ${branch.score.join(':')} · ${reply ? `${describe(branch, reply)} → ${after.score.join(':')}` : 'out'}`);
    }
  }
}
if (import.meta.main) {
  decisions();
  for (const style of ['casual', 'strategic'] as const) {
    const tally = [0, 0, 0];
    for (const seed of [1, 2, 3, 4, 5, 6]) for (const cpu of [0, 1]) tally[1 - paired(seed, style, cpu)]++;
    console.log(`CPU vs ${style}: ${tally.join('/')} W/T/L`);
  }
}
