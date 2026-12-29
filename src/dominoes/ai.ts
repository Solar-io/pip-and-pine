// The computer player. It reads only what its chair could know: its own tiles, the line,
// the scores, how many tiles others hold, and what they showed they lacked (`voids`).
// It never looks at another hand, the boneyard's order or the seed.
import { ARMS, attach, dominoRules, fivesScore, isDouble, openEnds, pips, tableOf, type Table } from './rules';
import { TILES, type DominoAction, type Dominoes, type Move, type Variant } from './types';

const has = (tile: number, mask: number) => !!(mask & ((1 << TILES[tile][0]) | (1 << TILES[tile][1])));
const fits = (table: Table, tile: number, variant: Variant) => ARMS.some(end => attach(table, tile, end, variant));

function value(s: Dominoes, m: Move, unseen: number[]): number {
  const variant = s.variant!, n = s.chairs;
  const table = attach(tableOf(s.line, variant), m.tile, m.end, variant)!;
  const rest = s.hands[s.turn].filter(t => t !== m.tile);
  if (!rest.length || s.scores[s.turn] + m.score >= s.target) return 1e6 + m.score;

  // Points now, then weight off the hand, with doubles (hard to place) first.
  let v = m.score * 1.6 + pips(m.tile) * (variant === 'block' ? 0.6 : 0.45) + (isDouble(m.tile) ? 4 : 0);

  // Keep something playable and a spread of suits.
  const open = Object.values(openEnds(table));
  const playable = rest.filter(t => fits(table, t, variant)).length;
  v += playable * 1.5 - (playable ? 0 : 4);
  v += new Set(rest.flatMap(t => TILES[t])).size * 0.7;
  v += open.reduce((sum, p) => sum + rest.filter(t => TILES[t].includes(p)).length, 0) * 0.5;

  for (let step = 1; step < n; step++) {
    const chair = (s.turn + step) % n;
    const pool = unseen.filter(t => !has(t, s.voids[chair]));
    const held = Math.min(s.hands[chair].length, pool.length);
    const answers = pool.filter(t => fits(table, t, variant));
    // Chance that none of the tiles they could use is among the ones they hold.
    let stuck = 1;
    for (let i = 0; i < held; i++) stuck *= Math.max(0, pool.length - answers.length - i) / (pool.length - i);
    v += stuck * (step === 1 ? 7 : 3);

    // All Fives: what the next chair is likely to score off this table.
    if (variant === 'fives' && step === 1 && pool.length) {
      const chance = held / pool.length;
      const best = answers
        .map(t => Math.max(0, ...ARMS.map(end => {
          const reply = attach(table, t, end, variant);
          return reply ? fivesScore(reply, variant) : 0;
        })))
        .filter(points => points > 0)
        .sort((a, b) => b - a);
      let none = 1;
      for (const points of best) {
        v -= points * chance * none * 1.2;
        none *= 1 - chance;
      }
    }
  }
  return v;
}

export function chooseAction(s: Dominoes): DominoAction {
  if (s.phase === 'choose') return { type: 'variant', variant: 'draw' };
  if (s.phase !== 'play') return { type: 'deal' };
  const moves = dominoRules.legal(s);
  if (!moves.length) return s.variant !== 'block' && s.stock.length ? { type: 'draw' } : { type: 'pass' };
  const seen = new Set([...s.hands[s.turn], ...s.line.map(l => l.tile)]);
  const unseen = TILES.map((_, i) => i).filter(t => !seen.has(t));
  let best = moves[0], top = -Infinity;
  for (const m of moves) {
    const v = value(s, m, unseen);
    if (v > top) [best, top] = [m, v];
  }
  return { type: 'play', tile: best.tile, end: best.end };
}
