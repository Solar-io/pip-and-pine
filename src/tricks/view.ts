// The table for Spades and Hearts: three chairs across from you, the trick between them
// and your hand. Everything here is redrawn from the saved state; `seen` only remembers
// the last picture so that a new card can travel from the hand it left.
import { element, face, nameOf } from '../cards/art';
import { ranks, rank, suit, suitNames, suits } from '../cards/rules';
import { bigTable, drawing, glide, keyed, medal, seat, sweep, type Seated } from '../big-table';
import type { Context, Mode } from '../contract';
import { chairName } from '../seats';
import { points, QUEEN_SPADES, strength } from './common';
import { grip } from './hand';
import { hearts, passStep, spades } from './rules';
import { heartsScene, spadesScene } from './scene';
import type { Hearts, HeartsAction, Spades, SpadesAction, TrickState } from './types';

type Kind = 'spades' | 'hearts';
interface Seen {
  kind: Kind; seed: number; hand: number; viewer: number;
  trick: TrickState['trick']; winner: number | null;
  spots: Map<number, DOMRect>; // where each card of the hand lay
  from?: DOMRect; // where the last card was let go
  keys?: number; // the keyboard's place in the hand, if a key was last used
}
const seen = new WeakMap<HTMLElement, Seen>();

// Colours alternate along the hand, and trumps sit at the right end.
const lanes: Record<Kind, number[]> = { spades: [1, 0, 2, 3], hearts: [0, 1, 3, 2] };
const arrange = (kind: Kind, hand: number[]) =>
  [...hand].sort((a, b) => lanes[kind].indexOf(suit(a)) - lanes[kind].indexOf(suit(b)) || strength(a) - strength(b));
const short = (card: number) => `${ranks[rank(card) - 1]}${suits[suit(card)]}`;
const named = (chair: number, viewer: number, mode: Mode) => mode === 'solo' && chair === viewer ? 'You' : chairName(chair, mode);
const signed = (n: number) => String(n).replace('-', '−');
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function picture(card: number) {
  const el = face(card);
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', nameOf(card));
  return el;
}
/** Public cards of the trick, at the side of the table each came from. */
function trickOf(s: TrickState, viewer: number) {
  const spot = element('div', 'tk-trick');
  const done = s.trick.length === 4;
  for (const p of s.trick) {
    const slot = element('span', `tk-played tk-from-${(p.chair - viewer + 4) % 4}`);
    slot.dataset.chair = String(p.chair);
    slot.dataset.card = String(p.card);
    slot.style.setProperty('--turn', `${(p.card * 7) % 9 - 4}deg`);
    if (done && p.chair === s.winner) slot.classList.add('tk-best');
    slot.append(picture(p.card));
    spot.append(slot);
  }
  if (done) spot.dataset.done = 'true';
  return spot;
}

interface Parts {
  kind: Kind;
  board: HTMLElement;
  grid: HTMLElement;
  felt: HTMLElement;
  message: HTMLElement;
  dock: HTMLElement;
  viewer: number;
  mine: boolean; // the person at the bottom may act
}
interface Holding {
  cards: number[];
  can(card: number): boolean;
  why(card: number): string;
  choose(card: number, from: DOMRect): void;
  verb: string;
  marked?: number[]; // chosen to pass
  fresh?: number[]; // just received
}

function setTable(kind: Kind, root: HTMLElement, s: TrickState & { phase: string }, ctx: Context<any>, view: HTMLElement): Parts {
  const viewer = ctx.mode === 'together' ? s.turn : 0;
  const { board, table } = bigTable(root, kind, view);
  board.classList.add('tk-board');
  board.dataset.phase = s.phase;
  const grid = element('div', 'tk-grid');
  const felt = element('div', 'tk-felt');
  const dock = element('div', 'tk-dock');
  const message = element('p', 'tb-prompt');
  message.setAttribute('role', 'status');
  grid.append(felt, dock);
  table.append(grid);
  return { kind, board, grid, felt, message, dock, viewer, mine: !ctx.busy && s.turn === viewer };
}

