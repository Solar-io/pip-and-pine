// Harbor Houses, played on one table for the whole match. The rules settle and save each decision
// first; the table then replays what happened at a pace people can follow. Leaving, reloading or
// skipping therefore never changes a result.
import type { Session } from '../../contract';
import { AUCTION_STEP, LAST_CALL, PIECES, SETS } from '../board';
import type { Action, Engine, Event, Seat, State } from '../types';
import { clockwork } from './clock';
import { type Bids, bidStrip, deed, drawn as drawnCard, offerPaper, standings } from './papers';
import { type Choice, setup } from './setup';
import { blank, type Draft, holdingsPanel, properties, trade } from './sheets';
import { type Act, type Line, layTable } from './table';
import { destination, ending, family, heldBy, isYou, kin, ownable, recap, tell, usd, verb } from './words';

type Save = (state: State, finished: boolean) => void;
type Change = Extract<Action, { space: number }>;

// The last table chosen this visit, so a rematch starts from the same one.
const recent: { solo: Choice; together: Choice } = {
  solo: { pieces: [PIECES[0]], level: 'relaxed', rivals: 3 },
  together: { pieces: [], level: 'relaxed', rivals: 0 },
};

export function mountHarbor(root: HTMLElement, state: State, save: Save, engine: Engine): Session {
  let match: Session | undefined;
  let gone = false;
  if (state.stage === 'setup')
    setup(root, state, recent[state.mode], (choice) => {
      const next = engine.act(state, { type: 'begin', pieces: choice.pieces, level: choice.level }).state;
      if (gone || next === state) return;
      save(next, false);
      if (gone) return;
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

function playMatch(root: HTMLElement, first: State, save: Save, engine: Engine): Session {
  const { spaces } = engine;
  let now = first;
  let board = engine.shown(first); // as drawn, which trails `now` while events play
  let gone = false;
  let waiting = false; // a person is choosing
  let line: Line | null = null; // the last thing said
  let building = false; // the last thing shown was a building going up
  let dice: readonly number[] | null = first.dice;
  let since: Event[] = []; // everything since your last turn ended
  let draft: Draft | undefined;
  let peeking: number | null = null;
  const log = [...first.log];
  const bids: Bids = new Map();

  const clock = clockwork(root);
  const table = layTable(root, engine, clock, first, { inspect, dismiss, player });
  const name = (seat: Seat) => engine.name(now, seat);
  const paper = (space: number) => deed(engine, now, board.lots, space);

  // ---------- looking around, at any time ----------
  // Play waits while someone reads.
  function inspect(space: number) {
    if (now.stage === 'done') return;
    peeking = space;
    clock.hold(!waiting);
    table.peek(
      deed(engine, now, board.lots, space, {
        close: dismiss,
        turn(step) {
          inspect((space + step + spaces.length) % spaces.length);
          root.querySelector<HTMLElement>(step < 0 ? '.hh-prev' : '.hh-next')?.focus({ preventScroll: true });
        },
      }),
    );
  }
  function dismiss() {
    if (peeking === null) return;
    const space = peeking;
    peeking = null;
    table.peek();
    table.focusSpace(space);
    clock.hold(false);
  }
  function player(seat: Seat) {
    const seen = {
      ...now,
      lots: board.lots,
      players: now.players.map((p, i) => ({ ...p, cash: board.cash[i], passes: p.passes.slice(0, board.passes[i]) })),
    };
    clock.hold(!waiting);
    const close = () => {
      table.closeSheet();
      clock.hold(false);
    };
    const may = waiting && engine.options(now).tradeWith.includes(seat);
    const act = { label: `Trade with ${name(seat)}`, go: true, run: () => openTrade(blank(seat)) };
    table.sheet(holdingsPanel(engine, seen, seat, close, may ? act : undefined));
  }

  // ---------- decisions ----------
  async function loop() {
    while (!gone) {
      if (now.stage === 'done') return finish(true);
      if (now.mode === 'together' || now.seat === 0) return prompt();
      await take(engine.choose(now));
    }
  }
  async function take(action: Action) {
    const before = now;
    const turn = engine.act(before, action);
    if (turn.state === before) throw Error(`Harbor: ${engine.problem(before, action)}`);
    commit(turn.state);
    if (!gone) await play(before, turn.events);
  }
  /** Saved before a single frame plays. */
  function commit(next: State) {
    waiting = false;
    now = next;
    save(now, false);
  }
  function decide(action: Action) {
    if (!waiting || engine.problem(now, action)) return;
    table.closeSheet();
    dismiss();
    void take(action).then(loop);
  }

  // ---------- playing back what happened ----------
  async function play(before: State, events: readonly Event[], from = 0) {
    const after = now;
    const rivals = after.mode === 'solo' && (before.seat !== 0 || after.seat !== 0);
    table.playing(rivals ? 'Skip to my turn' : 'Skip');
    table.log(log);
    for (let i = from; i < events.length; i++) {
      const e = events[i];
      const told = tell(engine, before, after, events, i, board);
      if (told) line = told;
      if (!clock.fast) {
        if (e.type === 'dice') {
          await table.roll(e.dice);
          dice = e.dice;
        } else if (e.type === 'turn') dice = null;
        if (told) table.say(told, dice);
        await perform(events, i, building);
      }
      board = engine.apply(board, e);
      since.push(e);
      const text = engine.say(e, after);
      if (text) log.unshift(text);
      if (clock.fast) continue;
      table.sync(board, after);
      settle(e);
      if (text) table.log(log);
      // One building after another goes up quickly. The first and any other news keep their time.
      const more = building && e.type === 'houses';
      if (told?.hold) await clock.sleep(more ? told.hold * 0.3 : told.hold);
      building = e.type === 'houses' || (building && e.type === 'cash' && e.why === 'build');
    }
    if (clock.fast) {
      dismiss();
      dice = after.dice;
      table.turn(after.actor);
      table.sync(board, after);
      table.log(log);
      table.lay();
      if (line) table.say(line, dice);
    }
    rounds();
    if (!after.auction) {
      bids.clear();
      table.extra();
    }
  }

  /** The part that moves, before the board changes. */
  async function perform(events: readonly Event[], i: number, again: boolean) {
    const e = events[i];
    switch (e.type) {
      case 'turn':
        table.turn(e.seat);
        table.lay();
        return;
      case 'move':
        if (e.how === 'jail') return table.sentToJail(e.seat);
        if (events[i - 1]?.type !== 'cash') table.trace();
        return table.walk(e.seat, e.path, destination(events, i)!);
      case 'land':
        return table.lay(paper(e.space));
      case 'card':
        table.trace(board.at[e.seat]);
        return table.lay(drawnCard(engine, e.deck, e.card));
      case 'cash':
        return table.pay(e.from, e.to, e.amount, !(again && e.why === 'build'));
      case 'auction':
        bids.clear();
        return table.extra(bidStrip(engine, now, bids));
      case 'bid':
      case 'pass':
        bids.set(e.seat, e.type === 'bid' ? e.amount : 'passed');
        return table.extra(bidStrip(engine, now, bids));
      case 'offer':
        // Drawn from the ownership on the table, before any swap.
        return table.lay(offerPaper(engine, { ...now, lots: board.lots }, e.offer));
      case 'over':
        return table.lay(standings(engine, now));
    }
  }
  /** What to leave showing once the board has changed. */
  function settle(e: Event) {
    if (e.type === 'deed' && e.to !== null) {
      table.stamp(e.space);
      if (e.why !== 'bankrupt') table.lay(paper(e.space));
    } else if (e.type === 'houses' && e.to > e.from) table.lay(paper(e.space));
    else if (e.type === 'mortgage') table.lay(paper(e.space));
    else if (e.type === 'set') table.trace(undefined, SETS[e.group]);
    else if (e.type === 'turn') rounds();
    else if (e.type === 'answer' && !e.accepted) table.lay();
  }
  function rounds() {
    const left = now.lastRound - now.round + 1;
    table.round(
      left > LAST_CALL
        ? `Round ${now.round} of ${now.lastRound}`
        : left === 1
          ? 'Last round'
          : `Last call: ${left} rounds left`,
    );
  }

  // ---------- asking a person ----------
  function prompt() {
    waiting = true;
    clock.settle();
    const s = now;
    const { seat } = s;
    const may = engine.options(s);
    const me = s.players[seat];
    const you = isYou(s, seat);
    // On a shared screen every question starts with who it is for.
    const call = (text: string) => (you ? text : `${name(seat)}, ${text[0].toLowerCase()}${text.slice(1)}`);
    const manage: Act = {
      label: may.build.length ? 'Build' : 'Properties',
      off: !s.lots.some((l) => l.owner === seat),
      run: openProperties,
    };
    const swap: Act = {
      label: 'Trade',
      off: !may.tradeWith.length || !s.lots.some((l) => l.owner !== null),
      run: () => openTrade(),
    };
    table.log(log, may.plain.includes('concede') ? { label: 'Concede match', run: concede } : undefined);

    switch (s.stage) {
      case 'roll': {
        if (me.jail) {
          table.say({
            who: seat,
            say: call('You are in jail'),
            note: 'Roll a double to get out, or pay $50. After the third try you have to pay.',
          });
          const ways: Act[] = [
            { label: 'Roll for a double', small: `try ${me.jail} of 3`, go: true, run: () => decide({ type: 'roll' }) },
            {
              label: 'Pay $50',
              small: 'then roll',
              off: !may.jail.includes('cash'),
              run: () => decide({ type: 'jail', use: 'cash' }),
            },
          ];
          if (may.jail.includes('pass'))
            ways.push({ label: 'Use a jail pass', small: 'then roll', run: () => decide({ type: 'jail', use: 'pass' }) });
          table.choices(ways, [manage, swap]);
          return;
        }
        const fresh = s.dice === null;
        if (!fresh) table.say({ ...(line ?? { who: seat, say: 'Roll again' }), note: again(line?.note) }, dice);
        // Trading or paying out of jail before the roll leaves its own line up.
        else if (line && since.length && since[since.length - 1].type !== 'turn') table.say(addressed(line));
        else {
          const news = you ? recap(engine, s, since) : '';
          table.say({
            who: seat,
            say: call('Your turn'),
            note:
              news ||
              (s.round === 1
                ? 'Roll the dice to set off from Start.'
                : `You are on ${spaces[me.at].name} with ${usd(me.cash)}.`),
          });
        }
        table.choices([
          { label: fresh ? 'Roll the dice' : 'Roll again', go: true, run: () => decide({ type: 'roll' }) },
          manage,
          swap,
        ]);
        return;
      }
      case 'buy': {
        const space = spaces[me.at];
        const price = space.price!;
        const all = family(spaces, me.at).length;
        const mine = heldBy(s.lots, spaces, me.at, seat) + 1;
        const short = !may.plain.includes('buy');
        table.trace(me.at);
        table.lay(paper(me.at));
        table.say(
          {
            who: seat,
            say: `${space.name} is for sale`,
            note: `You would own ${mine === all ? 'all' : `${mine} of the`} ${all} ${kin(space)}.`,
          },
          dice,
        );
        table.choices([
          {
            label: `Buy for ${usd(price)}`,
            small: short ? `you have ${usd(me.cash)}` : `leaves you ${usd(me.cash - price)}`,
            go: !short,
            off: short,
            run: () => decide({ type: 'buy' }),
          },
          { label: 'Auction it', small: 'highest bid wins', go: short, run: () => decide({ type: 'auction' }) },
        ]);
        return;
      }
      case 'auction': {
        const { space, bid, leader } = s.auction!;
        const { min, max } = may.bid ?? { min: bid + AUCTION_STEP, max: 0 };
        const steps = spaces[space].price! >= 200 ? [0, 40, 90] : [0, 20, 50];
        table.trace(space);
        table.lay(paper(space));
        table.extra(bidStrip(engine, s, bids));
        table.say({
          who: seat,
          say:
            leader === null
              ? `${spaces[space].name} is up for auction`
              : `${name(leader)} bid ${usd(bid)} for ${spaces[space].name}`,
          note: may.bid
            ? `${call('Your bid?')} You have ${usd(me.cash)}.`
            : `${call('You have')} ${usd(me.cash)}, which is not enough to bid.`,
        });
        table.choices([
          ...steps
            .map((step) => min + step)
            .filter((amount) => amount <= max)
            .map((amount, i) => ({
              label: `Bid ${usd(amount)}`,
              go: i === 0,
              run: () => decide({ type: 'bid', amount }),
            })),
          { label: 'Pass', go: !may.bid, run: () => decide({ type: 'pass' }) },
        ]);
        return;
      }
      case 'reply': {
        const offer = s.offer!;
        table.lay(offerPaper(engine, s, offer));
        table.say(
          {
            who: offer.from,
            say: `${name(offer.from)} offered ${you ? 'you' : name(seat)} a trade`,
            note: call('Do you accept?'),
          },
          dice,
        );
        table.choices([
          { label: 'Accept', go: true, off: !may.plain.includes('accept'), run: () => decide({ type: 'accept' }) },
          { label: 'Decline', run: () => decide({ type: 'decline' }) },
        ]);
        return;
      }
      case 'debt': {
        const { to, amount } = s.debts[0];
        const broke = may.plain.includes('bankrupt');
        table.say(
          {
            who: seat,
            say: `${name(seat)} ${you ? 'owe' : 'owes'} ${to === null ? 'the bank' : isYou(s, to) ? 'you' : name(to)} ${usd(amount)}`,
            note: broke
              ? `${verb(name(seat), 'have', 'has')} ${usd(me.cash)}, and selling everything would not cover the rest.`
              : `${verb(name(seat), 'have', 'has')} ${usd(me.cash)}. Sell buildings or mortgage properties to raise the rest.`,
          },
          dice,
        );
        table.choices(
          broke
            ? [
                { label: 'Go bankrupt', small: 'and leave the match', go: true, run: () => decide({ type: 'bankrupt' }) },
                manage,
              ]
            : [{ label: 'Raise the money', go: true, run: openProperties }],
        );
        if (!broke) openProperties();
        return;
      }
      case 'manage':
        table.say(line ? addressed(line) : { who: seat, say: call(`You are on ${spaces[me.at].name}`) }, dice);
        table.choices([{ label: 'End turn', go: true, run: endTurn }, manage, swap]);
    }
  }
  /** On a shared screen, news about someone else must not head the next player's choices. */
  const addressed = (news: Line): Line =>
    now.mode === 'solo' || news.who === now.seat
      ? news
      : { who: now.seat, say: `${name(now.seat)}, your turn`, note: `${news.say}. ${news.note ?? ''}`.trim() };
  const again = (note = '') => `${note} That was a double, so roll again.`.trim();
  function endTurn() {
    since = [];
    draft = undefined;
    decide({ type: 'end' });
  }

  function openProperties() {
    table.sheet(properties(engine, now, adjust, table.closeSheet));
  }
  /** Building and mortgaging from the open sheet: no waiting between taps. */
  function adjust(action: Change) {
    if (!waiting || engine.problem(now, action)) return;
    const before = now;
    const { state, events } = engine.act(before, action);
    commit(state);
    if (gone) return;
    // The first two events are the change and its payment. Any more mean a debt was just paid.
    for (const i of [0, 1]) {
      const e = events[i];
      line = tell(engine, before, now, events, i, board) ?? line;
      if (e.type === 'cash') void table.pay(e.from, e.to, e.amount, false);
      board = engine.apply(board, e);
      since.push(e);
      const text = engine.say(e, now);
      if (text) log.unshift(text);
    }
    table.sync(board, now);
    table.lay(paper(action.space));
    if (events.length > 2) {
      table.closeSheet();
      void play(before, events, 2).then(loop);
      return;
    }
    prompt();
    if (now.stage !== 'debt') openProperties();
  }

  function openTrade(start?: Draft) {
    const { tradeWith } = engine.options(now);
    const holds = (seat: Seat) => now.lots.some((l) => l.owner === seat);
    draft = start ?? draft ?? blank(tradeWith.find(holds) ?? tradeWith[0]);
    const current = draft;
    // Reopened after an answer: keep only what each side still has.
    for (const [side, seat] of [
      [current.give, now.seat],
      [current.get, current.to],
    ] as const) {
      side.lots = side.lots.filter((i) => now.lots[i].owner === seat);
      side.cash = Math.min(side.cash, now.players[seat].cash);
      side.passes = Math.min(side.passes, now.players[seat].passes.length);
    }
    const show = () =>
      table.sheet(
        trade(engine, now, current, show, (offer) => decide({ type: 'offer', offer }), table.closeSheet),
      );
    show();
  }

  function concede() {
    const solo = now.mode === 'solo';
    table.sheet({
      title: solo ? 'Concede this match?' : `${name(now.seat)}, leave the match?`,
      note: solo
        ? 'You go bankrupt and the richest rival wins. Your record counts the match.'
        : 'Your properties go up for sale again and the others play on.',
      body: [],
      acts: [
        { label: 'Keep playing', go: true, run: table.closeSheet },
        { label: 'Concede', run: () => decide({ type: 'concede' }) },
      ],
      close: table.closeSheet,
    });
  }

  function finish(announce: boolean) {
    waiting = false;
    clock.settle();
    table.closeSheet();
    table.trace();
    table.extra();
    table.lay(standings(engine, now));
    table.say({
      who: now.winners[0] ?? 0,
      say: engine.say({ type: 'over', winners: now.winners, why: 'last' }, now)!,
      note: ending(engine, now),
    });
    table.choices([]);
    table.log(log);
    // The app shows the result and may replace this table at once.
    if (announce) save(now, true);
  }

  // ---------- opening the table, new or resumed ----------
  table.sync(board, now);
  table.turn(now.actor);
  table.log(log);
  rounds();
  if (now.auction) {
    const { active, leader, bid } = now.auction;
    now.players.forEach((p, i) => {
      if (!p.out && !active.includes(i as Seat)) bids.set(i as Seat, 'passed');
    });
    if (leader !== null) bids.set(leader, bid);
  }
  if (now.stage === 'done') finish(false);
  else {
    if (now.dice && ownable(spaces[board.at[now.actor]])) table.lay(paper(board.at[now.actor]));
    table.say({ who: now.seat, say: isYou(now, now.seat) ? 'Your turn' : `${name(now.seat)}’s turn` }, dice);
    void loop();
  }
  return {
    pause: clock.pause,
    destroy() {
      gone = true;
      clock.destroy();
      table.destroy();
    },
  };
}
