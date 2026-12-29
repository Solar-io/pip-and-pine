import type { Context, Game } from '../contract';
import { type Pile, rank } from '../cards/rules';
import { back, element, face, nameOf } from '../cards/art';
import { action, cards, index, keyboard, list, record, shuffled, table } from './common';
import { chairName, seatStrip } from '../seats';

// Untagged 0.9.2 saves finish as the original single hand.
export interface Hand { deal: Pile; hits: number; stood: boolean }
interface Wager extends Hand { bet: number; doubled: boolean }
interface Match { version: 2; chips: number; hand: Wager | null }
// Rivals join as version 3: every chair keeps its own chips against the dealer.
// The deal, the opening bets and each decision in turn order replay the hand.
type Decision = 'hit' | 'stand' | 'double';
interface Shared { deal: Pile; bets: number[]; plays: Decision[] }
interface Rivals { version: 3; chips: number[]; hand: Shared | null }
type State = Hand | Match | Rivals;
type Move = 1 | 2 | 5 | 'max' | 'hit' | 'stand' | 'double' | 'next';
const pool = 40;
const limit = (chips: number) => Math.min(chips, pool - chips);

export function value(hand: Pile) {
  const low = hand.reduce((total, card) => total + Math.min(10, rank(card)), 0);
  const soft = low <= 11 && hand.some(c => rank(c) === 1);
  return { total: low + (soft ? 10 : 0), soft };
}
function player(s: Hand) {
  return [s.deal[0], s.deal[2], ...s.deal.slice(4, 4 + s.hits)];
}
function judge(you: Pile, natural: boolean, dealer: Pile): { outcome: -1 | 0 | 1; result: string } {
  const total = value(you).total, house = value(dealer).total;
  const finish = (outcome: -1 | 0 | 1, result: string) => ({ outcome, result });
  if (total > 21) return finish(-1, 'Bust · Dealer wins');
  if (dealer.length === 2 && house === 21) return natural ? finish(0, 'Two blackjacks · Tie') : finish(-1, 'Dealer blackjack');
  if (natural) return finish(1, 'Blackjack · You win!');
  if (house > 21) return finish(1, 'Dealer busts · You win!');
  if (total === house) return finish(0, `Tie at ${total}`);
  return total > house ? finish(1, `You win ${total} to ${house}!`) : finish(-1, `Dealer wins ${house} to ${total}`);
}
export function round(s: Hand) {
  const you = player(s), dealer = [s.deal[1], s.deal[3]];
  const total = value(you).total;
  if (total > 21) return { you, dealer, outcome: -1, result: 'Bust · Dealer wins' };
  if (!s.stood) return { you, dealer: dealer.slice(0, 1), result: null, outcome: 0 };
  const natural = total === 21 && !s.hits;
  if (!natural && value(dealer).total !== 21) {
    while (value(dealer).total < 17) dealer.push(s.deal[2 + s.hits + dealer.length]);
  }
  return { you, dealer, ...judge(you, natural, dealer) };
}

// Fixed table manners for Pine, Juniper and Alder; a chair at 0 or 40 sits out.
const stakes = [0, 2, 1, 5];
const rivalBet = (seat: number, chips: number) => Math.min(stakes[seat], limit(chips));
const natural = (hand: Pile) => hand.length === 2 && value(hand).total === 21;

