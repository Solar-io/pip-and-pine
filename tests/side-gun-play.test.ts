// Every stage can be finished under the real rules, and none of them lazily.
import { describe, expect, test } from 'bun:test';
import { weakpoint } from '../src/side/gun/boss';
import { stages } from '../src/side/gun/levels';
import { parseStage } from '../src/side/gun/parse';
import { createWorld } from '../src/side/gun/world';
import { arena, armoury, drive, jumping, screens } from './side-gun-kit';
import { replay, solve } from './side-gun-solver';

describe('every stage can be finished', () => {
  for (const stage of stages)
    test(
      `${stage.id}, from its start, on an upright phone without losing a life`,
      () => {
        const route = solve(createWorld(stage), 400000);
        expect(route.cleared).toBe(true);
        // The same presses again, from nothing, arrive at the same end.
        const again = replay(createWorld(stage), route.moves);
        expect(again.status).toBe('clear');
        expect(again.post).toBe(parseStage(stage).posts.length);
      },
      120000,
    );
  // After a fall the gun in hand is the pebble, and some crates carry worse for a given fight.
  test('every great machine can be broken with every gun', () => {
    for (const stage of stages)
      for (const weapon of armoury) expect([stage.id, weapon, solve(arena(stage, 3, weapon), 600000).cleared]).toEqual([stage.id, weapon, true]);
  }, 300000);
  test('and on a wide screen', () => {
    for (const stage of stages) expect([stage.id, solve(createWorld(stage, { screen: screens.sideways }), 600000).cleared]).toEqual([stage.id, true]);
  }, 300000);
});

const aims = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI) / 4);

describe('no lazy way through', () => {
  for (const stage of stages) {
    test(`${stage.id}: holding right, standing fast or hopping along never clears it`, () => {
      for (let post = 0; post <= parseStage(stage).posts.length; post++)
        for (const screen of Object.values(screens)) {
          const lazy = [
            () => ({ x: 1, fire: true }),
            () => ({ fire: true }),
            ...[20, 40, 55, 80].map((n) => (f: number) => ({ x: 1, fire: true, ...jumping(n, f) })),
          ];
          for (const [i, pad] of lazy.entries()) {
            const w = drive(createWorld(stage, { post, screen }), pad, 90);
            expect([post, i, w.status === 'clear']).toEqual([post, i, false]);
          }
        }
    }, 120000);
    test(`${stage.boss}: no one spot, aim or rhythm beats it, with any gun`, () => {
      const wins: string[] = [];
      for (const weapon of armoury)
        for (let at = 0; at < 15; at++)
          for (const [a, aim] of aims.entries())
            for (const [i, pad] of [
              () => ({ fire: true, aim }),
              (f: number) => ({ fire: true, aim, ...jumping(30, f) }),
              (f: number) => ({ fire: true, aim, ...jumping(52, f) }),
              () => ({ fire: true, aim, duck: true }),
            ].entries()) {
              const w = drive(arena(stage, at, weapon), pad, 90);
              if (w.status === 'clear' || weakpoint(w.boss!).hp <= 0) wins.push(`${weapon} at ${at} aim ${a} rhythm ${i}`);
            }
      expect(wins).toEqual([]);
    }, 120000);
  }
});
