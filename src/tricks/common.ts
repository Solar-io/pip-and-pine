// Card order, seeded deals and legal plays shared by the trick rules and their computer players.
import { rank, suit } from '../cards/rules';
import type { Play, TrickState } from './types';

export const CLUBS = 0, HEARTS = 2, SPADES = 3;
export const TWO_CLUBS = 1, QUEEN_SPADES = 50;
/** Ace high: 2–14. */
export const strength = (card: number) => rank(card) === 1 ? 14 : rank(card);
/** Display order: by suit, then 2 up to ace. */
export const order = (a: number, b: number) => suit(a) - suit(b) || strength(a) - strength(b);
export const sorted = (cards: number[]) => [...cards].sort(order);
export const points = (card: number) => suit(card) === HEARTS ? 1 : card === QUEEN_SPADES ? 13 : 0;
export const seats = [0, 1, 2, 3] as const;

export type Kind = 'spades' | 'hearts';
/** Hand 1 is dealt by chair 3, so chair 0 bids and leads first. */
export const dealerOf = (hand: number) => (hand + 2) % 4;

// Same seed and hand number, same deal. Changing this invalidates saved games.
export function dealt(seed: number, hand: number): number[][] {
  let a = (seed ^ Math.imul(hand, 0x9e3779b9)) >>> 0;
  const random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return seats.map(c => sorted(deck.slice(c * 13, c * 13 + 13)));
}

/** The play currently winning a non-empty trick. Only Spades has a trump. */
export function best(trick: Play[], kind: Kind): Play {
  let top = trick[0];
  for (const p of trick.slice(1)) {
    if (suit(p.card) === suit(top.card) ? strength(p.card) > strength(top.card)
      : kind === 'spades' && suit(p.card) === SPADES) top = p;
  }
  return top;
}

/** Cards a hand may play onto `trick` (empty to lead). */
export function playable(kind: Kind, hand: number[], trick: Play[], broken: boolean, first: boolean): number[] {
  let cards = hand;
  if (trick.length) {
    const follow = hand.filter(c => suit(c) === suit(trick[0].card));
    if (follow.length) cards = follow;
  } else if (kind === 'hearts' && first) {
    return hand.filter(c => c === TWO_CLUBS);
  } else if (!broken) {
    const trump = kind === 'spades' ? SPADES : HEARTS;
    const other = hand.filter(c => suit(c) !== trump);
    if (other.length) cards = other;
  }
  if (kind === 'hearts' && first) {
    const clean = cards.filter(c => !points(c));
    if (clean.length) return clean;
  }
  return [...cards];
}

export function legalNow(kind: Kind, s: TrickState & { phase: string; broken: boolean }): number[] {
  if (s.phase !== 'play') return [];
  const done = s.tricks.reduce((a, b) => a + b, 0);
  const trick = s.trick.length === 4 ? [] : s.trick;
  return playable(kind, s.hands[s.turn], trick, s.broken, done === 0);
}

/** Put a legal card down. Returns the changed table fields. */
export function playCard(kind: Kind, s: TrickState & { broken: boolean }, card: number) {
  const chair = s.turn;
  const hands = s.hands.map((h, c) => c === chair ? h.filter(x => x !== card) : h);
  const trick = [...(s.trick.length === 4 ? [] : s.trick), { chair, card }];
  const broken = s.broken || suit(card) === (kind === 'spades' ? SPADES : HEARTS);
  let { tricks, taken } = s;
  let winner: number | null = null;
  let turn = (chair + 1) % 4;
  if (trick.length === 4) {
    const w = best(trick, kind).chair;
    winner = turn = w;
    tricks = tricks.map((n, c) => c === w ? n + 1 : n);
    // Kept in the order played, leader first: valid() replays the hand from it.
    taken = taken.map((t, c) => c === w ? [...t, ...trick.map(p => p.card)] : t);
  }
  return { hands, trick, broken, tricks, taken, winner, turn };
}