/** Replay a shared hand. Returns null when a recorded decision was not legal. */
export function seated(chips: number[], h: Shared) {
  const n = h.bets.length;
  const hands = h.bets.map((_, i) => [h.deal[i], h.deal[n + 1 + i]]);
  const dealer = [h.deal[n], h.deal[2 * n + 1]];
  const bets = h.bets.slice(), doubled = h.bets.map(() => false), acts = h.bets.map(() => '');
  const waiting = h.bets.flatMap((bet, i) => bet ? [i] : []);
  let next = 2 * n + 2;
  const canDouble = () => {
    const i = waiting[0];
    return hands[i].length === 2 && value(hands[i]).total < 21 && bets[i] * 2 <= limit(chips[i]);
  };
  for (const play of h.plays) {
    if (!waiting.length) return null;
    const i = waiting[0];
    if (play === 'stand') {
      acts[i] = `Stood at ${value(hands[i]).total}`;
      waiting.shift();
      continue;
    }
    if (play === 'hit' ? value(hands[i]).total >= 21 : play !== 'double' || !canDouble()) return null;
    if (play === 'double') { bets[i] *= 2; doubled[i] = true; }
    hands[i].push(h.deal[next++]);
    const total = value(hands[i]).total;
    acts[i] = total > 21 ? `Bust at ${total}` : play === 'double' ? `Doubled to ${total}` : `Hit to ${total}`;
    if (total > 21 || play === 'double') waiting.shift();
  }
  const done = !waiting.length;
  if (done) {
    const contested = hands.some((hand, i) => bets[i] && value(hand).total <= 21 && !natural(hand));
    while (contested && value(dealer).total < 17) dealer.push(h.deal[next++]);
  }
  const results = done ? hands.map((hand, i) => bets[i] ? judge(hand, natural(hand), dealer) : null) : null;
  const settled = chips.map((c, i) => c + (results?.[i]?.outcome ?? 0) * bets[i]);
  return { hands, dealer: done ? dealer : dealer.slice(0, 1), bets, doubled, acts, turn: done ? 0 : waiting[0],
    done, results, chips: settled, canDouble: !done && canDouble() };
}
const ending = (chips: number) => chips === pool ? 'You reach 40 chips and win!' : chips === 0 ? 'Out of chips · Dealer wins' : null;

/** The computers’ plain strategy: their own cards and the dealer’s face-up card, nothing else. */
export function advise(own: Pile, up: number, canDouble: boolean): Decision {
  const { total, soft } = value(own);
  const house = value([up]).total; // an ace shows as 11
  if (total >= 21) return 'stand';
  if (canDouble && !soft && (total === 11 || (total === 10 && house <= 9))) return 'double';
  if (soft) return total >= 19 || (total === 18 && house <= 8) ? 'stand' : 'hit';
  if (total >= 17 || (total >= 13 && house <= 6) || (total === 12 && house >= 4 && house <= 6)) return 'stand';
  return 'hit';
}

