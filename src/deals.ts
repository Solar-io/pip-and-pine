import type { Context, Game } from './contract';
import { back, element, face, nameOf } from './cards/art';
import { ranks } from './cards/rules';
import { action, control, keyboard, restore, table } from './deck/common';
import { color } from './deals/rush';
import { seatStrip } from './seats';
import { type Action, type Kind, type Poker, type Round, chairs, decide, finished, hidden, holding, initial, outcome, play, player,
  prices, result, round, streets, validPoker } from './deals/poker';
import { high } from './deals/rank';

const listings = {
  draw: {
    name: 'Five Card Draw', blurb: 'Keep your best cards and swap the rest.',
    pitch: 'Win every play chip at a table of two to four. Trade up to three cards or stand pat, then decide whether to bet on your new hand.',
    rule: 'Everyone gets five private cards. After the first round, tap up to three cards to mark them for replacement. Tap again to keep a card, or press Escape to clear. Choose Draw to replace the marked cards, or Stand pat to keep all five. Everyone still in gets one exchange, in turn. A final round follows.'
  },
  holdem: {
    name: 'Texas Hold’em', blurb: 'Two in your hand, five to share.',
    pitch: 'Win every play chip at a table of two to four with the best five cards from your hand and the board. Check or bet as the flop, turn and river land.',
    rule: 'Everyone gets two private cards. Play a round before the flop, then after each reveal: three shared cards (flop), a fourth (turn), then a fifth (river). Use both, one or neither of your private cards with the board to make your best five.'
  },
  stud: {
    name: 'Seven Card Stud', blurb: 'Read the upcards and play your best five.',
    pitch: 'Win every play chip at a table of two to four with the best five of your seven cards. Watch the face-up cards as each new street gives you a chance to check or bet.',
    rule: 'Start with two private cards and one face up. After each round everyone still in gets another card. Cards four, five and six are face up; the seventh is private. Dotted frames on your cards mean only you can see them. No cards are shared. Play a final round, then compare your best five.'
  }
};

