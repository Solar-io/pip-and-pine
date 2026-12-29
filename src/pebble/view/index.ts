// Pebble Dash, played on one table for the whole match. The rules settle and save each decision
// first; the table then replays what happened at a pace people can follow. Leaving, reloading or
// skipping therefore never changes a roll.
import type { Session } from '../../contract';
import { clockwork } from '../../harbor/view/clock';
import type { Action, Critter, Engine, Event, Level, Seat, State } from '../types';
import { CRITTERS } from './critters';
import { type Choice, setup } from './setup';
import { layTable, type Line } from './table';
import { askMove, askRoll, isYou, nameOf, offer, type Option, options, reason, tell } from './words';

type Save = (state: State, finished: boolean) => void;

// The last table chosen this visit, so a rematch starts from the same one.
const fresh = (solo: boolean): Choice => ({ critters: solo ? [CRITTERS[0]] : [], level: 'relaxed', rivals: solo ? 3 : 0 });
const recent = { solo: fresh(true), together: fresh(false) };

export function mountPebble(root: HTMLElement, state: State, save: Save, engine: Engine): Session {
  let match: Session | undefined;
  let gone = false;
  if (state.stage === 'setup')
    setup(root, state, recent[state.mode], (critters: Critter[], level: Level) => {
      const next = engine.act(state, { type: 'begin', critters, level }).state;
      if (gone || next === state) return;
      save(next, false);
      if (gone) return;
      window.scrollTo(0, 0);
      match = playMatch(root, next, save, engine, true);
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

/** The board as it stands, with nothing moving. */
export function settled(root: HTMLElement, s: State, dispatch: (a: Action) => void): Session | void {
  if (s.stage === 'setup') return setup(root, s, fresh(s.mode === 'solo'), (critters, level) => dispatch({ type: 'begin', critters, level }));
  const clock = clockwork(root);
  const table = layTable(root, clock, s, (seat) => nameOf(s, seat), { pop() {}, choose() {} });
  const who = s.winner ?? s.seat;
  table.turn(who);
  table.light(s.turns);
  table.sync({ pieces: s.pieces }, s);
  table.log(s.log);
  const over = s.winner !== null;
  table.say({ who, say: isYou(s, who) ? (over ? 'You won the race' : 'Your turn') : `${nameOf(s, who)}${over ? ' won the race' : '’s turn'}`, die: s.die });
  if (over) table.party(who);
  return {
    pause: clock.pause,
    destroy() {
      clock.destroy();
      table.destroy();
    },
  };
}

/** `started`: they just pressed Start, so the dome takes the focus that button had. */
function playMatch(root: HTMLElement, first: State, save: Save, engine: Engine, started = false): Session {
  let now = first;
  let board = engine.shown(first); // as drawn, which trails `now` while events play
  let gone = false;
  let waiting = false; // a person is choosing
  let again = false; // the last thing rolled was a six
  let log = [...first.log];

  const clock = clockwork(root);
  const name = (seat: Seat) => engine.name(now, seat);
  const table = layTable(root, clock, first, name, {
    pop: () => decide({ type: 'roll' }),
    choose: (piece) => decide({ type: 'move', piece }),
  }, started);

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
    const plan = action.type === 'move' ? options(engine, before).find((o) => o.piece === action.piece) : undefined;
    const turn = engine.act(before, action);
    if (turn.state === before) throw Error(`Pebble: ${engine.problem(before, action)}`);
    waiting = false;
    now = turn.state;
    save(now, false); // before a single frame plays
    if (!gone) await play(before, turn.events, plan);
  }
  function decide(action: Action) {
    if (!waiting || engine.problem(now, action)) return;
    void take(action).then(loop);
  }

  // ---------- playing back what happened ----------
  async function play(before: State, events: readonly Event[], plan?: Option) {
    const after = now;
    const rival = after.mode === 'solo' && before.seat !== 0;
    table.playing(after.mode === 'solo' && (rival || after.seat !== 0) ? 'Skip to my turn' : 'Skip');
    again = events.some((e) => e.type === 'again');
    for (const [i, e] of events.entries()) {
      const next = events[i + 1]?.type;
      const text = tell(engine, e, after);
      if (!clock.fast) {
        if (e.type === 'roll') {
          await table.pop(e.die);
          if (gone) return;
        }
        if (e.type === 'turn') table.turn(e.seat);
        if (text) {
          const line: Line = { who: e.type === 'over' ? e.winner : e.type === 'bump' ? e.by : e.seat, say: text, die: e.type === 'roll' || e.type === 'stuck' ? e.die : null };
          if (e.type === 'stuck') line.note = reason(e, after.players[e.seat].critter);
          table.say(line);
        }
        if (rival && plan && (e.type === 'move' || e.type === 'leave')) await table.aim(before.seat, plan);
        await perform(e, after);
      }
      if (gone) return;
      board = engine.apply(board, e);
      if (text) log = [text, ...log.filter((_, k) => k < 39)];
      if (clock.fast) continue;
      table.sync(board, after);
      table.log(log);
      await clock.sleep(hold(e, after, next));
      if (gone) return;
    }
    if (clock.fast) {
      if (after.die ?? before.die) table.face((after.die ?? before.die)!);
      table.turn(after.seat);
      table.light(after.turns);
      table.sync(board, after);
    }
    log = [...after.log];
    table.log(log);
  }

  async function perform(e: Event, after: State) {
    switch (e.type) {
      case 'turn':
        return table.light(after.turns);
      case 'leave':
        return table.walk(e.seat, e.piece, [0]);
      case 'move':
        return table.walk(e.seat, e.piece, e.path);
      case 'bump':
        return table.bump(e.seat, e.piece);
      case 'nest':
        return table.nest(e.seat, e.piece);
      case 'over': {
        table.party(e.winner, true);
        return clock.sleep(2600);
      }
    }
  }
  /** How long each sentence stays before the next thing happens. A person's own choice needs no wait. */
  function hold(e: Event, after: State, next?: Event['type']) {
    const mine = after.mode === 'together' || after.seat === 0;
    switch (e.type) {
      case 'turn':
        return mine ? 0 : 350;
      case 'roll':
        return next === 'stuck' ? 260 : next || mine ? 420 : 650;
      case 'leave':
        if (e.free) return 1800; // long enough to read why it came out
      // falls through
      case 'move':
        return next === 'bump' || next === 'nest' ? 60 : next ? 520 : 0;
      case 'bump':
      case 'nest':
        return 850;
      case 'stuck':
        return e.why === 'camp' ? 900 : 1500; // the second one explains itself
      case 'again':
        return mine ? 300 : 650;
      case 'over':
        return 0;
    }
  }

  // ---------- asking a person ----------
  function prompt() {
    waiting = true;
    clock.settle();
    const s = now;
    const you = isYou(s, s.seat);
    const call = (text: string) => (you ? text : `${name(s.seat)}, ${text[0].toLowerCase()}${text.slice(1)}`);
    table.clear();
    if (s.stage === 'move') {
      const list = options(engine, s);
      table.say({ who: s.seat, say: call(`${you ? 'You' : 'you'} rolled a ${s.die}`), note: askMove(engine, s, list), die: s.die });
      table.askMove(list, (o) => offer(engine, s, o));
      return;
    }
    table.say({ who: s.seat, say: call(again ? 'Go again' : 'Your turn'), note: again ? 'A six gives you another turn. Press the dome.' : askRoll(s) });
    table.askRoll();
  }

  function finish(announce: boolean) {
    waiting = false;
    clock.settle();
    const winner = now.winner ?? now.seat;
    table.turn(winner);
    table.sync(board, now);
    table.party(winner);
    table.playing();
    table.say({ who: winner, say: tell(engine, { type: 'over', winner }, now)!, note: isYou(now, winner) ? 'All four are home in the nest.' : `All four of ${name(winner)}’s critters are home.` });
    // The app shows the result and may replace this table at once.
    if (announce) save(now, true);
  }

  // ---------- opening the table, new or resumed ----------
  table.turn(now.seat);
  table.light(now.turns);
  table.sync(board, now);
  table.log(log);
  if (now.stage === 'done') finish(false);
  else {
    table.say({ who: now.seat, say: isYou(now, now.seat) ? 'Your turn' : `${name(now.seat)}’s turn`, die: now.die });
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
