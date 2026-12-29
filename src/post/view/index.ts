// Switchback Post, played on one table for the whole match. The rules settle and save each decision
// first; the table then replays what happened at a pace people can follow. Leaving, reloading or
// skipping therefore never changes a result.
import type { Session } from '../../contract';
import { clockwork } from '../../harbor/view/clock';
import type { Action, Engine, Event, Seat, State } from '../types';
import { choose } from './choose';
import { type Choice, PIECES, setup } from './setup';
import { speed } from './speed';
import { layTable, type Line } from './table';
import { headline, isYou, plural, recap } from './words';

export { preferences } from './speed';

type Save = (state: State, finished: boolean) => void;

// The last table chosen this visit, so a rematch starts from the same one.
const recent: { solo: Choice; together: Choice } = {
  solo: { pieces: [PIECES[0]], level: 'relaxed', rivals: 2 },
  together: { pieces: [], level: 'relaxed', rivals: 0 },
};

export function mountPost(root: HTMLElement, state: State, save: Save, engine: Engine): Session {
  let match: Session | undefined;
  let leave: (() => void) | undefined;
  let gone = false;
  if (state.stage === 'setup')
    leave = setup(root, state, recent[state.mode], (choice) => {
      const { state: next, events } = engine.act(state, { type: 'begin', pieces: choice.pieces, level: choice.level });
      if (gone || next === state) return;
      const keyed = !!document.activeElement?.matches('.sp-btn:focus-visible'); // they pressed Start from the keyboard
      save(next, false);
      if (gone) return;
      leave?.();
      window.scrollTo(0, 0);
      match = playMatch(root, next, save, engine, events, keyed);
    });
  else match = playMatch(root, state, save, engine);
  return {
    pause: () => match?.pause(),
    destroy() {
      gone = true;
      leave?.();
      match?.destroy();
      root.replaceChildren();
    },
  };
}

/** The board as it stands, with nothing moving and nothing to press. */
export function showPost(root: HTMLElement, state: State, engine: Engine): Session {
  const clock = clockwork(root, speed);
  const table = layTable(root, engine, clock, state, () => {});
  table.sync(engine.shown(state), state);
  table.card(state.card);
  table.turn(state.seat);
  table.log(state.log);
  table.quiet();
  return {
    pause: clock.pause,
    destroy() {
      clock.destroy();
      table.destroy();
    },
  };
}

// How long each piece of news stays up once it has happened, at Normal speed. The sentence is
// already there while the couriers move, so the only long waits are for things to read.
const HOLD: Record<Event['type'], number> = {
  card: 700, shuffle: 600, walk: 380, out: 380, ride: 450, jump: 550, bump: 550, arrive: 600, stuck: 850, again: 500, turn: 150, over: 700,
};