function layHand(p: Parts, root: HTMLElement, h: Holding, live: boolean) {
  const row = element('div', 'tk-hand');
  const n = h.cards.length, upper = n > 7 ? Math.floor(n / 2) : 0;
  row.dataset.rows = upper ? '2' : '1';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Your hand');
  row.style.setProperty('--n', String(n));
  const buttons = new Map<number, HTMLElement>();
  h.cards.forEach((card, i) => {
    const b = element('button', 'tk-card');
    b.type = 'button';
    b.dataset.card = String(card);
    b.style.setProperty('--i', String(i));
    b.style.setProperty('--row', String(upper && i >= upper ? 1 : 0));
    b.style.setProperty('--ri', String(upper && i >= upper ? i - upper : i));
    b.style.setProperty('--rn', String(!upper ? n : i < upper ? upper : n - upper));
    const can = live && h.can(card), marked = h.marked?.includes(card);
    const fresh = h.fresh?.includes(card);
    b.setAttribute('aria-label', `${h.verb} ${nameOf(card)}${fresh ? ', just passed to you' : ''}`);
    if (h.marked) b.setAttribute('aria-pressed', String(!!marked));
    if (!can) b.setAttribute('aria-disabled', 'true');
    if (live && !h.marked) b.classList.add(can ? 'tk-can' : 'tk-cannot');
    if (marked) b.classList.add('tk-marked');
    if (fresh) b.classList.add('tk-fresh');
    b.append(face(card));
    b.onclick = () => {
      if (!live) return;
      if (can) h.choose(card, b.getBoundingClientRect());
      else refuse(card);
    };
    buttons.set(card, b);
    row.append(b);
  });
  function refuse(card: number) {
    p.message.textContent = h.why(card);
    const b = buttons.get(card)!;
    b.classList.remove('tk-shake');
    void b.offsetWidth;
    b.classList.add('tk-shake');
  }
  if (live) grip(row, buttons, { allowed: h.can, choose: h.choose, refuse });
  // One stop for Tab; the arrows walk the hand.
  const list = [...buttons.values()];
  list.forEach((b, i) => { b.tabIndex = i ? -1 : 0; });
  row.onkeydown = e => {
    const i = list.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -upper, ArrowDown: upper }[e.key];
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : step === undefined ? -1 : Math.min(list.length - 1, Math.max(0, i + step));
    if (to < 0) return;
    e.preventDefault();
    list[i].tabIndex = -1;
    list[to].tabIndex = 0;
    list[to].focus({ preventScroll: true });
  };
  p.grid.append(row);
  return { row, buttons, list };
}

/** Movement between the last picture and this one. */
function settle(p: Parts, root: HTMLElement, s: TrickState & { phase: string }, ctx: Context<any>, buttons: Map<number, HTMLElement>, list: HTMLElement[]) {
  const was = seen.get(root), felt = p.felt;
  const same = !ctx.restored && was?.kind === p.kind && was.seed === s.seed && was.viewer === p.viewer;
  const spot = (chair: number) => felt.querySelector?.(`.tb-seat[data-chair="${chair}"] .tb-medal`)?.getBoundingClientRect()
    ?? p.dock.querySelector?.('.tb-medal')?.getBoundingClientRect();
  // Read before anything starts to move: a running animation would report the old place.
  const keep: Seen = {
    kind: p.kind, seed: s.seed, hand: s.hand, viewer: p.viewer, trick: s.trick, winner: s.winner, spots: new Map(),
  };
  for (const [card, el] of buttons) if (el.getBoundingClientRect) keep.spots.set(card, el.getBoundingClientRect());
  seen.set(root, keep);
  if (same && was.hand === s.hand) {
    // The finished trick goes to whoever took it as the next card is led.
    if (was.trick.length === 4 && s.trick.length < 4 && was.winner !== null) {
      const old = trickOf({ ...s, trick: was.trick, winner: was.winner }, p.viewer);
      old.classList.add('tk-gone');
      old.setAttribute('aria-hidden', 'true');
      felt.append(old);
      const to = spot(was.winner);
      for (const card of old.querySelectorAll<HTMLElement>('.tk-played')) sweep(card, to, 420);
      window.setTimeout?.(() => old.remove(), 900);
    }
    const before = was.trick.length === 4 ? 0 : was.trick.length;
    s.trick.slice(before).forEach((play, i) => {
      const el = felt.querySelector?.<HTMLElement>(`.tk-trick:not(.tk-gone) .tk-played[data-card="${play.card}"]`);
      if (el) glide(el, play.chair === p.viewer ? was.from ?? was.spots.get(play.card) : spot(play.chair), 340, { lift: true, delay: i * 90 });
    });
    for (const [card, el] of buttons) glide(el, was.spots.get(card), 240);
  } else if (!ctx.restored && (s.phase === 'bid' || s.phase === 'pass' || !s.trick.length)) {
    p.board.classList.add('tk-deal');
  }
  // A keyboard player keeps their place in the hand through every redraw.
  if (same && was.keys !== undefined) {
    keep.keys = was.keys;
    if (s.phase === 'play' && list.length) {
      const i = Math.min(was.keys, list.length - 1);
      list[0].tabIndex = -1;
      list[i].tabIndex = 0;
      list[i].focus({ preventScroll: true });
    } else p.board.querySelector<HTMLElement>('.tb-button:enabled, [aria-checked="true"]')?.focus({ preventScroll: true });
  }
  return keep;
}
/** Remember where a card was let go and whether the keyboard played it, then play it. */
function release(p: Parts, root: HTMLElement, send: () => void, from?: DOMRect, index?: number) {
  const now = seen.get(root);
  if (now) {
    now.from = from;
    now.keys = keyed(p.board) ? index ?? 0 : undefined;
  }
  send();
}