function picture(card: number | null) {
  const el = card === null ? back() : face(card);
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', card === null ? 'Face down' : nameOf(card));
  return el;
}
function caption(name: string, value: string) {
  const label = element('div', 'dl-caption');
  label.append(element('strong', '', name), element('span', '', value));
  return label;
}
function hand(kind: Kind, r: Round, seat: number, viewer: number, pick?: (i: number) => void, selected: number[] = []) {
  const row = element('div', 'dl-row');
  const masked = r.folded[seat] || (!r.showdown && (seat !== viewer || finished(r)));
  const visible = r.hands[seat].map((c, i) => masked && hidden(kind, i) ? null : c);
  const rank = masked ? null : holding(r, seat);
  const status = !rank ? (r.folded[seat] ? 'Folded' : kind === 'stud' ? 'Upcards' : 'Face down') : rank.label;
  const label = caption(player(r, seat), status);
  row.append(label);
  const line = element('div', 'dl-line');
  const winning = r.showdown && r.pots.some(p => p.contested && p.winners.includes(seat));
  visible.forEach((c, i) => {
    const card = picture(c);
    if (pick && c !== null) {
      const marked = selected.includes(i);
      const btn = control(`swap-${i}`, `Replace ${nameOf(c)}`, () => pick(i), `pc-slot${marked ? ' pc-selected' : ''}`);
      btn.setAttribute('aria-pressed', String(marked));
      btn.append(card);
      line.append(btn);
    } else {
      // Heads-up marks both best fives; a crowded table marks only the winners’.
      if (r.showdown && c !== null && (r.stacks.length === 2 || winning) && rank?.cards.includes(c)) card.classList.add('dl-best');
      if (seat === viewer && c !== null && !r.showdown && kind === 'stud' && hidden(kind, i)) {
        card.classList.add('dl-private');
        card.setAttribute('aria-label', `${nameOf(c)}, private`);
      }
      line.append(card);
    }
  });
  row.append(line);
  return row;
}
function center(kind: Kind, r: Round) {
  const middle = element('div', 'dl-row dl-middle');
  if (kind === 'holdem') {
    middle.append(caption('Board', r.board.length ? `${r.board.length} of 5` : 'Shared'));
    const line = element('div', 'dl-line');
    const best = r.showdown ? [...new Set(r.pots.filter(p => p.contested).flatMap(p => p.winners))] : [];
    const marked = r.stacks.length === 2 && r.showdown ? [0, 1] : best;
    for (let i = 0; i < 5; i++) {
      const c = r.board[i];
      if (c === undefined) line.append(element('span', 'pc-card dl-empty', i < 3 ? 'F' : i === 3 ? 'T' : 'R'));
      else {
        const card = picture(c);
        if (marked.some(seat => holding(r, seat).cards.includes(c))) card.classList.add('dl-best');
        line.append(card);
      }
    }
    middle.append(line);
  } else {
    const emblem = element('div', 'dl-emblem');
    const notice = r.showdown ? 'Showdown' : r.exchange ? 'The draw' : streets[kind][r.street];
    emblem.append(element('span', '', '♣'), element('strong', '', notice), element('span', '', '♦'));
    middle.append(emblem);
  }
  return middle;
}
/** Public facts only: stacks, who is in, and each player’s last action. */
function players(r: Round) {
  return seatStrip(r.stacks.map((stack, i) => ({
    name: player(r, i),
    info: !r.mode ? '' : r.out[i] ? '0 chips' : `${stack} ${stack === 1 ? 'chip' : 'chips'}`,
    note: r.out[i] ? 'Out' : r.folded[i] ? 'Folded' : r.acts[i] || (!stack ? 'All in' : i === r.first ? 'Opens' : ''),
    active: !finished(r) && r.turn === i,
  })));
}
function renderPoker(kind: Kind, root: HTMLElement, s: Poker, ctx: Context<Action>) {
  const r = round(kind, s), recap = outcome(r), done = result(r);
  const seats = r.stacks.length;
  const viewer = ctx.mode === 'together' ? r.turn : 0;
  // Everyone else, in the order they sit after the viewer.
  const others = r.stacks.map((_, i) => (viewer + i) % seats).slice(1);
  const phase = r.exchange ? 'Draw' : streets[kind][r.street];
  const cost = prices(r);
  const thinking = r.turn !== viewer;
  const prompt = recap ?? (thinking ? `${player(r, r.turn)} is ${r.exchange ? 'drawing' : 'thinking'}…`
    : r.exchange ? 'Tap up to three cards to replace.'
    : r.due ? `${player(r, r.bettor)} ${r.raised ? 'raised' : 'bet'}. ${r.due} to call.`
    : `${phase} · Check or bet.`);
  const stat = s.hand ? `Hand ${s.hand}${recap ? '' : ` · Pot ${r.points}`}` : `${r.points} pts · ${phase}`;
  const summary = (seat: number) => holding(r, seat).cards.slice().sort((a, b) => high(b) - high(a)).map(c => ranks[c % 13]).join(' ');
  const picks: number[] = [];
  function paint(focus?: string) {
    const reset = () => { picks.length = 0; paint('swap-0'); };
    const { board, locked, send, message } = table(root, ctx, kind, stat, prompt, done ? recap : null, r.exchange ? reset : undefined);
    board.classList.add('dl-table', 'dl-poker');
    if (seats > 2) board.classList.add('dl-crowd');
    const actions = element('div', 'dl-actions');
    function pick(i: number) {
      const j = picks.indexOf(i);
      if (j >= 0) picks.splice(j, 1);
      else if (picks.length < 3) picks.push(i);
      else { message.textContent = 'Three marked. Unmark one to change.'; return; }
      paint(`swap-${i}`);
    }
    board.append(players(r));
    if (done) {
      // publicFinish: a terminal screen never contains private cards.
      for (let seat = 0; seat < seats; seat++) {
        const balance = r.mode ? ` · ${r.stacks[seat]} chips` : '';
        const rank = r.showdown && !r.folded[seat] && !r.out[seat] ? ` · ${holding(r, seat).label} · ${summary(seat)}` : '';
        board.append(element('div', 'dl-five', `${player(r, seat)}${balance}${rank}`));
      }
      return;
    }
    const mine = hand(kind, r, viewer, viewer, r.exchange && !locked && !thinking ? pick : undefined, picks);
    if (seats === 2) board.append(hand(kind, r, others[0], viewer), center(kind, r), mine);
    else {
      // Rivals only take up room when there is something to see: upcards, or a showdown.
      const shown = others.filter(i => !r.out[i] && !r.folded[i] && (r.showdown || kind === 'stud'));
      for (const seat of shown) {
        const row = hand(kind, r, seat, viewer);
        row.classList.add('dl-seat');
        board.append(row);
      }
      if (kind === 'holdem') board.append(center(kind, r));
      mine.classList.add('dl-mine');
      board.append(mine);
    }
    const button = (key: string, label: string, a: Action) =>
      actions.append(action(key, label, locked || thinking ? undefined : () => send(a, key)));
    if (recap) {
      if (r.showdown && seats === 2) {
        board.append(element('div', 'dl-five', `Best five · ${player(r, 0)}: ${summary(0)}  /  ${player(r, 1)}: ${summary(1)}`));
      }
      button('next', 'Next hand', 'next');
    } else if (r.exchange) button('exchange', picks.length ? `Draw ${picks.length}` : 'Stand pat', picks);
    else if (r.due) {
      button('call', `Call ${r.due}`, 'call');
      if (cost.raise) button('raise', `Raise +${cost.raise}`, 'raise');
      button('fold', 'Fold', 'fold');
    } else {
      button('check', 'Check', 'check');
      if (cost.bet) button('bet', `Bet ${cost.bet}`, 'bet');
      if (cost.big) button('big', `Bet ${cost.big}`, 'big');
    }
    board.append(actions);
    if (focus) restore(root, focus);
  }
  paint();
}
function poker(kind: Kind): Game<Poker, Action> {
  const { name, blurb, pitch, rule } = listings[kind];
  const rankingRules = [
    'Strongest first: straight flush, four of a kind, full house (three plus a pair), flush (one suit), straight (five in sequence), three of a kind, two pair, one pair, high card. An ace can run high or low, never around the corner.',
    'Compare matching groups first, then remaining cards from highest down. Straights compare their top card; A–2–3–4–5 is five high. Suits never break a tie.', keyboard
  ];
  const rules = [
    'Two to four players. Win every play chip on the table: each player starts with 20 and puts 1 in the pot every hand. These chips have no money value. The opening player moves one seat on each hand.',
    rule,
    'Play passes around the table. Check to pass without betting; when everyone has checked, the round closes. After a bet, each player in turn calls, folds or raises. Only one raise per round, by the same amount as the bet. Raise +2 means pay the call plus 2.',
    'You can never bet more than another player can match. A player who cannot cover a call goes all in for what is left and can win only what they matched; the rest goes to side pots. Once fewer than two players can bet, the cards finish dealing. Each pot goes to the best five. Tied hands split it, with odd chips handed out from the opening player onward.',
    'Next hand keeps every stack. A player with no chips sits out. The match ends when one player holds them all, or in solo when you run out. New game resets the chips. In Together, pass the covered screen to the named player. Private cards stay hidden after a fold.',
    ...rankingRules
  ];
  return {
    id: kind, name, blurb, pitch, modes: ['solo', 'together'], minutes: 'Full match', noUndo: true,
    seats: { solo: [2, 3, 4], together: [2, 3, 4] }, chairs,
    privateHands: true, publicFinish: true, rules,
    rulesFor: s => s.version ? rules : [
      'This saved game finishes under the old rules. New game starts a chip match.', rule,
      'You open. Check or bet one point. Two checks close the round. Call a bet to continue, or fold. No raises. Tied hands split the points.', ...rankingRules
    ],
    initial, valid: (s, mode) => validPoker(kind, s, mode),
    turn: s => round(kind, s).turn, result: s => result(round(kind, s)),
    move: (s, a) => play(kind, s, a), cpu: s => decide(kind, round(kind, s)),
    render: (root, s, ctx) => renderPoker(kind, root, s, ctx)
  };
}
export const deals: Game[] = [color, poker('draw'), poker('holdem'), poker('stud')];
