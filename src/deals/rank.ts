import { rank, suit } from '../cards/rules';

const categories = ['High card', 'One pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush',
  'Full house', 'Four of a kind', 'Straight flush'];
export const high = (card: number) => rank(card) === 1 ? 14 : rank(card);

// Compare category first, then each significant rank in order. All kickers
// count; suits never break a tie. Short hands are for the live display only.
function score(hand: number[]) {
  const counts = new Map<number, number>();
  for (const card of hand) counts.set(high(card), (counts.get(high(card)) ?? 0) + 1);
  const values = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)! || b - a);
  const [a, b] = values.map(v => counts.get(v));
  const flush = hand.length === 5 && hand.every(c => suit(c) === suit(hand[0]));
  const straight = values.length === 5 && (values[0] - values[4] === 4 ? values[0]
    : values[0] === 14 && values[1] === 5 && values[4] === 2 ? 5 : 0);
  const tier = straight && flush ? 8 : a === 4 ? 7 : a === 3 && b === 2 ? 6 : flush ? 5
    : straight ? 4 : a === 3 ? 3 : a === 2 && b === 2 ? 2 : a === 2 ? 1 : 0;
  const key = (straight ? [straight] : values).reduce((total, v, i) => total + v * 15 ** (4 - i), tier * 15 ** 5);
  return { key, tier, label: tier === 8 && straight === 14 ? 'Royal flush' : categories[tier], cards: hand };
}

// At most 21 distinct five-card subsets, including playing the board in Hold’em.
export function best(hand: number[]): ReturnType<typeof score> {
  if (hand.length <= 5) return score(hand);
  let winner = score(hand.slice(0, 5));
  for (let i = 0; i < hand.length; i++) {
    for (let j = i + 1; j < hand.length; j++) {
      const candidate = score(hand.filter((_, k) => k !== i && k !== j));
      if (candidate.key > winner.key) winner = candidate;
    }
  }
  return winner;
}
