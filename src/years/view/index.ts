// Orchard Years, played on one road for the whole match. The rules settle and save each decision
// first; the road then plays back what happened at a pace people can follow. Leaving, reloading or
// skipping therefore never changes a result.
import type { Session } from '../../contract';
import { type Clock, clockwork } from '../../harbor/view/clock';
import { preferences } from '../../harbor/view/speed';
import { tableSound } from '../../sound';
import type { Action, Engine, Event, Seat, Shown, State } from '../types';
import { children, hearth, keepsake, mailbox, sale, standings, wager } from './papers';
import { housePicture, jobPicture } from './pictures';
import { type Choice as Pick, setup } from './setup';
import { type Act, type Choice, layTable, type Line, type Table } from './table';
import { aboard, ahead, describe, isYou, journey, nextStop, PACE, rolling, tell, type Telling, together, foretell, usd } from './words';

// One speed for every match, shared with Harbor Houses.
export { preferences };
export { departures } from './words';

type Save = (state: State, finished: boolean) => void;
type Cash = Extract<Event, { type: 'cash' }>;

// The last wagons chosen this visit, so a rematch starts from the same ones.
const recent: { solo: Pick; together: Pick } = {
  solo: { pieces: ['fox'], rivals: 3 },
  together: { pieces: [], rivals: 0 },
};

export function mountYears(root: HTMLElement, state: State, save: Save, engine: Engine): Session {
  let match: Session | undefined;
  let gone = false;
  if (state.stage === 'setup')
    match = setup(root, engine, state, recent[state.mode], (pieces) => {
      const next = engine.act(state, { type: 'begin', pieces }).state;
      if (gone || next === state) return;
      save(next, false);
      if (gone) return;
      match?.destroy();
      window.scrollTo(0, 0);
      match = playMatch(root, next, save, engine);
    });
  else match = playMatch(root, state, save, engine);
  return {
    pause: () => match?.pause(),
    destroy() {
      gone = true;
      match?.destroy();
      root.replaceChildren();
    },
  };
}

/** The table as it stands, with nothing moving and nothing to press. */
export function settled(root: HTMLElement, state: State, engine: Engine, dispatch: (a: Action) => void = () => {}): Session {
  if (state.stage === 'setup')
    return setup(root, engine, state, { ...recent[state.mode] }, (pieces) => dispatch({ type: 'begin', pieces }));
  const clock = clockwork(root);
  const nothing = () => {};
  const table = layTable(root, engine, clock, state, { spin: nothing, space: nothing, walk: nothing, player: nothing, map: nothing, leave: nothing }, true);
  table.sync(engine.shown(state));
  table.log(state.log);
  if (state.stage === 'done') final(table, engine, state);
  else {
    table.turn(state.seat);
    table.say(called(engine, state, 'Your turn', nextStop(engine, state.players[state.seat].at, state.players[state.seat].way)));
    table.wheel(state.stage === 'spin');
  }
  table.road.cut();
  return {
    pause: clock.pause,
    destroy() {
      clock.destroy();
      table.destroy();
    },
  };
}

/** On a shared screen every question starts with who it is for. */
function called(engine: Engine, s: State, say: string, note = ''): Line {
  const text = isYou(s, s.seat) ? say : `${engine.name(s, s.seat)}, ${say[0].toLowerCase()}${say.slice(1)}`;
  return { who: s.seat, say: text, note };
}
function final(table: Table, engine: Engine, s: State) {
  table.turn(null);
  table.wheel(false);
  table.choices(null);
  table.paper(standings(engine, s));
  table.road.show({ home: true, target: null, ahead: null, count: null, roads: null });
  table.road.lanterns(s.winners);
  table.road.waving(true);
  table.say(tell(engine, s, s, [{ type: 'over', winners: s.winners }], 0, engine.shown(s))!);
  table.acts([]);
}

