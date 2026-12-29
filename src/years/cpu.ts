// Computer rivals: one policy, choosing from what a person can see. It never reads the deck.
import { CAREERS, HOUSES, NOTE_DUE, ROADS, SPACES } from './board';
import type { Action, Player, Seat, State } from './types';

const BORROW = 50_000; // the most a rival borrows to buy a house

const net = (p: Player) => p.cash - p.loans * NOTE_DUE;

// Paydays still ahead on the road chosen, taking the first way at any later fork.
function paydays(p: Player) {
  let count = 0;
  for (let i: number | undefined = p.way ?? SPACES[p.at].next[0]; i !== undefined; i = SPACES[i].next[0])
    if (SPACES[i].kind === 'payday') count++;
  return count;
}

const best = <T>(list: T[], value: (x: T) => number) => list.reduce((b, x) => (value(x) > value(b) ? x : b));

export function choose(s: State, random: () => number = Math.random): Action {
  const seat = s.seat;
  if (s.stage === 'setup') return { type: 'begin', pieces: ['fox', 'owl'] };
  const p = s.players[seat];
  if (s.stage === 'road') {
    const [first, second] = ROADS.filter((r) => r.from === p.at).map((r) => r.to);
    let takeSecond: boolean;
    if (p.at === 0) takeSecond = random() < 0.5;
    else if (p.at === 50) takeSecond = random() < (CAREERS[p.career!].school ? 0.3 : 0.7); // Night School
    else {
      const leading = s.players.every((q) => net(q) <= net(p));
      takeSecond = random() < (leading ? 0.25 : 0.65); // Ridge Road
    }
    return { type: 'road', to: takeSecond ? second : first };
  }
  if (s.stage === 'career') {
    // Expected salary over the paydays left. Keeping the job adds a raise now, and a whole trip brings
    // about one more, so the average payday ahead sees half of the share still to come.
    const expected = (c: number) =>
      CAREERS[c].pay + CAREERS[c].raise * (p.raises + (c === p.career ? 1 : 0) + paydays(p) / 40);
    return { type: 'career', career: best(s.offer, expected) };
  }
  if (s.stage === 'house') {
    const affordable = s.offer.filter((h) => HOUSES[h].price <= p.cash + BORROW);
    const gain = (h: number) => (HOUSES[h].low + HOUSES[h].high) / 2 - HOUSES[h].price;
    return { type: 'house', house: affordable.length ? best(affordable, gain) : null };
  }
  if (s.stage === 'pick') {
    const others = s.players.map((_, i) => i as Seat).filter((i) => i !== seat);
    const top = Math.max(...others.map((i) => net(s.players[i])));
    const richest = others.filter((i) => net(s.players[i]) === top);
    return { type: 'pick', seat: richest[Math.floor(random() * richest.length)] };
  }
  return { type: 'spin' };
}
