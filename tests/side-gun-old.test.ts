// Saves written by the build before two players and the ride (side-gun-old-saves.json and
// side-gun-solo-trace.json were recorded from it), and the proof that one ranger still plays as before.
import { describe, expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { decode, portable, slot } from '../src/library';
import { stageById, stages } from '../src/side/gun/levels';
import { complete, begin, unlocked, type RustwoodState } from '../src/side/gun/state';
import { createWorld, step } from '../src/side/gun/world';
import saves from './side-gun-old-saves.json';
import before from './side-gun-solo-trace.json';
import { trace } from './side-gun-trace';

const game = games.find((g) => g.id === 'rustwood')!;
const rows = Object.entries(saves as Record<string, unknown>);
const read = (backup: unknown) => decode(JSON.stringify(backup), games).slots[slot('rustwood', 'solo')].state as RustwoodState;

describe('saves from before', () => {
  test('every one imports, passes and exports unchanged', () => {
    expect(rows.length).toBeGreaterThan(8);
    for (const [name, backup] of rows) {
      const state = read(backup);
      expect([name, game.valid(state, 'solo')]).toEqual([name, true]);
      const out = portable(decode(JSON.stringify(backup), games))!.backup;
      expect([name, JSON.parse(out)]).toEqual([name, backup]);
    }
  });
  test('every run in one resumes where it stood, for one ranger', () => {
    for (const [name, backup] of rows) {
      const { run } = read(backup);
      if (!run?.lives) continue;
      const w = createWorld(stageById(run.stage)!, { post: run.post, weapon: run.weapon, friend: run.friend });
      expect([name, w.mate, w.post, w.hero.weapon]).toEqual([name, undefined, run.post, run.weapon]);
      for (let i = 0; i < 60; i++) step(w);
      expect([name, w.status]).toEqual([name, 'play']);
    }
  });
  test('all five cleared opens the ride, and clearing it keeps the rest', () => {
    for (const name of ['all five cleared', 'all five without a Continue', 'replaying the last']) {
      const state = read((saves as Record<string, unknown>)[name]);
      expect(state.cleared).toEqual(stages.slice(0, 5).map((s) => s.id));
      expect(unlocked(state, 'rattler')).toBe(true);
      begin(state, 'rattler');
      complete(state);
      expect(state.cleared).toHaveLength(6);
      expect(game.valid(state, 'solo')).toBe(true);
    }
  });
});

test('one ranger plays the first five stages exactly as before', () => {
  expect(trace(before.route)).toEqual(before.traces);
}, 60000);