function playMatch(root: HTMLElement, first: State, save: Save, engine: Engine): Session {
  let now = first;
  let board: Shown = engine.shown(first); // as drawn, which trails `now` while events play
  let gone = false;
  let waiting = false; // a person is choosing
  let ended = false;
  let rush = false; // on to the finish without stopping
  let again = false; // this spin follows a stop in the same turn
  let missed = ''; // the last thing said during a turn that was skipped
  let turning = first.seat;
  let trip: { n: number; to: number; left: number } | null = null; // the roll now playing
  let shown: number[] = []; // the careers or houses on the table
  let looking: { space: number } | { seat: Seat } | null = null;
  let mapped = false;
  let answer: (() => void) | null = null; // the button on a card of your own
  const log = [...first.log];

  const clock: Clock = clockwork(root);
  const table = layTable(root, engine, clock, first, { spin, space, walk, player, map, leave });
  const { road } = table;
  const name = (seat: Seat) => engine.name(now, seat);
  const person = (seat: Seat) => now.mode === 'together' || seat === 0;

  /** Heard as it is shown. A skipped or abandoned turn stays quiet. */
  const sound = (cue: string) => {
    if (!gone && !clock.fast) tableSound('years', cue);
  };

  // ---------- looking around, at any time ----------
  // Play waits while someone reads.
  const hold = () => clock.hold(!waiting && !ended && !answer && (looking !== null || mapped));
  function space(id: number) {
    looking = { space: id };
    road.show({ look: id, target: id });
    table.peek(describe(engine, now, board, id), looking);
    hold();
  }
  function walk(way: 'on' | 'back' | 'over') {
    const { spaces } = engine;
    const at = looking && 'space' in looking ? looking.space : board.at[turning];
    const came = (id: number) => spaces.findIndex((s) => s.next.includes(id));
    if (way === 'on') {
      const to = (at === board.at[turning] && board.way[turning]) || spaces[at].next[0];
      if (to !== undefined) space(to);
    } else if (way === 'back') space(at ? came(at) : 0);
    else {
      // The first space of each road at a fork stands across from the other.
      const fork = at ? spaces[came(at)].next : spaces[0].next;
      const over = fork.find((id) => id !== at);
      if (over !== undefined) space(over);
    }
  }
  function player(seat: Seat) {
    if (looking && 'seat' in looking && looking.seat === seat) return leave();
    if (mapped) map();
    looking = { seat };
    road.show({ look: null, seat, target: goal() });
    table.peek(aboard(engine, now, board, seat), looking);
    hold();
  }
  function map() {
    dismiss();
    mapped = !mapped;
    table.map(mapped);
    hold();
  }
  const goal = () => trip?.to ?? null;
  function dismiss() {
    if (!looking) return;
    looking = null;
    road.show({ look: null, seat: turning, target: goal() });
    table.peek(null);
    hold();
  }
  /** Escape, or a tap on nothing in particular. */
  function leave() {
    if (looking) dismiss();
    else if (mapped) map();
  }
  function back() {
    dismiss();
    if (mapped) map();
  }

  // ---------- decisions ----------
  async function loop() {
    while (!gone) {
      if (now.stage === 'done') return finish(true);
      if (person(now.seat)) return prompt();
      await take(engine.choose(now));
    }
  }
  async function take(action: Action) {
    const before = now;
    const turn = engine.act(before, action);
    if (turn.state === before) throw Error(`Orchard Years: ${engine.problem(before, action)}`);
    waiting = false;
    now = turn.state;
    save(now, false); // saved before a single frame plays
    if (!gone) await play(before, turn.events);
  }
  function decide(action: Action) {
    if (!waiting || engine.problem(now, action)) return;
    waiting = false;
    back();
    void take(action).then(loop);
  }
  function spin() {
    decide({ type: 'spin' });
  }

  // ---------- playing back what happened ----------
  async function play(before: State, events: readonly Event[]) {
    const after = now;
    const said = engine.lines(events, after);
    controls();
    for (let i = 0; i < events.length && !gone; ) {
      const e = events[i];
      const group = events.slice(i, i + together(events, i));
      // A skip ends with the turn it was pressed in. The next one plays at its own pace again.
      if (clock.fast && (e.type === 'finale' || (e.type === 'turn' && !rush))) {
        catchUp();
        clock.settle();
        rush = false;
      }
      const told = tell(engine, before, after, events, i, board);
      const next = group.reduce((b, x) => engine.apply(b, x), board);
      if (e.type === 'turn') turning = e.seat;
      if (e.type === 'turn' || e.type === 'again') again = e.type === 'again';
      const rest = clock.fast ? 0 : await perform(events, i, group, told, next);
      if (gone) return;
      if (clock.fast && told && e.type !== 'turn' && e.type !== 'again' && e.type !== 'spin') missed = told.say;
      board = next;
      for (const text of said.slice(i, i + group.length)) if (text) log.unshift(text);
      if (!clock.fast) {
        table.sync(board, false);
        table.log(log);
        if (rest) await clock.sleep(rest);
      }
      i += group.length;
    }
    if (clock.fast && !gone) catchUp();
  }
  /** After a skip: the table as it now stands. */
  function catchUp() {
    dismiss();
    trip = null;
    clear();
    table.sync(board);
    table.log(log);
  }
  function clear() {
    shown = [];
    table.choices(null);
    table.chosen(-1);
    table.paper(null);
    road.show({ target: null, ahead: null, count: null, roads: null });
  }
  function controls() {
    const acts: Act[] = [{ label: 'Skip', run: skip }];
    if (now.mode === 'solo' && board.place[0] && !board.place.every(Boolean))
      acts.push({ label: 'Skip to the finish', run() { rush = true; skip(); } });
    table.acts(acts);
    table.wheel(!shown.length);
  }
  function skip() {
    back();
    clock.skip();
  }
  /** Your own card waits until you have read it. */
  function read(label: string) {
    return new Promise<void>((done) => {
      answer = () => {
        answer = null;
        done();
      };
      table.acts([{ label, go: true, run: () => answer?.() }]);
    });
  }

  /** The part that moves, before the board changes. Returns how long to leave the sentence up. */
  async function perform(events: readonly Event[], i: number, group: readonly Event[], told: Telling | null, next: Shown): Promise<number> {
    const e = group[0];
    const wait = told?.hold ?? 0;
    const say = () => { if (told) table.say(told); };
    const sums = group.filter((x): x is Cash => x.type === 'cash');
    switch (e.type) {
      case 'turn':
        clear();
        missed = '';
        table.turn(e.seat);
        if (!person(e.seat)) say();
        controls();
        return wait;
      case 'again':
        clear();
        say();
        controls();
        return wait;
      case 'spin': {
        if (e.use === 'duel') return duel(e, group[1] as typeof e, say, wait);
        const house = board.house[e.seat];
        if (e.use === 'home' && house !== null) {
          table.paper(sale(engine, now, e.seat, house));
          table.wheel(true);
        }
        const you = name(e.seat) === 'You';
        table.say({
          who: e.seat, say: you ? 'Spinning' : `${name(e.seat)} spins`,
          note: foretell(engine, now, board, e.seat, e.use),
        });
        sound('wheel');
        await table.spin(e.value);
        const roll = e.use === 'move' ? journey(events, i + 1) : null;
        if (roll) {
          trip = { n: e.value, to: roll.to, left: roll.spaces };
          road.show({ ahead: null, target: roll.to, count: { n: e.value, left: roll.spaces } });
        }
        if (house !== null && e.use === 'home') table.paper(sale(engine, now, e.seat, house, e.value));
        say();
        return roll ? PACE.number : wait;
      }
      case 'move': {
        let from = e.from;
        for (const id of e.path) {
          await road.step(e.seat, from, id, PACE.space);
          if (gone || clock.fast) return 0;
          from = id;
          sound('hop');
          table.progress(e.seat, id);
          if (!trip) continue;
          trip.left--;
          road.show({ count: trip.left ? { n: trip.n, left: trip.left } : null });
          if (trip.left) table.note(rolling(trip.left, engine.spaces[trip.to]));
        }
        return 0;
      }
      case 'land':
        trip = null;
        await clock.sleep(PACE.land);
        sound('land');
        say();
        return wait;
      case 'road':
        table.choices(null);
        road.show({ roads: null, target: null });
        sound('stamp');
        say();
        controls();
        return wait;
      case 'deal':
        sound('draw');
        if (person(e.seat)) return 0; // asked in a moment, with the same cards
        deal(e.what, e.choices, e.seat);
        table.wheel(false);
        say();
        return wait;
      case 'career':
        table.chosen(shown.indexOf(e.to));
        sound('stamp');
        say();
        return wait;
      case 'raise':
        sound('upgrade');
        if (board.career[e.seat] !== null) table.chosen(shown.indexOf(board.career[e.seat]!));
        say();
        return wait;
      case 'house':
        table.chosen(shown.indexOf(e.house!));
        if (e.house !== null) sound('build');
        say();
        await road.cheer(e.seat, wait);
        return 0;
      case 'card':
        table.paper(mailbox(engine, now, e.seat, e.card));
        sound('draw');
        say();
        if (!person(e.seat)) return wait;
        // With three or more players the next question is on the card itself.
        if (now.stage === 'pick' && now.card === e.card) return 0;
        await read(reply(events.slice(i + 1), e.seat));
        if (!gone) controls();
        return 0;
      case 'pick':
        sound('target');
        say();
        return wait;
      case 'family': {
        const kids = e.children - board.children[e.seat];
        sound('home');
        say();
        await road.hop(e.seat, e.spouse !== board.spouse[e.seat] ? 'spouse' : kids, wait);
        return 0;
      }
      case 'retire':
        sound('home');
        say();
        await road.park(e.seat, e.place, PACE.camera);
        return Math.max(0, wait - PACE.camera);
      case 'finale':
        clear();
        table.turn(null);
        table.wheel(false);
        road.show({ home: true });
        road.waving(true);
        table.acts([{ label: 'Skip to the result', run: skip }]);
        say();
        return wait;
      case 'open':
        table.wheel(false);
        table.paper(keepsake(engine, now, e.seat, e.space));
        await clock.sleep(PACE.chest * 0.35);
        if (gone || clock.fast) return 0;
        table.paper(keepsake(engine, now, e.seat, e.space, e.value));
        sound('shortcut');
        say();
        await table.money(sums, next, PACE.chest * 0.65);
        return PACE.chest * 0.35;
      case 'over':
        final(table, engine, now);
        return wait;
      case 'loan':
      case 'cash': {
        const why = sums[0]?.why;
        if (why === 'payday' && trip?.left) {
          // Paid in passing: the roll pauses, and the sentence about it stays.
          table.note(`Payday. ${told!.say}.`);
          sound('pay');
          await table.money(group, next, PACE.passing);
          return 0;
        }
        const paid = sums.map((x) => ({ seat: (why === 'loans' ? x.from : x.to)!, amount: x.amount }));
        if (why === 'children') table.paper(children(engine, now, board, paid));
        if (why === 'loans') table.paper(hearth(engine, now, board, paid));
        if (why === 'children' || why === 'loans') table.wheel(false);
        // Coins for money coming in, fewer and falling for money going out, a stamp for a new loan.
        const gained = sums.some((x) => x.to !== null && (x.from === null || x.to === turning));
        sound(group.some((x) => x.type === 'loan') ? 'stamp' : gained ? 'pay' : 'sell');
        say();
        await table.money(group, next, PACE.money);
        return wait;
      }
      default:
        say();
        return wait;
    }
  }
  async function duel(mine: Extract<Event, { type: 'spin' }>, theirs: typeof mine, say: () => void, wait: number) {
    const seats = [mine.seat, theirs.seat] as const;
    const { effect } = engine.cards[now.deck[now.deck.length - 1]]; // a drawn card goes to the bottom
    const prize = 'amount' in effect ? effect.amount : 0;
    const spun: number[] = [];
    table.paper(wager(engine, now, seats, spun, prize));
    for (const e of [mine, theirs]) {
      table.say({ who: e.seat, say: name(e.seat) === 'You' ? 'Spinning' : `${name(e.seat)} spins`, note: spun.length ? `The number to beat is ${spun[0]}.` : 'The higher spin wins.' });
      sound('wheel');
      await table.spin(e.value, PACE.wheel * 0.7);
      if (gone || clock.fast) return 0;
      spun.push(e.value);
      table.paper(wager(engine, now, seats, spun, prize));
      await clock.sleep(PACE.number);
    }
    say();
    return wait;
  }
  /** What the button on your own card says: what is about to happen. */
  function reply(rest: readonly Event[], seat: Seat): string {
    const sums = rest.filter((x): x is Cash => x.type === 'cash' && x.why === 'card');
    const kind = rest.find((x) => x.type !== 'loan')?.type;
    if (kind === 'raise') return 'Take the raise';
    if (kind === 'keepsake') return 'Keep it';
    if (kind === 'pick') return rest.some((x) => x.type === 'spin') ? 'Spin against them' : `Collect ${usd(sums[0].amount)}`;
    const total = sums.reduce((sum, x) => sum + (x.to === seat ? x.amount : -x.amount), 0);
    return total ? `${total > 0 ? 'Collect' : 'Pay'} ${usd(Math.abs(total))}` : 'Put it back';
  }

  /** Careers or houses side by side. Only a person's can be pressed. */
  function deal(what: 'career' | 'house', choices: readonly number[], seat: Seat) {
    shown = [...choices];
    const season = road.season(seat);
    const p = now.players[seat];
    const ask = person(seat) && waiting;
    const cards = choices.map((id): Choice => {
      if (what === 'house') {
        const { name: home, price, low, high } = engine.houses[id];
        return {
          art: housePicture(home, season, 232, 158), name: home, sum: usd(price),
          lines: [`Sells for ${usd(low)} or ${usd(high)}`, short(price, p.cash)].filter(Boolean),
          run: ask ? () => decide({ type: 'house', house: id }) : undefined,
        };
      }
      const { name: job, pay: base, raise } = engine.careers[id];
      const kept = board.career[seat] === id;
      return {
        art: jobPicture(p.piece, job, season, 232, 158), name: job, tag: kept ? 'NOW' : undefined,
        sum: usd(base + raise * (board.raises[seat] + (kept ? 1 : 0))),
        lines: [kept ? (raise ? 'Stay, and get a raise' : 'Stay. This pay never changes') : raise ? `Each raise adds ${usd(raise)}` : 'No raises, the pay is fixed'],
        run: ask ? () => decide({ type: 'career', career: id }) : undefined,
      };
    });
    table.chosen(-1);
    table.choices(cards);
  }
  const short = (price: number, cash: number) => (price > cash ? `You would borrow ${usd(Math.ceil((price - cash) / 10_000) * 10_000)}` : '');

  // ---------- asking a person ----------
  function prompt() {
    waiting = true;
    clock.settle();
    const s = now;
    const { seat } = s;
    const me = s.players[seat];
    const may = engine.options(s);
    const news = missed ? `${missed}. ` : '';
    missed = '';
    turning = seat;
    trip = null;
    if (s.stage !== 'pick') clear();
    table.turn(seat);
    table.wheel(s.stage === 'spin', true);
    switch (s.stage) {
      case 'spin': {
        table.say(called(engine, s, me.at === 0 ? 'Spin to set off' : again ? 'Spin again' : 'Your turn', news + nextStop(engine, me.at, me.way)));
        road.show({ ahead: ahead(engine, me.at, me.way) });
        table.acts([{ label: 'Spin', go: true, run: spin }]);
        return;
      }
      case 'road': {
        const roads = engine.roads.filter((r) => may.roads.includes(r.to));
        const then = me.at === 0 ? 'They meet again before the wedding.' : 'They meet again further on.';
        table.say(called(engine, s, 'Pick a road', news + then));
        road.show({ roads: may.roads });
        table.acts(roads.map(({ name: label, note, to, cost }) => ({
          label, small: [note, cost ? short(cost, me.cash) && `${short(cost, me.cash)}.` : ''].filter(Boolean).join(' '),
          near: (on) => road.show({ target: on ? to : null }),
          run: () => decide({ type: 'road', to }),
        })));
        return;
      }
      case 'career': {
        const held = me.career !== null && may.careers.includes(me.career);
        table.say(called(engine, s, held ? 'Stay, or change career' : 'Pick a career', `${news}${held ? 'Your raises come with you.' : 'It pays you every payday.'}`));
        deal('career', may.careers, seat);
        table.acts([]);
        return;
      }
      case 'house':
        table.say(called(engine, s, 'Pick a home', `${news}You sell it at the end: 6 or more on the wheel gets the higher price.`));
        deal('house', may.houses, seat);
        table.acts([{ label: 'Keep renting', run: () => decide({ type: 'house', house: null }) }]);
        return;
      case 'pick': {
        const { effect } = engine.cards[s.card!];
        const claim = effect.do === 'claim';
        table.paper(mailbox(engine, s, seat, s.card!));
        table.say(called(engine, s, claim ? 'Who pays you?' : 'Who will you spin against?', claim ? '' : 'A tie goes to you.'));
        table.acts(may.targets.map((target) => ({
          label: name(target), small: usd(s.players[target].cash), seat: target, run: () => decide({ type: 'pick', seat: target }),
        })));
      }
    }
  }
  function finish(announce: boolean) {
    waiting = false;
    ended = true;
    clock.settle();
    back();
    clock.hold(false);
    board = engine.shown(now);
    table.sync(board);
    table.log(log);
    final(table, engine, now);
    // The app shows the result and may replace this table at once.
    if (announce) save(now, true);
  }

  // ---------- opening the table, new or resumed ----------
  table.sync(board);
  table.turn(now.seat);
  table.log(log);
  if (now.stage === 'done') finish(false);
  else void loop();
  return {
    pause() {
      clock.pause();
      road.pause();
    },
    destroy() {
      gone = true;
      clock.destroy();
      table.destroy();
    },
  };
}
