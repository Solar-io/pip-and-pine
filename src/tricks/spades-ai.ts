// Computer Spades. Reads only its own hand and what everybody can see: bids, tricks,
// cards already played, scores. Never another hand, never the seed.
import { suit } from '../cards/rules';
import { SPADES, best, legalNow, strength } from './common';
import type { Spades, SpadesAction } from './types';

const bySuit = (hand: number[], s: number) => hand.filter(c => suit(c) === s);
const low = (cards: number[]) => cards.reduce((a, b) => strength(b) < strength(a) ? b : a);
const high = (cards: number[]) => cards.reduce((a, b) => strength(b) > strength(a) ? b : a);
/** Cheapest card to give away: side suits before trumps, then the lowest. */
const cheap = (cards: number[]) => {
  const side = cards.filter(c => suit(c) !== SPADES);
  return low(side.length ? side : cards);
};

/** Nil is safe when every suit has enough small cards under its big ones. */
function nilSafe(hand: number[]): boolean {
  const trumps = bySuit(hand, SPADES);
  if (trumps.length > 3 || trumps.some(c => strength(c) > 10)) return false;
  let risk = 0;
  for (let s = 0; s < 3; s++) {
    const ranks = bySuit(hand, s).map(strength).sort((a, b) => a - b);
    for (const [i, r] of ranks.slice(0, 3).entries()) {
      const limit = [5, 9, 11][i];
      if (r > limit) risk += (r - limit) * (i === 0 ? 2 : 1) * (ranks.length >= 4 ? 0.5 : 1);
    }
  }
  return risk + trumps.filter(c => strength(c) > 7).length <= 3;
}

function estimate(hand: number[]): number {
  const trumps = bySuit(hand, SPADES);
  const n = trumps.length;
  let t = 0;
  for (const c of trumps) {
    if (strength(c) === 14) t += 1;
    else if (strength(c) === 13) t += n >= 2 ? 0.9 : 0.4;
    else if (strength(c) === 12) t += n >= 3 ? 0.7 : 0.2;
  }
  t += Math.max(0, n - 3) * 0.85;
  let ruffs = 0;
  for (let s = 0; s < 3; s++) {
    const side = bySuit(hand, s);
    const len = side.length;
    for (const c of side) {
      if (strength(c) === 14) t += len <= 6 ? 0.95 : 0.6;
      else if (strength(c) === 13) t += len >= 2 && len <= 5 ? 0.65 : 0.2;
      else if (strength(c) === 12 && len >= 3 && len <= 4 && side.some(x => strength(x) > 12)) t += 0.3;
    }
    if (len < 2) ruffs += (2 - len) * 0.6;
  }
  // Ruffing needs small trumps that are not already counted as length winners.
  return t + Math.min(ruffs, Math.min(n, 3) * 0.6);
}

function bid(s: Spades): number {
  const hand = s.hands[s.turn];
  const partner = s.bids[(s.turn + 2) % 4];
  if (partner !== 0 && nilSafe(hand)) return 0;
  const n = Math.max(1, Math.round(estimate(hand) + 0.2));
  return Math.min(n, 13 - (partner ?? 0));
}