function button(label: string, click?: () => void) {
  const b = element('button', 'tb-button', label);
  b.type = 'button';
  b.disabled = !click;
  if (click) b.onclick = click;
  return b;
}
/** What the trick on the table means for the person at the bottom. */
function trickTalk(kind: Kind, s: TrickState, legal: number[], p: Parts, mode: Mode, busy: boolean) {
  const who = (c: number) => named(c, p.viewer, mode);
  if (s.trick.length === 4 && s.winner !== null) {
    const you = s.winner === p.viewer && mode === 'solo';
    const took = s.trick.reduce((sum, t) => sum + points(t.card), 0);
    const cost = kind === 'hearts' && took ? ` for ${plural(took, 'point')}` : '';
    return `${who(s.winner)} ${you ? 'take' : 'takes'} it${cost}.${p.mine ? you ? ' Lead the next trick.' : ' Your lead.' : ''}`;
  }
  if (!p.mine) return busy ? `${who(s.turn)}’s turn…` : '';
  if (!s.trick.length) return kind === 'hearts' && s.tricks.every(n => !n) ? 'You lead with the 2 of clubs.' : 'Your lead.';
  const led = suit(s.trick[0].card);
  return legal.some(c => suit(c) === led) ? `Follow ${suitNames[led]}.` : `No ${suitNames[led]}. Play any card${legal.length < s.hands[p.viewer].length ? ' that’s lit' : ''}.`;
}
function whyNot(kind: Kind, s: TrickState, card: number, broken: boolean) {
  const lead = s.trick.length === 4 || !s.trick.length;
  if (!lead && s.hands[s.turn].some(c => suit(c) === suit(s.trick[0].card)) && suit(card) !== suit(s.trick[0].card)) return `You have ${suitNames[suit(s.trick[0].card)]}. Follow suit.`;
  if (kind === 'hearts' && s.tricks.every(n => !n)) return lead ? 'The 2 of clubs leads the first trick.' : 'No hearts or Q♠ on the first trick.';
  if (!broken) return kind === 'spades' ? 'Spades can’t lead until one has been played.' : 'Hearts can’t lead until one has been played.';
  return 'That card can’t be played now.';
}

/* ------------------------------------------------------------------ Spades */

const pairOf = (team: number, viewer: number, mode: Mode) => mode === 'together'
  ? `Players ${team + 1} & ${team + 3}` : `${named(team, viewer, mode)} & ${named(team + 2, viewer, mode)}`;