function playMatch(root: HTMLElement, first: State, save: Save, engine: Engine, opening?: Event[], keyed = false): Session {
  let now = first;
  let board = engine.shown(first); // as drawn, which trails `now` while events play
  let gone = false;
  let waiting = false; // a person is choosing, or is being shown their only choice
  let line: Line | null = null; // the last thing said
  let since: Event[] = []; // everything since this player last chose
  const log = opening ? [] : [...first.log];

  const clock = clockwork(root, speed);
  const table = layTable(root, engine, clock, first, () => decide({ type: 'draw' }), keyed);
  const name = (seat: Seat) => engine.name(now, seat);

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
    if (turn.state === before) throw Error(`Switchback Post: ${action.type} was refused`);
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
    if (!waiting || gone) return;
    void take(action).then(loop);
  }

  // ---------- playing back what happened ----------
  async function play(before: State, events: readonly Event[]) {
    const after = now;
    const rivals = after.mode === 'solo' && (before.seat !== 0 || after.seat !== 0);
    table.playing(rivals ? 'Skip to my turn' : 'Skip');
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      const next = events[i + 1];
      const text = engine.say(e, after);
      if (text) line = { who: 'by' in e ? e.by : e.type === 'over' ? e.winner : 'seat' in e ? e.seat : before.seat, say: headline(text) };
      if ((e.type === 'card' || e.type === 'stuck') && line) line.note = engine.cards[e.card].text;
      // Two couriers trading places move, and are told, together.
      const pair = e.type === 'jump' && e.how === 'swap' && next?.type === 'jump' && next.how === 'swap' ? next : undefined;
      if (pair && e.type === 'jump') line = { who: e.seat, say: headline(engine.say(e, after)!), note: engine.say(pair, after)! };
      if (!clock.fast) {
        if (e.type === 'turn' && after.mode === 'solo' && before.seat !== 0) await clock.sleep(200);
        if (text && line) table.say(line);
        await perform(e, pair, before);
      }
      if (gone) return;
      for (const done of pair ? [e, pair] : [e]) {
        board = engine.apply(board, done);
        since.push(done);
        const told = engine.say(done, after);
        if (told) log.unshift(told);
      }
      if (pair) i++;
      if (clock.fast) continue;
      table.sync(board, after);
      if (text) table.log(log);
      // Your own card needs no wait: the choice is yours next.
      const mine = e.type === 'card' && after.stage === 'choose' && (after.mode === 'together' || after.seat === 0);
      // A card nobody can use is one piece of news with what follows it.
      if (!mine) await clock.sleep(e.type === 'card' && next?.type === 'stuck' ? 250 : HOLD[e.type]);
    }
    if (clock.fast) {
      table.card(after.card);
      table.sync(board, after);
      table.turn(after.seat);
      table.log(log);
      if (line) table.say(line);
    }
  }

  /** The part that moves, before the board changes. */
  function perform(e: Event, pair: Event | undefined, before: State): Promise<void> | void {
    switch (e.type) {
      case 'turn':
        table.card(null);
        return table.turn(e.seat);
      case 'again':
        return table.card(null);
      case 'card':
        table.turn(before.seat);
        return table.flip(e.card);
      case 'walk':
        return table.walk(e.seat, e.pawn, e.path);
      case 'out':
        return table.out(e.seat, e.pawn);
      case 'ride':
        return table.ride(e.seat, e.pawn, e.from, e.to);
      case 'jump':
        return table.jump(pair?.type === 'jump' ? [e, pair] : [e]);
      case 'bump':
        return table.bump(e.seat, e.pawn);
      case 'arrive':
        return table.arrive(e.seat, e.pawn);
      case 'over':
        return table.sunrise();
    }
  }

  // ---------- asking a person ----------
  function prompt() {
    waiting = true;
    clock.settle();
    const { seat } = now;
    const you = isYou(now, seat);
    table.turn(seat);
    table.card(now.card);
    if (now.stage === 'choose') {
      choose(engine, now, table, (q) => table.say({ who: seat, ...q }), (move) => decide({ type: 'move', key: move.key }));
      return;
    }
    const again = since[since.length - 1]?.type === 'again';
    const news = recap(engine, now, since, seat);
    table.say({
      who: seat,
      say: again ? (you ? 'You draw again' : `${name(seat)} draws again`) : you ? 'Your turn' : `${name(seat)}, your turn`,
      note: again
        ? 'A 2 always brings another card.'
        : news ||
          (now.turns < now.players.length
            ? `First to bring all three ${plural(now.players[seat].piece)} to the summit wins.`
            : you && now.mode === 'solo' && line && since.length ? `${line.say}.` : undefined),
    });
    since = [];
    table.askDraw('Draw a card', news ? 2000 : undefined); // longer when there is news to read
  }

  function finish(announce: boolean) {
    waiting = false;
    clock.settle();
    const winner = now.winner ?? 0;
    table.quiet();
    table.card(null);
    table.say({ who: winner, say: headline(engine.say({ type: 'over', winner }, now)!), note: ending() });
    table.log(log);
    // The app shows the result and may replace this table at once.
    if (announce) save(now, true);
  }
  function ending() {
    const home = now.players.map((p) => p.pawns.filter((at) => at === 64).length);
    const others = home.flatMap((n, i) => (i === now.winner ? [] : [[name(i as Seat), n]]));
    return `${others.map(([who, n], i) => `${who} ${i ? '' : 'delivered '}${n}`).join(', ')}. It took ${Math.ceil(now.turns / now.players.length)} rounds.`;
  }

  // ---------- opening the table, new or resumed ----------
  table.log(log);
  if (now.stage === 'done') {
    table.sync(board, now);
    finish(false);
  } else if (opening) {
    board = { pawns: now.players.map(() => [0, 0, 0]) };
    table.sync(board, now);
    void play(now, opening).then(loop);
  } else {
    table.sync(board, now);
    table.turn(now.seat);
    table.card(now.card);
    void loop();
  }
  return {
    pause() {
      clock.pause();
    },
    destroy() {
      gone = true;
      clock.destroy();
      table.destroy();
    },
  };
}
