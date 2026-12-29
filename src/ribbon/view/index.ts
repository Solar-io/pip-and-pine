// Ribbon Woods, played on one table for the whole match. The rules settle and save each card
// first; the table then replays it at a pace people can follow. Leaving, reloading or skipping
// therefore never draws a card twice.
import type { Session } from '../../contract';
import { clockwork } from '../../harbor/view/clock';
import type { Action, Card, Engine, Event, Seat, State } from '../types';
import { cardWords } from './draw';
import { PIECES } from './pieces';
import { type Choice, setup } from './setup';
import { speed } from './speed';
import { layTable } from './table';
import { engine as rules } from '../engine';

export { preferences } from './speed';

type Save = (state: State, finished: boolean) => void;

// The last table chosen this visit, so a rematch starts from the same one.
const recent: { solo: Choice; together: Choice } = {
  solo: { pieces: [PIECES[0]], rivals: 2 },
  together: { pieces: [], rivals: 0 },
};

export function mountRibbon(root: HTMLElement, state: State, save: Save, engine: Engine): Session {
  let match: Session | undefined;
  let gone = false;
  if (state.stage === 'setup')
    setup(root, state, engine.spaces, recent[state.mode], (choice) => {
      const next = engine.act(state, { type: 'begin', pieces: choice.pieces }).state;
      if (gone || next === state) return;
      save(next, false);
      if (gone) return;
      window.scrollTo(0, 0);
      match = play(root, next, save, engine);
    });
  else match = play(root, state, save, engine);
  return {
    pause: () => match?.pause(),
    destroy() {
      gone = true;
      match?.destroy();
      root.replaceChildren();
    },
  };
}

function play(root: HTMLElement, first: State, save: Save, engine: Engine): Session {
  const { spaces } = engine;
  let now = first;
  const at = first.players.map((p) => p.at); // as drawn, which trails `now` while a turn plays
  const stuck = first.players.map((p) => p.stuck);
  const log = [...first.log];
  let gone = false;
  let waiting = false;
  let card: Card | undefined;

  const clock = clockwork(root, speed);
  const table = layTable(root, engine, clock, first, { draw });
  const you = (seat: Seat) => now.mode === 'solo' && seat === 0;

  async function loop() {
    while (!gone) {
      if (now.stage === 'done') return finish(true);
      if (now.mode === 'together' || now.seat === 0) return prompt();
      await take();
    }
  }
  function draw() {
    if (!waiting) return;
    void take().then(loop);
  }
  async function take() {
    waiting = false;
    const { state, events } = engine.act(now, { type: 'draw' });
    now = state;
    save(now, false); // before a single frame plays
    if (gone) return;
    table.playing(true);
    for (const e of events) {
      await perform(e);
      if (gone) return;
    }
    if (clock.fast) settle();
  }
  /** Straight to the board as it stands, after a skip. */
  function settle() {
    now.players.forEach((p, i) => {
      at[i] = p.at;
      stuck[i] = p.stuck;
    });
    table.aim([]);
    table.turn(now.winner ?? now.seat);
    table.sync(now, at, stuck);
    if (now.used.length) table.pile(engine.cards[now.used[0]]);
    table.left(now.deck.length);
  }

  async function perform(e: Event) {
    const text = engine.say(e, now);
    if (text && e.type !== 'turn' && e.type !== 'draw') {
      log.unshift(text);
      table.log(log);
    }
    // Skip ends one turn, never the ones after it. A tap while the next player is being
    // announced therefore already belongs to that player's turn.
    if (e.type === 'turn' && clock.fast) {
      settle();
      clock.settle();
    }
    if (clock.fast) return;
    if (text) table.say(text, '', e.type === 'draw' ? cardWords(e.card) : '');
    switch (e.type) {
      case 'turn':
        table.turn(e.seat);
        // Long enough to see who is next, however near they are.
        await Promise.all([clock.sleep(300), table.find(e.seat)]);
        return;
      case 'shuffle':
        table.left(engine.cards.filter((c) => c.kind !== 'place').length);
        return clock.sleep(420);
      case 'draw':
        card = e.card;
        return table.draw(e.card, e.left);
      case 'move': {
        const end = e.path[e.path.length - 1];
        const colour = card && card.kind !== 'place' ? card.colour : undefined;
        if (e.how === 'hop') table.aim([...e.path.filter((i) => i !== end && spaces[i].colour === colour), end]);
        else table.aim([end]);
        if (e.how === 'hop') {
          await clock.sleep(210);
          await table.hop(e.seat, e.path);
        } else if (e.how === 'fly') {
          await clock.sleep(150);
          await table.fly(e.seat, end);
        } else await table.cross(e.seat, end);
        at[e.seat] = end;
        table.aim([]);
        return clock.sleep(150);
      }
      case 'stuck':
      case 'rest':
        stuck[e.seat] = e.type === 'stuck';
        await table.mire(e.seat, e.type === 'stuck');
        return clock.sleep(420);
      case 'over':
        table.celebrate(e.winner);
        return clock.sleep(1500);
    }
  }

  function prompt() {
    waiting = true;
    clock.settle();
    const mine = you(now.seat);
    table.say(engine.say({ type: 'turn', seat: now.seat }, now)!, 'Tap the cards.');
    if (!mine || now.turns) void table.find(now.seat);
    table.ask();
  }
  function finish(announce: boolean) {
    waiting = false;
    clock.settle();
    table.playing(false);
    const winner = now.winner ?? 0;
    table.celebrate(winner, true);
    table.say(engine.say({ type: 'over', winner }, now)!, you(winner) ? 'The lanterns are lit for you.' : 'The lanterns are lit.');
    // The app shows the result and may replace this table at once.
    if (announce) save(now, true);
  }

  // ---------- opening the table, new or resumed ----------
  table.sync(now, at, stuck);
  table.log(log);
  if (now.stage === 'done') finish(false);
  else {
    table.playing(true);
    table.say(engine.say({ type: 'turn', seat: now.seat }, now)!);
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

/** The board as it stands, with nothing moving, or the setup page. */
export function settled(root: HTMLElement, s: State, dispatch: (a: Action) => void): Session | void {
  if (s.stage === 'setup') {
    const choice = { ...recent[s.mode] };
    return setup(root, s, rules.spaces, choice, ({ pieces }) => dispatch({ type: 'begin', pieces }));
  }
  const clock = clockwork(root, speed);
  const table = layTable(root, rules, clock, s, { draw: () => dispatch({ type: 'draw' }) });
  table.sync(s, s.players.map((p) => p.at), s.players.map((p) => p.stuck));
  table.log(s.log);
  if (s.stage === 'done') table.celebrate(s.winner ?? 0, true);
  else table.ask();
  table.say(rules.say(s.stage === 'done' ? { type: 'over', winner: s.winner ?? 0 } : { type: 'turn', seat: s.seat }, s)!);
  return {
    pause: clock.pause,
    destroy() {
      clock.destroy();
      table.destroy();
    },
  };
}
