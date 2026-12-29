import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty, slot } from '../src/library';
import { sampler } from '../src/audio/effects';
import { runner } from '../src/runner';
import { bindTouch } from '../src/touch';
import type { Key } from '../src/contract';

const cart = games.find(g => g.id === 'runner')!;
test('a 57-title backup gains only solo:runner and keeps all 79 previous slots on retry', () => {
  const old = empty();
  for (const game of games) if (!['runner', 'spades', 'hearts', 'dominoes', 'angler', 'tansy', 'mudpie', 'rustwood', 'rumble', 'rush', 'thunderbell', 'overcrest'].includes(game.id)) {
    for (const mode of game.modes) {
      if (mode === 'together' && ['draw', 'holdem', 'stud'].includes(game.id)) continue;
      if (['solo:eights', 'together:color', 'together:fuse'].includes(slot(game.id, mode))) continue; // newer modes
      old.slots[slot(game.id, mode)] = create(game, mode);
    }
  }
  expect(Object.keys(old.slots)).toHaveLength(79);
  const current = decode(JSON.stringify(old), games);
  const run = create(cart, 'solo');
  const s = run.state as ReturnType<typeof runner.initial>;
  for (let i = 0; i < 600 && !s.crash; i++) runner.tick(s, { held: {}, pressed: {} }, 1 / 60);
  expect(s.crash).toBe('arch');
  current.slots['solo:runner'] = run;
  const loaded = decode(JSON.stringify(current), games);
  const fresh = create(cart, 'solo', loaded.slots['solo:runner']);
  expect(fresh.state).toMatchObject({ distance: 0, crash: null, best: [s.score, 0, 0] });
  expect(Object.is((fresh.state as typeof s).best, s.best)).toBe(false);
  loaded.slots['solo:runner'] = fresh;
  const after = decode(JSON.stringify(loaded), games);
  delete after.slots['solo:runner'];
  expect(after).toEqual(old);
  loaded.slots['solo:runner'].past.push(s);
  expect(() => decode(JSON.stringify(loaded), games)).toThrow();
});

test('runner turns while dragging, crosses two lanes from a flick and cancels cleanly', () => {
  const canvas = new EventTarget() as HTMLCanvasElement;
  canvas.setPointerCapture = () => {};
  canvas.hasPointerCapture = () => false;
  canvas.getBoundingClientRect = () => ({ width: 360 }) as DOMRect;
  const abort = new AbortController(), keys: Key[] = [];
  const clear = bindTouch(canvas, canvas, runner, {
    running: () => true, signal: abort.signal, pulse: key => keys.push(key),
    press() {}, release() {}, drag() {}, climb() {}, turn() {},
  });
  const send = (type: string, clientX: number, clientY: number) => canvas.dispatchEvent(Object.assign(
    new Event(`pointer${type}`), { pointerId: 1, pointerType: 'touch', clientX, clientY },
  ));
  send('down', 110, 100);
  send('move', 119, 98);
  expect(keys).toEqual([]);
  send('move', 140, 100);
  send('move', 245, 100);
  send('move', 245, 50);
  send('up', 245, 25);
  expect(keys).toEqual(['right', 'right', 'up']);
  send('down', 245, 25);
  send('up', 56, 25);
  send('down', 120, 110);
  clear();
  send('up', 120, 200);
  expect(keys.slice(3)).toEqual(['left', 'left']);
  abort.abort();
});

test('runner sounds a pickup once and never chimes for distance alone', () => {
  const sample = sampler('runner'), s = runner.initial(), sounds: string[] = [];
  const strike = (voice: string) => { sounds.push(voice); };
  sample(s, 0, strike);
  s.score++;
  sample(s, .1, strike);
  expect(sounds).toEqual([]);
  s.embers++;
  sample(s, .2, strike);
  sample(s, .3, strike);
  s.jump = .5;
  sample(s, .4, strike);
  s.jump = 0;
  s.slide = .2;
  sample(s, .9, strike);
  s.crash = 'rock';
  sample(s, 1, strike);
  expect(sounds).toEqual(['glass', 'spark', 'paper', 'crash', 'wood']);
});