function teamCard(s: Spades, team: number, viewer: number, mode: Mode) {
  const ours = team === viewer % 2;
  const box = element('div', `tk-team ${ours ? 'tk-ours' : 'tk-theirs'}`);
  const top = element('div', 'tk-team-top');
  top.append(element('strong', '', pairOf(team, viewer, mode)), element('b', '', signed(s.scores[team])));
  const bids = [s.bids[team], s.bids[team + 2]];
  const known = bids.every(b => b !== null);
  const need = (bids[0] ?? 0) + (bids[1] ?? 0);
  // A nil bidder's tricks never help the contract.
  const took = [team, team + 2].reduce((sum, c) => sum + (s.bids[c] ? s.tricks[c] : 0), 0);
  const nil = bids.includes(0);
  // The first of the two bids shows here, since a small screen has no room for every chair.
  const early = [team, team + 2].find(c => s.bids[c] !== null);
  const line = element('div', 'tk-team-line');
  line.append(element('span', '', !known ? early === undefined ? 'Bidding' : `${named(early, viewer, mode)} bid ${s.bids[early] || 'nil'}` : !need ? 'Both nil' : `${took} of ${need} ${nil ? '+ nil' : 'tricks'}`),
    element('span', '', plural(s.bags[team], 'bag')));
  const track = element('div', 'tk-track');
  const cells = known && need ? Math.max(need, took) : 0;
  for (let i = 0; i < cells; i++) track.append(element('i', i < Math.min(took, need) ? 'tk-got' : i < need ? '' : 'tk-over'));
  box.append(top, line, track);
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', `${pairOf(team, viewer, mode)}${ours ? ', your team' : ''}`);
  return box;
}
function bidInfo(s: Spades, c: number) {
  const bid = s.bids[c];
  if (bid === null) return '';
  if (s.phase === 'bid') return bid ? `Bids ${bid}` : 'Bids nil';
  return bid ? `${s.tricks[c]} of ${bid}` : s.tricks[c] ? `Nil lost, ${s.tricks[c]}` : 'Nil';
}

export function renderSpades(root: HTMLElement, s: Spades, ctx: Context<SpadesAction>) {
  const { mode } = ctx;
  const p = setTable('spades', root, s, ctx, spadesScene());
  const { viewer, felt } = p;
  const legal = p.mine ? spades.legal(s) : [];
  const ended = s.phase === 'summary' || s.phase === 'over';

  const score = element('div', 'tk-score');
  score.append(teamCard(s, viewer % 2, viewer, mode), teamCard(s, 1 - viewer % 2, viewer, mode));
  p.grid.prepend(score);
  const chair = (c: number, at: number): Seated => ({
    chair: c, mode, at, you: mode === 'solo' && c === viewer, info: bidInfo(s, c),
    tag: at === 2 ? 'Partner' : undefined, active: !ended && s.turn === c,
    won: s.trick.length === 4 && s.winner === c,
    share: s.bids[c] ? s.tricks[c] / s.bids[c]! : undefined,
  });
  for (let at = 1; at < 4; at++) {
    const c = (viewer + at) % 4;
    const el = seat(chair(c, at));
    el.classList.add(at === 2 ? 'tk-friend' : 'tk-foe');
    felt.append(el);
  }
  felt.append(trickOf(s, viewer));
  if (p.mine && s.phase === 'play') felt.append(element('span', 'tk-target'));
  const own = seat(chair(viewer, 0));
  p.message.textContent = s.phase === 'bid'
    ? p.mine ? 'How many tricks will you take?' : `${named(s.turn, viewer, mode)} is bidding…`
    : ended ? `Hand ${s.hand} is done.` : trickTalk('spades', s, legal, p, mode, ctx.busy);
  p.dock.append(own, p.message);

  if (s.phase === 'bid' && p.mine) felt.append(bidPanel(s, viewer, mode, bid => release(p, root, () => ctx.dispatch({ type: 'bid', bid }))));
  if (ended) p.grid.append(spadesSummary(s, viewer, mode, () => release(p, root, () => ctx.dispatch({ type: 'deal' }))));

  const cards = arrange('spades', s.hands[viewer]);
  const hand = layHand(p, root, {
    cards, verb: s.phase === 'play' ? 'Play' : 'Your card:', can: c => legal.includes(c), why: c => whyNot('spades', s, c, s.broken),
    choose: (card, from) => release(p, root, () => ctx.dispatch({ type: 'play', card }), from, cards.indexOf(card)),
  }, p.mine && s.phase === 'play');
  if (ended) p.board.classList.add('tk-ended');
  settle(p, root, s, ctx, hand.buttons, hand.list);
}