function validHand(s: unknown): s is Hand {
  if (!record(s, 'deal hits stood') || !cards(s.deal, 52) || !index(s.hits, 49) || typeof s.stood !== 'boolean') return false;
  const hand = player({ deal: s.deal, hits: s.hits, stood: s.stood });
  for (let i = 2; i < hand.length; i++) if (value(hand.slice(0, i)).total >= 21) return false;
  return !s.stood || value(hand).total <= 21;
}
function validMatch(s: unknown) {
  if (!record(s, 'version chips hand') || s.version !== 2 || !index(s.chips, pool) || !s.chips) return false;
  if (s.hand === null) return true;
  if (!record(s.hand, 'deal hits stood bet doubled')) return false;
  const { bet, doubled, ...hand } = s.hand;
  if (!validHand(hand) || typeof doubled !== 'boolean' || !index(bet, limit(s.chips) + 1)) return false;
  if (![1, 2, 5, limit(s.chips)].includes(bet)) return false;
  return !doubled || (bet * 2 <= limit(s.chips) && hand.hits === 1 && hand.stood === (value(player(hand)).total <= 21));
}
function validTable(s: unknown): boolean {
  if (!record(s, 'version chips hand') || s.version !== 3 || !list(s.chips, 2, 4) ||
    !s.chips.every(c => index(c, pool + 1))) return false;
  const chips = s.chips as number[];
  if (!chips[0] || chips[0] === pool) return false;
  if (s.hand === null) return true;
  const h = s.hand;
  if (!record(h, 'deal bets plays') || !cards(h.deal, 52) || !list(h.bets, chips.length) || !list(h.plays, 0, 50)) return false;
  const bet = h.bets[0];
  if (![1, 2, 5, limit(chips[0])].includes(bet as number) || (bet as number) > limit(chips[0])) return false;
  if (h.bets.some((b, i) => i && b !== rivalBet(i, chips[i]))) return false;
  return !!seated(chips, h as unknown as Shared);
}
function moveTable(s: Rivals, a: Move): Rivals {
  const h = s.hand;
  if (!h) {
    const max = limit(s.chips[0]);
    if (a !== 'max' && a !== 1 && a !== 2 && a !== 5) return s;
    const bet = a === 'max' ? max : a;
    if (bet > max) return s;
    const bets = s.chips.map((c, i) => i ? rivalBet(i, c) : bet);
    return { ...s, hand: { deal: shuffled(), bets, plays: [] } };
  }
  const now = seated(s.chips, h)!;
  if (now.done) return a === 'next' && !ending(now.chips[0]) ? { version: 3, chips: now.chips, hand: null } : s;
  if (a !== 'hit' && a !== 'stand' && a !== 'double') return s;
  const next = { ...h, plays: [...h.plays, a] };
  return seated(s.chips, next) ? { ...s, hand: next } : s;
}
function canDouble(hand: Wager, chips: number) {
  return !hand.hits && value(player(hand)).total < 21 && hand.bet * 2 <= limit(chips);
}
// Chips are always the opening stack. Only Next hand carries the computed balance forward.
function settlement(s: Match) {
  const shown = s.hand && round(s.hand);
  const stake = s.hand ? s.hand.bet * (s.hand.doubled ? 2 : 1) : 0;
  const delta = (shown?.outcome ?? 0) * stake, chips = s.chips + delta;
  const end = chips === pool ? 'You win all 40 chips!' : chips === 0 ? 'Dealer wins all 40 chips' : null;
  return { shown, chips, stake, delta, end };
}
function play<T extends Hand>(s: T, a: Move): T {
  if (a === 'stand') return { ...s, stood: true };
  if (a !== 'hit' || value(player(s)).total >= 21) return s;
  return { ...s, hits: s.hits + 1 };
}

