// Generate deterministic button recipes from legal decisions, never fake a score or a board.
import assert from 'node:assert/strict';
import { games } from '../src/catalog';
import { random } from '../tests/relays-play';
import type { LoomAction } from '../src/wordplay/loom';

const control = (key: string) => `[data-move="${key}"]`;
function weave(a: LoomAction) {
  if (a.type === 'pass') return ['.wl-pass', '.wl-pass'];
  const clicks: string[] = [];
  const tile = (letter: string) => {
    const wild = letter !== letter.toUpperCase();
    clicks.push(`.wl-letter:not(.wl-used)[data-letter="${wild ? '?' : letter}"]`);
    if (wild) clicks.push(`.wl-pick[data-letter="${letter.toUpperCase()}"]`);
  };
  if (a.type === 'swap') {
    clicks.push('.wl-swap');
    for (const c of a.letters) tile(c);
  } else {
    const t = a.tiles;
    if (t.length > 1 && t[0].at % 15 === t[1].at % 15) clicks.push('.wl-dir');
    clicks.push(`.wl-cell[data-spot="${t[0].at}"]`);
    for (const part of t) tile(part.letter);
  }
  clicks.push('.wl-weave:enabled');
  return clicks;
}
const sources = { pebble: 13, loom: 3 };
const traces = [];
for (const [id, seed] of Object.entries(sources)) {
  const game = games.find((g) => g.id === id)!;
  const prior = Math.random;
  Math.random = random(seed);
  try {
    const initial = game.initial('together');
    let state = initial;
    const actions = [];
    while (game.result(state, 'together') === null) {
      assert(actions.length < 1000);
      const action = game.cpu!(state);
      const clicks: string[] = [];
      if (id === 'pebble') clicks.push(control(action));
      if (id === 'loom') clicks.push(...weave(action));
      const next = game.move(state, action);
      assert.notEqual(next, state);
      assert(game.valid(next, 'together'));
      if (id === 'pebble' && action !== 'roll') {
        const bonus = state.die === 6 && !game.result(next, 'together');
        assert.equal(next.seat === state.seat, bonus);
      }
      actions.push({ clicks, state: next });
      state = next;
    }
    const moves = actions.map(({ clicks, state }, i) => ({
      clicks,
      checkpoint: [0, Math.floor(actions.length / 2), actions.length - 2, actions.length - 1].includes(i)
        ? state
        : undefined,
    }));
    const result = game.result(state, 'together');
    console.log(id, seed, moves.length, result);
    traces.push({ id, seed, initial, moves, result, privateHands: game.privateHands });
  } finally {
    Math.random = prior;
  }
}
await Bun.write('.scratch/traces.json', JSON.stringify(traces));