function bidPanel(s: Spades, viewer: number, mode: Mode, send: (bid: number) => void) {
  const panel = element('div', 'tb-paper tk-bid');
  const partner = s.bids[(viewer + 2) % 4], friend = named((viewer + 2) % 4, viewer, mode);
  const fair = (spades.cpu(s) as { bid: number }).bid;
  let bid = fair;
  const title = element('h2', '', 'Your bid');
  const note = element('p', '');
  note.setAttribute('aria-live', 'polite');
  const picks = element('div', 'tk-bids');
  picks.setAttribute('role', 'radiogroup');
  picks.setAttribute('aria-label', 'Your bid');
  const go = button('', () => send(bid));
  const keys = Array.from({ length: 14 }, (_, n) => {
    const b = element('button', 'tk-pick', n ? String(n) : 'Nil');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-label', n ? `Bid ${n}` : 'Bid nil');
    b.dataset.bid = String(n);
    b.onclick = () => choose(n);
    picks.append(b);
    return b;
  });
  function choose(n: number, focus = false) {
    bid = n;
    keys.forEach((b, i) => {
      b.setAttribute('aria-checked', String(i === n));
      b.tabIndex = i === n ? 0 : -1;
    });
    if (focus) keys[n].focus();
    go.textContent = n ? `Bid ${n}` : 'Bid nil';
    const advice = n === fair ? 'A fair bid for these cards. ' : '';
    note.textContent = advice + (!n ? 'Take no tricks at all for 100 points, or lose 100.'
      : partner === null ? `Each trick you bid is worth 10 if you and ${friend} make it.`
      : partner === 0 ? `${friend} bid nil, so these ${n} are yours alone.`
      : `With ${friend}’s ${partner}, your team needs ${n + partner}.`);
  }
  picks.onkeydown = e => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (step !== undefined) {
      e.preventDefault();
      choose(Math.min(13, Math.max(0, bid + step)), true);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      send(bid);
    }
  };
  choose(fair);
  const foot = element('div', 'tk-bid-foot');
  foot.append(note, go);
  panel.append(title, picks, foot);
  return panel;
}

function spadesSummary(s: Spades, viewer: number, mode: Mode, next: () => void) {
  const panel = element('div', 'tb-paper tk-summary');
  const teams = s.last!.teams, us = viewer % 2;
  const made = (t: number) => teams[t].contract >= 0;
  const pair = (t: number) => pairOf(t, viewer, mode);
  panel.append(element('h2', '', s.phase === 'over' ? 'Final scores' : mode === 'together' ? `Hand ${s.hand}`
    : teams[us].nil < 0 ? made(us) ? 'You made the bid but lost the nil' : 'You fell short and lost the nil'
    : teams[us].nil > 0 && made(us) ? 'Bid made, and the nil too'
    : made(us) ? made(1 - us) ? 'Both teams made it' : 'You made your bid, they didn’t' : made(1 - us) ? 'You fell short' : 'Nobody made it'));
  const sheet = element('table', 'tk-sheet');
  const sign = (n: number) => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0';
  const row = (label: string, cells: string[], cls = '') => {
    const tr = element('tr', cls);
    const th = element('th', '', label);
    th.scope = 'row';
    tr.append(th, ...cells.map(c => element('td', '', c)));
    return tr;
  };
  const head = element('tr', '');
  head.append(element('td', ''), ...[us, 1 - us].map(t => {
    const th = element('th', t === us ? 'tk-ours' : '', pair(t));
    th.scope = 'col';
    return th;
  }));
  const each = (fn: (l: (typeof teams)[number], t: number) => string) => [us, 1 - us].map(t => fn(teams[t], t));
  sheet.append(head, row('Bid and took', each(l => `${l.bid}, took ${l.took}`)), row('Contract', each(l => sign(l.contract))));
  if (teams.some(l => l.nil)) sheet.append(row('Nil', each(l => sign(l.nil))));
  sheet.append(row('Bags', each(l => sign(l.bags))));
  if (teams.some(l => l.penalty)) sheet.append(row('Ten bags', each(l => sign(l.penalty))));
  sheet.append(row('Score', each((_, t) => signed(s.scores[t])), 'tk-total'));
  panel.append(sheet);
  if (s.phase === 'summary') panel.append(button('Next hand', next));
  return panel;
}

/* ------------------------------------------------------------------ Hearts */