const handRules = [
  'Get closer to 21 than the dealer without going over. Number cards count as shown. Jacks, queens and kings are 10. Aces count as 11 when possible, otherwise 1. A soft total includes an ace worth 11.',
  'Hit takes one more card. Over 21 loses immediately. Stand reveals the dealer’s hidden card. At 21 you can only stand.',
  'An ace and a ten-point card in the first two cards is blackjack. It beats any longer hand, even 21. The dealer checks for blackjack only at the reveal.',
  'Otherwise the dealer draws until reaching at least 17, standing even on soft 17. If the dealer goes over, you win. Tied hands draw.'
];
const rules = [
  'Each player starts with 20 play chips and plays the dealer for their own stake. Reach 40 to win the match; at 0 it is lost. Chips have no cash value.',
  'Choose a bet before the deal. Max is the most you can lose or still need: the smaller of your chips and 40 minus your chips. Every win, including blackjack, pays 1:1. A loss costs the bet. A tie (push) moves no chips.',
  ...handRules,
  'Double on your first two cards below 21 to double the bet, take exactly one more card and stand. The doubled bet cannot exceed Max.',
  'Up to three computer rivals can sit with you. You play first, then each rival in turn, and the same dealer hand settles everyone. A rival at 0 or 40 chips sits out; the match ends when you reach 40 or 0.',
  'Next hand keeps every stack and starts a fresh shuffle. Play again starts a new match.', keyboard
];
type Send = (move: Move, focus: string) => void;
function fan(pile: Pile) {
  const row = element('div', 'pd-fan');
  pile.forEach(card => {
    const f = face(card);
    f.setAttribute('role', 'img');
    f.setAttribute('aria-label', nameOf(card));
    row.append(f);
  });
  if (pile.length === 1) {
    const hole = back();
    hole.setAttribute('role', 'img');
    hole.setAttribute('aria-label', 'Face down');
    row.append(hole);
  }
  return row;
}
function spread(label: string, pile: Pile) {
  const row = element('div', 'pd-hand');
  const score = element('div', 'pd-score');
  const { total, soft } = value(pile);
  score.append(element('span', '', label), element('strong', '', String(total)));
  if (soft) score.append(element('small', '', 'Soft'));
  row.append(score, fan(pile));
  return row;
}
function betting(board: HTMLElement, buttons: HTMLElement, chips: number, button: (move: Move, label: string, enabled?: boolean) => void) {
  const max = limit(chips);
  const rack = element('div', 'pd-stakes');
  rack.append(back(), element('strong', '', 'Blackjack pays 1:1'), element('span', '', 'Reach 40 chips'));
  board.append(rack);
  for (const bet of [1, 2, 5] as const) button(bet, `Bet ${bet}`, bet <= max);
  button('max', `Max ${max}`);
  board.append(buttons);
}
function controls(buttons: HTMLElement, locked: boolean, send: Send) {
  return (move: Move, label: string, enabled = true) => {
    const key = `bj-${typeof move === 'number' || move === 'max' ? 'bet-' : ''}${move}`;
    buttons.append(action(key, label, locked || !enabled ? undefined : () => send(move, key)));
  };
}
const signed = (delta: number) => delta > 0 ? `+${delta}` : String(delta);
function renderTable(root: HTMLElement, s: Rivals, ctx: Context<Move>) {
  const now = s.hand && seated(s.chips, s.hand);
  const chips = now?.chips ?? s.chips;
  const done = ending(chips[0]);
  const delta = chips[0] - s.chips[0];
  const unit = Math.abs(delta) === 1 ? 'chip' : 'chips';
  const full = now && value(now.hands[0]).total === 21;
  const rivalTurn = !!now?.turn;
  const prompt = !now ? 'Choose your bet · Play chips only'
    : now.done ? `${now.results![0]!.result} · ${signed(delta)} ${unit}`
    : rivalTurn ? `${chairName(now.turn, 'solo')} is playing…`
    : `Bet ${now.bets[0]} · ${full ? 'Stand on 21' : 'Hit or stand'}`;
  const { board, locked, send } = table(root, ctx, 'blackjack', `You ${chips[0]} · Target ${pool}`, done ?? prompt, done);
  board.classList.add('pd-crowd');
  board.append(seatStrip(s.chips.map((opening, i) => {
    const sitting = !!opening && opening < pool;
    const won = now?.results?.[i];
    return {
      name: chairName(i, 'solo'),
      info: `${chips[i]} chips${now?.bets[i] && !now.done ? ` · bet ${now.bets[i]}` : ''}`,
      note: now ? !now.bets[i] ? 'Sitting out' : won ? `${['Lost', 'Tied', 'Won'][won.outcome + 1]} · ${signed(won.outcome * now.bets[i])}` : now.acts[i] || (i === now.turn ? 'Playing' : 'Waiting')
        : sitting ? '' : opening ? 'Reached 40' : 'Out',
      active: !!now && !now.done && now.turn === i,
    };
  })));
  const buttons = element('div', 'pd-actions');
  const button = controls(buttons, locked || rivalTurn, send);
  if (!now) return betting(board, buttons, s.chips[0], button);
  board.append(spread('Dealer', now.dealer));
  const rivals = element('div', 'pd-rivals');
  for (let i = 1; i < s.chips.length; i++) {
    if (!now.bets[i]) continue;
    const seat = element('div', 'pd-rival');
    seat.setAttribute('role', 'group');
    seat.setAttribute('aria-label', `${chairName(i, 'solo')}, ${value(now.hands[i]).total}`);
    if (now.turn === i && !now.done) seat.setAttribute('aria-current', 'true');
    const fanned = fan(now.hands[i]);
    seat.append(element('span', '', `${chairName(i, 'solo')} · ${value(now.hands[i]).total}`), fanned);
    rivals.append(seat);
  }
  board.append(rivals, spread('You', now.hands[0]));
  if (done) return;
  if (now.done) button('next', 'Next hand');
  else {
    button('hit', 'Hit', !full);
    button('stand', 'Stand');
    button('double', 'Double', !rivalTurn && now.canDouble);
  }
  board.append(buttons);
}
export const blackjack: Game<State, Move> = {
  id: 'blackjack', name: 'Blackjack', modes: ['solo'], minutes: '5–15 min', noUndo: true,
  blurb: 'Beat the dealer and reach 40 play chips.',
  pitch: 'Bet play chips and get closer to 21 than the dealer without going over. Reach 40 chips to take the match, alone or beside up to three computer rivals.',
  rules,
  rulesFor: s => 'version' in s ? rules : ['Finish this saved single hand for points. Play again starts a chip match.', ...handRules, keyboard],
  seats: { solo: [1, 2, 3, 4] },
  chairs: s => 'version' in s && s.version === 3 ? s.chips.length : 1,
  initial: (_, chairs = 1) => chairs > 1 && chairs <= 4
    ? { version: 3, chips: Array(chairs).fill(pool / 2), hand: null }
    : { version: 2, chips: pool / 2, hand: null },
  valid: (s, mode) => mode === 'solo' && (validMatch(s) || validHand(s) || validTable(s)),
  turn: s => 'version' in s && s.version === 3 && s.hand ? seated(s.chips, s.hand)!.turn : 0,
  result: s => !('version' in s) ? round(s).result
    : s.version === 2 ? settlement(s).end : ending((s.hand ? seated(s.chips, s.hand)! : s).chips[0]),
  cpu(s) {
    const { chips, hand } = s as Rivals;
    const now = seated(chips, hand!)!;
    return advise(now.hands[now.turn], now.dealer[0], now.canDouble);
  },
  move(s, a) {
    if (!('version' in s)) return round(s).result ? s : play(s, a);
    if (s.version === 3) return moveTable(s, a);
    const h = s.hand;
    if (!h) {
      const max = limit(s.chips);
      if (a !== 'max' && a !== 1 && a !== 2 && a !== 5) return s;
      const bet = a === 'max' ? max : a;
      if (bet > max) return s;
      return { ...s, hand: { deal: shuffled(), hits: 0, stood: false, bet, doubled: false } };
    }
    const { shown, chips, end } = settlement(s);
    if (shown?.result) return !end && a === 'next' ? { version: 2, chips, hand: null } : s;
    if (a === 'double' && canDouble(h, s.chips)) {
      const drawn = { ...h, doubled: true, hits: 1 };
      return { ...s, hand: { ...drawn, stood: value(player(drawn)).total <= 21 } };
    }
    const hand = play(h, a);
    return hand === h ? s : { ...s, hand };
  },
  render(root, s, ctx) {
    if ('version' in s && s.version === 3) return renderTable(root, s, ctx);
    const match = 'version' in s ? s : null;
    const paid = match && settlement(match);
    const shown = 'version' in s ? paid?.shown : round(s);
    const result = shown?.result ?? null;
    const full = shown && value(shown.you).total === 21;
    const stat = paid ? `You ${paid.chips} · Dealer ${pool - paid.chips}` : 'Target 21';
    let prompt = full ? 'Stand to reveal the dealer.' : 'Hit for a card or stand.';
    if (paid) {
      const change = signed(paid.delta);
      const unit = Math.abs(paid.delta) === 1 ? 'chip' : 'chips';
      if (!shown) prompt = 'Choose your bet · Play chips only';
      else if (result) prompt = `${result} · ${change} ${unit}`;
      else prompt = `Bet ${paid.stake} · ${full ? 'Stand to reveal' : 'Target 21'}`;
    }
    const done = paid ? paid.end : result;
    const { board, locked, send } = table(root, ctx, 'blackjack', stat, prompt, done ? prompt : null);
    const buttons = element('div', 'pd-actions');
    const button = controls(buttons, locked, send);
    if (match && !shown) return betting(board, buttons, match.chips, button);
    if (shown) board.append(spread('Dealer', shown.dealer), spread('You', shown.you));
    if (done) return;
    if (result) button('next', 'Next hand');
    else {
      button('hit', 'Hit', !full);
      button('stand', 'Stand');
      if (match?.hand) button('double', 'Double', canDouble(match.hand, match.chips));
    }
    board.append(buttons);
  }
};
