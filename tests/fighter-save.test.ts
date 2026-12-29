import { describe, expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { ROSTER } from '../src/fighter/contract';
import { begin, carryOn, challenge, decide, FIGHTS, ground, initial, rival, settle, valid, type ThunderbellState } from '../src/fighter/state';
import { checkpoint, create, decode, empty, slot } from '../src/library';
import { bestLabel } from '../src/records';
import { arrangement } from '../src/audio/score';

const game = games.find((g) => g.id === 'thunderbell')!;
const still = () => 0;
const started = () => {
  const s = initial('solo');
  begin(s, 'marlow', still);
  return s;
};

describe('the ladder', () => {
  test('six of the others, each once, then the Bellwarden at the high bell', () => {
    for (const me of ROSTER) {
      const s = initial('solo');
      begin(s, me, Math.random);
      const met = [];
      for (let i = 0; i < FIGHTS; i++) {
        met.push(rival(s.run!));
        if (i === FIGHTS - 1) expect(ground(s.run!.rung)).toBe('belltower');
        else expect(ground(s.run!.rung)).not.toBe('belltower');
        settle(s, true);
      }
      expect(met.slice(0, 6).sort()).toEqual(ROSTER.filter((id) => id !== me).sort());
      expect(met[6]).toBe('warden');
      expect(s).toEqual({ ...initial('solo'), best: 7, clean: true });
    }
  });
  test('a loss waits for Continue, which spoils the clean climb but not the climb', () => {
    const s = started();
    settle(s, true);
    settle(s, false);
    expect([s.run!.rung, s.run!.lost, s.best]).toEqual([1, true, 1]);
    carryOn(s);
    expect([s.run!.lost, s.run!.continued]).toEqual([false, true]);
    for (let i = 1; i < FIGHTS; i++) settle(s, true);
    expect([s.best, s.clean, s.run]).toEqual([7, false, null]);
  });
  test('the pair keep their tally through a rematch, and lose it on a change of fighters', () => {
    const s = initial('together');
    challenge(s, ['bo', 'bo']);
    decide(s, 1);
    challenge(s, ['bo', 'bo']);
    expect(s.versus!.matches).toEqual([0, 1]);
    challenge(s, ['bo', 'yew']);
    expect(s.versus!.matches).toEqual([0, 0]);
  });
});

describe('saves', () => {
  test('a climb and a match survive a backup, and resume where they were', () => {
    const book = empty();
    const solo = started();
    settle(solo, true);
    solo.run!.rounds = [1, 1];
    const pair = initial('together');
    challenge(pair, ['rook', 'nils']);
    book.slots[slot('thunderbell', 'solo')] = checkpoint(game, create(game, 'solo'), solo);
    book.slots[slot('thunderbell', 'together')] = checkpoint(game, create(game, 'together'), pair);
    const back = decode(JSON.stringify(book), games);
    expect(back).toEqual(book);
    expect(back.slots['solo:thunderbell'].state).toEqual(solo);
    expect(back.slots['solo:thunderbell'].record).toEqual({ best: 1, gold: false });
    expect(bestLabel('thunderbell', { best: 1, gold: false })).toBe('Best 1 fight');
    expect(bestLabel('thunderbell', { best: 7, gold: true })).toBe('Best 7 fights');
  });
  test('a New game keeps the best on the shelf, and a clean climb earns the medal', () => {
    const s = started();
    for (let i = 0; i < FIGHTS; i++) settle(s, true);
    const round = checkpoint(game, create(game, 'solo'), s);
    expect(round.record).toEqual({ best: 7, gold: true });
    expect(create(game, 'solo', round).record).toEqual({ best: 7, gold: true });
  });
  test('tampered saves are refused', () => {
    const good = started();
    expect(valid(good, 'solo')).toBe(true);
    expect(valid(good, 'together')).toBe(false);
    const bad: ((s: any) => void)[] = [
      (s) => (s.kind = 'thunderbell-2'),
      (s) => (s.extra = 1),
      (s) => (s.best = 8),
      (s) => (s.clean = true),
      (s) => (s.run.rung = 3),
      (s) => (s.run.rung = -1),
      (s) => (s.run.fighter = 'warden'),
      (s) => (s.run.order[0] = 'marlow'),
      (s) => (s.run.order[1] = s.run.order[0]),
      (s) => s.run.order.pop(),
      (s) => (s.run.rounds = [2, 0]),
      (s) => (s.run.rounds = [0]),
      (s) => (s.run.lost = 'yes'),
      (s) => (s.run.hp = 100),
      (s) => (s.versus = { picks: ['bo', 'bo'], rounds: [0, 0], matches: [0, 0] }),
    ];
    for (const spoil of bad) {
      const s = structuredClone(good);
      spoil(s);
      expect(valid(s, 'solo')).toBe(false);
    }
    for (const junk of [null, 7, [], 'x', {}]) expect(valid(junk, 'solo')).toBe(false);
    const pair = initial('together') as ThunderbellState;
    pair.versus = { picks: ['bo', 'warden'], rounds: [0, 0], matches: [0, 0] };
    expect(valid(pair, 'together')).toBe(false);
  });
});

test('it sits in the Arcade with its own tune, for one or two', () => {
  expect([game.name, game.modes]).toEqual(['Thunderbell', ['solo', 'together']]);
  expect(arrangement('thunderbell')).toBe('bellbout');
  expect(game.rules.join()).toContain('U or I special');
});
