import { expect, test } from 'bun:test';
import { brook } from '../src/action/brook';
import saves from './brook-saves-0.50.json';

// Saved and replayed by the 0.50.2 code. An old route must load and play out exactly as it did.
test('Brook: saves from 0.50 load and play on unchanged', () => {
  for (const { name, save, taps, frames, after } of saves) {
    const s = JSON.parse(JSON.stringify(save));
    expect([name, brook.valid(s)]).toEqual([name, true]);
    const keys = new Map(taps as [number, string][]);
    for (let frame = 0; frame < frames; frame++) {
      const key = keys.get(frame);
      brook.tick(s, { pressed: key ? { [key]: true } : {}, held: {} }, 1 / 60);
    }
    expect([name, JSON.parse(JSON.stringify(s))]).toEqual([name, after]);
  }
});
