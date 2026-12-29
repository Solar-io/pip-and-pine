// The computer must not fall to one trick, even on the first rung, and must still be
// beatable by someone who mixes their blows.
import { describe, expect, test } from 'bun:test';
import { ROSTER } from '../src/fighter/contract';
import { createBrain, fixed, habit, SKILLS, think } from '../src/fighter/ai';
import { createMatch, step } from '../src/fighter/sim';
import { foe, LAZY, lazy, mixer, play } from './fighter-bots';

const passive = ['nothing', 'stand block', 'crouch block'];
describe('repeating one thing does not win, on any rung', () => {
  for (const kind of LAZY)
    test(
      kind,
      () => {
        for (let level = 0; level < SKILLS.length; level++) {
          let won = 0,
            matches = 0;
          for (const walks of [false, true])
            for (const me of ROSTER)
              for (const seed of [1, 2]) {
                const m = play([me, level === SKILLS.length - 1 ? 'warden' : foe(me, seed)], level, seed, lazy(kind, walks));
                expect(m.phase).toBe('done');
                matches++;
                if (m.winner === 0) won++;
              }
          // One match in twenty at the very most; none for doing nothing at all.
          expect({ kind, rung: level + 1, safe: won / matches <= (passive.includes(kind) ? 0 : 0.05) }).toEqual({ kind, rung: level + 1, safe: true });
        }
      },
      60_000,
    );
});

test('someone who mixes their blows wins the first rung more often than not, and less at the top', () => {
  // Thirty bouts a fighter: with six, one bout either way moved a rate across its line.
  const rate = (level: number) => {
    let won = 0,
      matches = 0;
    for (const me of ROSTER)
      for (let seed = 1; seed <= 30; seed++) {
        matches++;
        if (play([me, level === 6 ? 'warden' : foe(me, seed)], level, seed, mixer(seed)).winner === 0) won++;
      }
    return won / matches;
  };
  const first = rate(0),
    last = rate(6);
  expect(first).toBeGreaterThanOrEqual(0.55);
  expect(first).toBeLessThanOrEqual(0.8);
  // The middle and upper rungs stay winnable for the same player.
  for (const level of [3, 4, 5]) expect(rate(level)).toBeGreaterThan(0.25);
  expect(last).toBeGreaterThan(0);
  expect(last).toBeLessThan(first - 0.2);
});

test('rungs get harder, and a habit is only a habit once it repeats', () => {
  for (let i = 1; i < SKILLS.length; i++) {
    expect(SKILLS[i].react).toBeLessThan(SKILLS[i - 1].react);
    expect(SKILLS[i].guard).toBeGreaterThan(SKILLS[i - 1].guard);
    expect(SKILLS[i].rest).toBeLessThan(SKILLS[i - 1].rest);
  }
  // Human reactions, even at the top.
  expect(SKILLS.at(-1)!.react).toBeGreaterThanOrEqual(12);
  expect(habit(['punch', 'punch'])).toBeNull();
  expect(habit(['punch', 'kick', 'sweep', 'punch', 'kick'])).toBeNull();
  expect(habit(['punch', 'punch', 'kick', 'punch'])).toBe('punch');
});

test('the same opener twice is seen through, a mix is not, and it is remembered into the next round', () => {
  expect(fixed(['kick'])).toBeNull();
  expect(fixed(['kick', 'kick'])).toBe('kick');
  expect(fixed(['kick', 'kick', 'punch'])).toBeNull();
  expect(fixed(['punch', 'kick', 'sweep', 'kick'])).toBeNull();
  const m = createMatch(['marlow', 'bo'], { seed: 4 });
  const brain = createBrain(1, 0, 11);
  const bot = lazy('kick', true);
  while (m.round === 1) step(m, [bot(m, 0), think(m, brain)]);
  for (let i = 0; i < 120; i++) step(m, [bot(m, 0), think(m, brain)]);
  expect(fixed(brain.log)).toBe('kick');
});
