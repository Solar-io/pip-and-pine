import { describe, expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { personalBest, validRecord } from '../src/records';
import { stages } from '../src/side/gun/levels';
import { begin, carryOn, complete, initial, lose, unlocked, valid, LIVES, type RustwoodState } from '../src/side/gun/state';

const game = games.find((g) => g.id === 'rustwood')!;
const through = () => {
  const s = initial();
  for (const stage of stages) {
    begin(s, stage.id);
    complete(s);
  }
  return s;
};

describe('saving', () => {
  test('a fresh, a running and a finished save are all good', () => {
    const s = initial();
    expect(game.valid(s, 'solo')).toBe(true);
    begin(s, 'sawmill');
    s.run!.post = 2;
    s.run!.weapon = 'fan';
    expect(game.valid(JSON.parse(JSON.stringify(s)), 'solo')).toBe(true);
    expect(valid(through())).toBe(true);
  });
  test('stages open in order, lives run out, Continue restores them without the gun', () => {
    const s = initial();
    expect(unlocked(s, 'gorge')).toBe(false);
    begin(s, 'sawmill');
    s.run!.weapon = 'beam';
    for (let i = 0; i < LIVES; i++) lose(s);
    expect(s.run).toMatchObject({ lives: 0, weapon: 'pebble' });
    expect(valid(s)).toBe(true);
    s.run!.post = 1;
    carryOn(s);
    expect(s.run).toMatchObject({ lives: LIVES, post: 1, continued: true });
    complete(s);
    expect(s).toMatchObject({ cleared: ['sawmill'], clean: [], run: null });
    expect(unlocked(s, 'gorge')).toBe(true);
  });
  test('refuses anything tampered with', () => {
    const run = () => {
      const s = initial();
      begin(s, 'sawmill');
      return s;
    };
    const bad: ((s: any) => void)[] = [
      (s) => (s.extra = 1),
      (s) => (s.kind = 'rustwood-2'),
      (s) => (s.cleared = ['gorge']),
      (s) => (s.cleared = 'sawmill'),
      (s) => (s.clean = ['sawmill']),
      (s) => (s.run.stage = 'storm'),
      (s) => (s.run.stage = 'nowhere'),
      (s) => (s.run.post = 9),
      (s) => (s.run.post = 0.5),
      (s) => (s.run.lives = 4),
      (s) => (s.run.lives = -1),
      (s) => (s.run.weapon = 'cannon'),
      (s) => (s.run.continued = 'no'),
      (s) => (s.run.hp = 3),
      (s) => (s.run = []),
    ];
    for (const [i, spoil] of bad.entries()) {
      const s = run();
      spoil(s);
      expect([i, valid(s)]).toEqual([i, false]);
    }
    for (const junk of [null, 1, 'x', [], {}]) expect(valid(junk)).toBe(false);
  });
  test('the shelf keeps stages cleared, and gold for never turning back', () => {
    expect(personalBest(game, initial())).toBeUndefined();
    const done = personalBest(game, through())!;
    expect(done).toEqual({ best: 6, gold: true });
    expect(validRecord(game, done)).toBe(true);
    const once: RustwoodState = { ...through(), clean: [] };
    expect(personalBest(game, once)).toEqual({ best: 6, gold: false });
  });
});
