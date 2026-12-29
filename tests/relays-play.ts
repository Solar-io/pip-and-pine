// bun tests/relays-play.ts [seeds per seat] — paired dice, no clock or global RNG override.
import { strict as assert } from 'node:assert';
import type { Seat } from '../src/contract';
import { best, other, total, type Teams } from '../src/relays/common';
import { choices, home, limit, pebble, race, type Dash } from '../src/relays/pebble';

export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}
type Style = 'cpu' | 'casual' | 'strategic';
function summary(
  teams: Teams,
  end: number,
  log: string[],
  events: Set<string>,
  leads: number[],
  alternatives: number,
) {
  const winner: Seat = teams[0].every((n) => n === end) ? 0 : 1;
  assert(teams[winner].every((n) => n === end));
  assert.equal(winner, (log.length - 1) % 2);
  // Count a reversal only when the winner trailed at a completed round
  // after the opening. The report uses a five-space deficit as its threshold.
  const behind = Math.max(0, ...leads.slice(5).map((lead) => (winner ? lead : -lead)));
  return { winner, turns: log.length, alternatives, behind, events: [...events], teams };
}

// Casual picks a legal action uniformly. Strategic maximizes the immediate
// distance margin, breaking close calls with finishes.
// Only count alternatives if at least two different public positions result.
export function match(id: 'pebble', seed: number, styles: [Style, Style]) {
  const rng = random(seed),
    casual = random(seed + 10000);
  const events = new Set<string>(),
    leads: number[] = [];
  let alternatives = 0;
  let s: Dash = { log: [], dice: [] };
  const die = () => Math.floor(rng() * 4) + 1;
  for (let i = 0; i < limit; i++) {
    const r = race(s.log)!;
    if (r.over) {
      assert(pebble.valid(s, 'together') && pebble.result(s, 'together'));
      return { state: s, ...summary(r.board, home, s.log, events, leads, alternatives) };
    }
    const seat = r.seat,
      style = styles[seat],
      foe = other(seat);
    if (!seat) leads.push(total(r.board[0]) - total(r.board[1]));
    s = { ...s, dice: [die(), die()] };
    const moves = choices(s);
    if (new Set(moves.map((m) => m.board.flat().join(','))).size > 1) alternatives++;
    const key =
      style === 'cpu'
        ? pebble.cpu!(s)
        : style === 'casual'
          ? moves[Math.floor(casual() * moves.length)].key
          : best(
              moves,
              (m) =>
                total(m.board[seat]) - total(m.board[foe]) + m.board[seat].filter((n) => n === home).length,
            ).key;
    const m = moves.find((x) => x.key === key)!;
    if (m.bump) events.add('bump');
    if (m.blocked) events.add('wall');
    if (m.jump) events.add('jump');
    if (m.steps.length > 1) events.add('split');
    const next = pebble.move(s, key);
    assert.notEqual(next, s);
    s = next;
  }
  throw new Error(`${id} stalled at seed ${seed}`);
}

if (import.meta.main) {
  const count = Number(process.argv[2] ?? 32);
  assert(Number.isSafeInteger(count) && count > 0);
  for (const id of ['pebble'] as const)
    for (const style of ['casual', 'strategic'] as const) {
      for (const seat of [0, 1] as const) {
        const games = Array.from({ length: count }, (_, i) =>
          match(id, i + 1, seat ? [style, 'cpu'] : ['cpu', style]),
        );
        const times = games.map((m) => m.turns);
        const reverse = games.filter((m) => m.behind >= 5);
        console.log(
          `${id} vs ${style}, CPU seat ${seat + 1}: ${games.filter((m) => m.winner === seat).length}/${count} wins; ` +
            `${Math.min(...times)}–${Math.max(...times)} plies, mean ${(total(times) / count).toFixed(1)}, ` +
            `${(total(games.map((m) => m.alternatives)) / count).toFixed(1)} with alternatives; ${reverse.length} reversals; ` +
            `${[...new Set(games.flatMap((m) => m.events))].sort().join(', ')}`,
        );
      }
    }
}