function heartsInfo(s: Hearts, c: number) {
  const now = s.taken[c].reduce((sum, card) => sum + points(card), 0);
  const queen = s.taken[c].includes(QUEEN_SPADES);
  return { now, queen, hearts: now - (queen ? points(QUEEN_SPADES) : 0) };
}
export function renderHearts(root: HTMLElement, s: Hearts, ctx: Context<HeartsAction>) {
  const { mode } = ctx;
  const ended = s.phase === 'summary' || s.phase === 'over';
  const moon = ended && s.last!.moon !== null;
  const p = setTable('hearts', root, s, ctx, heartsScene(moon));
  if (moon) p.board.dataset.moon = 'true';
  const { viewer, felt } = p;
  const legal = p.mine ? hearts.legal(s) : [];
  const chair = (c: number, at: number) => {
    const { now, queen, hearts: taken } = heartsInfo(s, c);
    const el = seat({
      chair: c, mode, at, you: mode === 'solo' && c === viewer, active: !ended && s.turn === c,
      won: s.trick.length === 4 && s.winner === c, info: `${s.scores[c]} ${s.scores[c] === 1 ? 'pt' : 'pts'}`,
    });
    if (now && !ended) {
      const chip = element('span', 'tk-hurt');
      if (taken) chip.append(`${taken}`, drawing('tk-heart', '<svg viewBox="-11 -12 22 23" fill="currentColor"><path d="M0 10C-2 6 -10 2 -10 -4C-10 -10 -3 -11 0 -6C3 -11 10 -10 10 -4C10 2 2 6 0 10Z"/></svg>'));
      if (queen) chip.append(element('b', '', 'Q♠'));
      chip.setAttribute('role', 'img');
      chip.setAttribute('aria-label', `${plural(now, 'point')} this hand${queen ? ', with the queen of spades' : ''}`);
      el.append(chip);
    }
    return el;
  };
  for (let at = 1; at < 4; at++) felt.append(chair((viewer + at) % 4, at));
  felt.append(trickOf(s, viewer));
  if (p.mine && s.phase === 'play') felt.append(element('span', 'tk-target'));
  p.dock.append(chair(viewer, 0), p.message);

  const to = (viewer + passStep(s.passing)) % 4;
  const cards = arrange('hearts', s.hands[viewer]);
  const first = s.phase === 'play' && s.tricks.every(n => !n) && s.hands[viewer].length === 13;
  const fresh = first ? s.received[viewer] : [];
  const giver = (viewer + 4 - passStep(s.passing)) % 4;

  if (s.phase === 'pass' && p.mine) {
    const picks: number[] = [];
    const paint = (focus?: number) => {
      felt.querySelector('.tk-pass')?.remove();
      p.grid.querySelector('.tk-hand')?.remove();
      const panel = passTray(picks, to, viewer, mode, s.passing, toggle, () => release(p, root, () => ctx.dispatch({ type: 'pass', cards: [...picks] })));
      felt.append(panel);
      p.message.textContent = picks.length < 3 ? `Choose ${3 - picks.length} ${picks.length ? 'more' : 'cards'} for ${named(to, viewer, mode)}.` : 'Ready to pass.';
      const hand = layHand(p, root, {
        cards, verb: 'Pass', marked: picks, can: c => picks.includes(c) || picks.length < 3, why: () => 'Three chosen. Tap one to take it back.', choose: toggle,
      }, true);
      if (focus !== undefined) {
        hand.list.forEach((b, i) => { b.tabIndex = i === focus ? 0 : -1; });
        hand.list[focus].focus({ preventScroll: true });
      }
      return hand;
    };
    function toggle(card: number) {
      const keyboard = keyed(p.board), i = picks.indexOf(card);
      if (i >= 0) picks.splice(i, 1);
      else picks.push(card);
      const from = p.board.querySelector<HTMLElement>(`.tk-hand [data-card="${card}"]`)?.getBoundingClientRect();
      p.board.classList.remove('tk-deal');
      paint(keyboard ? cards.indexOf(card) : undefined);
      if (i < 0) {
        const put = felt.querySelector<HTMLElement>(`.tk-pass [data-card="${card}"]`);
        if (put) glide(put, from, 260, { lift: true });
      }
    }
    const hand = paint();
    settle(p, root, s, ctx, hand.buttons, hand.list);
    return;
  }
  p.message.textContent = ended ? `Hand ${s.hand} is done.`
    : s.phase === 'pass' ? `${named(s.turn, viewer, mode)} is choosing three cards…`
    : fresh.length && !s.trick.length && p.mine ? `${named(giver, viewer, mode)} passed you ${fresh.map(short).join(' ')}. Lead the 2♣.`
    : fresh.length && s.trick.length < 4 ? `${named(giver, viewer, mode)} passed you ${fresh.map(short).join(' ')}. ${trickTalk('hearts', s, legal, p, mode, ctx.busy)}`
    : trickTalk('hearts', s, legal, p, mode, ctx.busy);
  const hand = layHand(p, root, {
    cards, fresh, verb: s.phase === 'play' ? 'Play' : 'Your card:', can: c => legal.includes(c), why: c => whyNot('hearts', s, c, s.broken),
    choose: (card, from) => release(p, root, () => ctx.dispatch({ type: 'play', card }), from, cards.indexOf(card)),
  }, p.mine && s.phase === 'play');
  if (ended) {
    p.board.classList.add('tk-ended');
    p.grid.append(heartsSummary(s, viewer, mode, () => release(p, root, () => ctx.dispatch({ type: 'deal' }))));
  }
  settle(p, root, s, ctx, hand.buttons, hand.list);
}

