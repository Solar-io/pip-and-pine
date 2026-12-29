// Saves captured from the two-player code before tables grew to four chairs.
// Every one must still load, replay and finish exactly as it did then.
import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { decode, empty, slot } from '../src/library';
import type { Id, Mode } from '../src/contract';
import { field } from '../src/deals/color';
import { random } from './relays-play';
import old from './rush-old-saves.json';

type Step = { action?: any; state?: any; field?: object; result?: string | null };
function replay(id: Id, mode: Mode, steps: Step[], seed: number) {
  const game = games.find(g => g.id === id)!;
  const prior = Math.random;
  try {
    let state = steps[0].state;
    for (const [i, step] of steps.entries()) {
      if (i) {
        Math.random = random(seed * 1000 + i - 1); // Eights reshuffles inside move
        const next = game.move(state, step.action);
        expect(next).not.toBe(state);
        state = next;
      }
      if (!step.state) continue;
      expect(JSON.stringify(state)).toBe(JSON.stringify(step.state));
      expect(game.valid(step.state, mode)).toBeTrue();
      expect(game.result(step.state, mode)).toBe(step.result!);
      if (step.field) expect(field(step.state)).toMatchObject(step.field);
      const book = empty();
      book.slots[slot(id, mode)] = { state: step.state, past: [], at: 1 };
      expect(decode(JSON.stringify(book), games)).toEqual(book);
    }
  } finally {
    Math.random = prior;
  }
}
test('old Color Rush saves', () => { for (const g of old.color) replay('color', 'solo', g.steps, g.seed); });
test('old Crazy Eights saves', () => { for (const g of old.eights) replay('eights', 'together', g.steps, g.seed); });
test('old Memory saves', () => { for (const g of old.pairs) replay('pairs', g.mode as Mode, g.steps, g.seed); });
