// Computer Hearts. Reads only its own hand and what everybody can see: the trick,
// cards already taken, scores. Never another hand, never the seed.
import { suit } from '../cards/rules';
import { HEARTS, QUEEN_SPADES, SPADES, best, legalNow, points, strength } from './common';
import type { Hearts, HeartsAction } from './types';

const bySuit = (hand: number[], s: number) => hand.filter(c => suit(c) === s);
const low = (cards: number[]) => cards.reduce((a, b) => strength(b) < strength(a) ? b : a);
const high = (cards: number[]) => cards.reduce((a, b) => strength(b) > strength(a) ? b : a);
const most = (cards: number[], score: (c: number) => number) => cards.reduce((a, b) => score(b) > score(a) ? b : a);

/** Three cards that would hurt most to keep. */
function pass(hand: number[]): number[] {
  const spades = bySuit(hand, SPADES);
  // Four or more small spades can shelter the queen.
  const guarded = spades.filter(c => strength(c) < 12).length >= 4;
  const danger = (c: number) => {
    const s = suit(c), r = strength(c), length = bySuit(hand, s).length;
    if (s === SPADES) return r >= 12 ? (guarded ? 4 : c === QUEEN_SPADES ? 40 : 30 + r - 12) : -10;
    if (s === HEARTS) return r >= 11 ? r + 8 : r - 4;
    // High cards in a short side suit, which also opens a void.
    return r + (length <= 3 ? (4 - length) * 4 : 0);
  };
  return [...hand].sort((a, b) => danger(b) - danger(a) || a - b).slice(0, 3);
}

function play(s: Hearts): number {
  const me = s.turn;
  const hand = s.hands[me];
  const legal = legalNow('hearts', s);
  if (legal.length === 1) return legal[0];
  const trick = s.trick.length === 4 ? [] : s.trick;
  const gone = new Set([...s.taken.flat(), ...trick.map(p => p.card), ...hand]);
  const unseen = (suitIndex: number) =>
    Array.from({ length: 13 }, (_, i) => suitIndex * 13 + i).filter(c => !gone.has(c));
  const queenOut = !gone.has(QUEEN_SPADES);

  // Someone holding every point so far is a moon threat once it is more than a stray heart.
  const held = s.taken.map(t => t.reduce((sum, c) => sum + points(c), 0));
  const owners = held.flatMap((n, c) => n ? [c] : []);
  const shooter = owners.length === 1 && owners[0] !== me && held[owners[0]] >= 5 ? owners[0] : -1;

  if (!trick.length) {
    if (shooter >= 0) {
      // Take a point off them with a heart nobody can beat.
      const sure = bySuit(legal, HEARTS).filter(c => unseen(HEARTS).every(x => strength(x) < strength(c)));
      if (sure.length) return high(sure);
    }
    // Draw out the queen with small spades when it cannot come back to us.
    const spades = bySuit(hand, SPADES);
    const probe = bySuit(legal, SPADES).filter(c => strength(c) < 12);
    if (queenOut && probe.length && !hand.includes(QUEEN_SPADES) && !spades.some(c => strength(c) > 12)) return high(probe);
    // Otherwise the card most likely to be beaten, favouring suits we can soon empty.
    return most(legal, c => {
      const others = unseen(suit(c));
      const above = others.filter(x => strength(x) > strength(c)).length;
      let value = others.length ? above / others.length * 20 : -20;
      value -= bySuit(hand, suit(c)).length + strength(c) * 0.3;
      if (c === QUEEN_SPADES || (suit(c) === SPADES && queenOut && strength(c) > 12)) value -= 30;
      return value;
    });
  }

  const top = best(trick, 'hearts');
  const following = suit(legal[0]) === suit(trick[0].card);
  const onTable = trick.reduce((sum, p) => sum + points(p.card), 0);
  const last = trick.length === 3;

  if (!following) {
    // Keep the points back from a shooter who is winning this one.
    if (shooter >= 0 && top.chair === shooter) {
      const clean = legal.filter(c => !points(c));
      if (clean.length) return high(clean);
    }
    if (legal.includes(QUEEN_SPADES)) return QUEEN_SPADES;
    const big = bySuit(legal, SPADES).filter(c => queenOut && strength(c) > 12);
    if (big.length) return high(big);
    const hearts = bySuit(legal, HEARTS);
    if (hearts.length) return high(hearts);
    return most(legal, c => strength(c) - bySuit(hand, suit(c)).length * 1.5);
  }

  const beats = (c: number) => strength(c) > strength(top.card);
  const under = legal.filter(c => !beats(c));
  const over = legal.filter(beats);
  if (shooter >= 0 && top.chair === shooter && over.length && (onTable || suit(trick[0].card) === HEARTS)) {
    const takers = over.filter(c => c !== QUEEN_SPADES);
    if (takers.length) return last ? low(takers) : high(takers);
  }
  // The first trick cannot hold points: get rid of the biggest club.
  if (s.tricks.every(n => !n)) return high(legal);
  // The queen goes under an ace or king of spades as soon as one is down.
  if (under.includes(QUEEN_SPADES)) return QUEEN_SPADES;
  const safe = legal.filter(c => c !== QUEEN_SPADES);
  if (last) {
    // Winning a clean trick is free, so shed the biggest card.
    if (!onTable && safe.length) return high(safe);
    if (under.length) return high(under);
    return high(safe.length ? safe : legal);
  }
  if (under.length) return high(under);
  const cheap = over.filter(c => c !== QUEEN_SPADES);
  // Forced over for now: stay low and hope somebody goes higher.
  return low(cheap.length ? cheap : legal);
}

export function heartsChoice(s: Hearts): HeartsAction {
  if (s.phase === 'pass') return { type: 'pass', cards: pass(s.hands[s.turn]) };
  if (s.phase === 'play') return { type: 'play', card: play(s) };
  return { type: 'deal' };
}
