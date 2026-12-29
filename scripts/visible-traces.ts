// Mirror chance in the browser and compare every committed position to these legal games.
import assert from 'node:assert/strict';
import { games } from '../src/catalog';
import { choose, drawOne, field, wild } from '../src/deals/color';
import { random } from '../tests/relays-play';

function trace(id: string, seed: number, together = false) {
  const g = games.find(game => game.id === id)!;
  const mode = together ? 'together' : 'solo';
  Math.random = random(seed);
  const initial = g.initial(mode);
  let state = initial;
  const steps = [];
  while (!g.result(state, mode)) {
    assert(steps.length < 800, id);
    const cpu = !together && g.turn(state) === 1;
    const clicks: string[] = [];
    let action: unknown;
    if (cpu) action = g.cpu!(state);
    else if (id === 'color') {
      const pick = choose(field(state));
      action = pick;
      const { card, color } = pick;
      clicks.push(`[data-focus="${card === drawOne ? 'draw' : `play-${card}`}"]`);
      if (wild(card)) clicks.push(`[data-focus="color-${color}"]`);
    } else if (id === 'yacht' || id === 'peaks') {
      if (state.rolls) {
        const score = state.sheets[0].lastIndexOf(null);
        clicks.push(`button.py-row:nth-of-type(${score + 1})`);
        action = { score };
      } else {
        clicks.push('.py-roll');
        action = 'roll';
      }
    } else {
      action = g.cpu!(state);
      clicks.push(`[data-move="${action}"]`);
    }
    const next = g.move(state, action);
    assert.notEqual(next, state);
    assert(g.valid(next, mode));
    steps.push({ cpu, clicks, state: next });
    state = next;
  }
  return { id, seed, mode, initial, steps, result: g.result(state, mode) };
}

const prior = Math.random;
try {
  const runs = [trace('color', 30), trace('yacht', 2), trace('peaks', 2),
    trace('pebble', 13), trace('pebble', 13, true)];
  for (const r of runs) console.log(r.id, r.mode, r.steps.length, r.result);
  await Bun.write('.scratch/visible.json', JSON.stringify(runs));
} finally {
  Math.random = prior;
}