function passTray(picks: number[], to: number, viewer: number, mode: Mode, passing: Hearts['passing'], toggle: (card: number) => void, send: () => void) {
  const panel = element('div', 'tk-pass');
  const who = named(to, viewer, mode);
  const slots = element('div', 'tk-slots');
  for (let i = 0; i < 3; i++) {
    const card = picks[i];
    if (card === undefined) slots.append(element('span', 'tk-slot'));
    else {
      const b = element('button', 'tk-slot tk-filled');
      b.type = 'button';
      b.tabIndex = -1;
      b.dataset.card = String(card);
      b.setAttribute('aria-label', `Take back ${nameOf(card)}`);
      b.onclick = () => toggle(card);
      b.append(face(card));
      slots.append(b);
    }
  }
  const arrow = { left: '←', right: '→', across: '↑', hold: '' }[passing];
  const go = button(picks.length < 3 ? `Pass three to ${who} ${arrow}` : `Pass to ${who} ${arrow}`, picks.length === 3 ? send : undefined);
  go.setAttribute('aria-label', `Pass three cards to ${who}, ${passing === 'across' ? 'across the table' : `on your ${passing}`}`);
  panel.append(slots, go);
  return panel;
}

function heartsSummary(s: Hearts, viewer: number, mode: Mode, next: () => void) {
  const panel = element('div', 'tb-paper tk-summary');
  const { points: got, moon } = s.last!;
  const clean = got.map((n, c) => n ? -1 : c).filter(c => c >= 0);
  const who = (c: number) => named(c, viewer, mode);
  const you = mode === 'solo';
  panel.append(element('h2', '', moon !== null ? `${who(moon)} shot the moon!`
    : s.phase === 'over' ? 'Final scores'
    : you ? got[viewer] ? `You took ${plural(got[viewer], 'point')}` : 'A clean hand for you' : `Hand ${s.hand}`));
  if (moon !== null) panel.append(element('p', '', `${who(moon)} took all 26 points, so everyone else gets 26.`));
  else if (you && !got[viewer] && s.phase === 'summary' && clean.length === 1) panel.append(element('p', '', 'Everybody else took something.'));
  const list = element('ol', 'tk-ranks');
  const seats = [0, 1, 2, 3].sort((a, b) => s.scores[a] - s.scores[b] || a - b);
  for (const c of seats) {
    const li = element('li', c === viewer && you ? 'tk-me' : '');
    const bar = element('span', 'tk-bar');
    bar.style.setProperty('--full', String(Math.min(1, s.scores[c] / 100)));
    li.append(medal(c), element('strong', '', who(c)), bar, element('span', 'tk-gain', got[c] ? `+${got[c]}` : '0'), element('b', '', String(s.scores[c])));
    list.append(li);
  }
  panel.append(list);
  if (s.phase === 'summary') {
    panel.append(element('p', 'tk-foot', 'Lowest score wins when somebody reaches 100.'), button('Next hand', next));
  }
  return panel;
}

/* ------------------------------------------------------- the handoff screen */

/** What everyone may see while the screen is passed: the scene, the trick and the last bid. */
export function cover(kind: Kind, root: HTMLElement, s: Spades | Hearts) {
  root.append(kind === 'spades' ? spadesScene() : heartsScene());
  if (s.phase !== 'play' || !s.trick.length) return;
  const open = element('div', 'tb-public tb-board');
  const row = element('div', 'tk-shown');
  for (const p of s.trick) {
    const card = element('span', s.winner === p.chair ? 'tk-best' : '');
    card.append(picture(p.card), element('small', '', chairName(p.chair, 'together').replace('Player ', 'P')));
    row.append(card);
  }
  open.append(row, element('p', 'tb-prompt', s.winner !== null ? `${chairName(s.winner, 'together')} takes the trick.` : `${chairName(s.trick[0].chair, 'together')} led ${suitNames[suit(s.trick[0].card)]}.`));
  root.prepend(open);
}