function play(s: Spades): number {
  const me = s.turn, mate = (me + 2) % 4, foes = [(me + 1) % 4, (me + 3) % 4];
  const hand = s.hands[me];
  const legal = legalNow('spades', s);
  if (legal.length === 1) return legal[0];
  const trick = s.trick.length === 4 ? [] : s.trick;
  const gone = new Set([...s.taken.flat(), ...trick.map(p => p.card), ...hand]);
  /** No unseen card of this suit is higher. */
  const master = (c: number) => {
    for (let x = suit(c) * 13; x < suit(c) * 13 + 13; x++) if (!gone.has(x) && strength(x) > strength(c)) return false;
    return true;
  };
  const nil = (c: number) => s.bids[c] === 0 && s.tricks[c] === 0;
  const need = (a: number, b: number) =>
    [a, b].reduce((sum, c) => sum + (s.bids[c] ? s.bids[c]! - s.tricks[c] : 0), 0);
  const left = hand.length;
  const mine = need(me, mate), theirs = need(foes[0], foes[1]);
  const setting = theirs > 0 && theirs <= left && theirs >= left - 3;
  const want = mine > 0 || setting;

  const top = trick.length ? best(trick, 'spades') : null;
  const beats = (c: number) => !top || best([...trick, { chair: me, card: c }], 'spades').chair === me;
  const winners = legal.filter(beats);
  const losers = legal.filter(c => !beats(c));
  const last = trick.length === 3;
  const toPlay = (c: number) => c !== me && !trick.some(p => p.chair === c);

  if (nil(me)) {
    if (!top) return low(legal);
    if (losers.length) {
      // Shed the most dangerous card that still loses; a trump under a trump is a free exit.
      const trumps = losers.filter(c => suit(c) === SPADES);
      const follows = suit(legal[0]) === suit(trick[0].card);
      return !follows && trumps.length ? high(trumps) : high(losers);
    }
    return last ? high(winners) : low(winners);
  }

  if (!top) {
    if (nil(mate)) {
      const sure = legal.filter(master);
      return high(sure.length ? sure : legal);
    }
    if (foes.some(nil)) return cheap(legal);
    if (want) {
      const sure = legal.filter(c => master(c) && suit(c) !== SPADES);
      if (sure.length) return low(sure);
      const trumps = bySuit(legal, SPADES);
      if (trumps.length >= 4 && trumps.some(master)) return high(trumps);
      // Toward partner: the lowest card of the longest side suit.
      const side = legal.filter(c => suit(c) !== SPADES);
      const length = (c: number) => bySuit(hand, suit(c)).length;
      return side.sort((a, b) => length(b) - length(a) || strength(a) - strength(b))[0] ?? low(legal);
    }
    const quiet = legal.filter(c => !master(c));
    return cheap(quiet.length ? quiet : legal);
  }

  const following = suit(legal[0]) === suit(trick[0].card);

  // Cover a partner's nil: take the trick off them, or get above them before they play.
  if (nil(mate)) {
    if (top.chair === mate && winners.length) return low(winners);
    if (toPlay(mate) && winners.length) return following ? high(winners) : low(winners);
  }
  // Leave an opponent's nil holding the trick.
  if (foes.some(nil)) {
    if (nil(top.chair) && losers.length) return following ? high(losers) : cheap(losers);
    if (foes.some(c => nil(c) && toPlay(c)) && losers.length && mine < left) return high(losers);
  }

  if (top.chair === mate && !nil(mate)) {
    const secure = last || (master(top.card) && (suit(top.card) === SPADES || trick.length === 2));
    if (!secure && want && mine > 1) {
      const sure = winners.filter(c => master(c) && suit(c) === suit(top.card) && strength(c) - strength(top.card) > 2);
      if (sure.length) return low(sure);
    }
    if (losers.length) return cheap(losers);
    return low(winners);
  }

  if (want) {
    if (!winners.length) return cheap(legal);
    if (last || !following) return low(winners);
    const sure = winners.filter(master);
    if (sure.length) return low(sure);
    // Second hand plays low; third hand has to try.
    return trick.length === 1 && losers.length ? low(losers) : high(winners);
  }

  // Contract made: avoid bags and throw away whatever could win later.
  if (losers.length) {
    const side = losers.filter(c => suit(c) !== SPADES);
    return !following && suit(top.card) === SPADES && losers.some(c => suit(c) === SPADES)
      ? high(losers.filter(c => suit(c) === SPADES))
      : high(side.length ? side : losers);
  }
  return last ? high(winners) : low(winners);
}

export function spadesChoice(s: Spades): SpadesAction {
  if (s.phase === 'bid') return { type: 'bid', bid: bid(s) };
  if (s.phase === 'play') return { type: 'play', card: play(s) };
  return { type: 'deal' };
}
