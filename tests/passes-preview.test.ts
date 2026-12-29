import { test, expect } from 'bun:test';
import { simulate } from '../scripts/passes-balance';
import { tick, validBattle } from '../src/passes/combat';

// These exact spawn profiles were present in the first shared Pinefold build.
for (const [difficulty, wave, kind, maxHp, speed] of [
  ['Normal', 12, 'Crown', 2257, 59],
  ['Hard', 1, 'Scout', 73, 86],
] as const) {
  test(`Pinefold preview: resume original ${difficulty} ${kind} without accepting arbitrary stats`, () => {
    const b = simulate(0, difficulty, 'needle', wave, wave === 1 ? 0.2 : 7.2);
    const e = b.enemies.find((f) => f.kind === kind)!;
    Object.assign(e, { maxHp, speed, hp: maxHp - 1 });
    expect(validBattle(b)).toBe(true);
    e.speed++;
    expect(validBattle(b)).toBe(false);
    e.speed--;
    e.maxHp++;
    expect(validBattle(b)).toBe(false);
    e.maxHp--;
    for (let i = 0; i < 90; i++) tick(b, 1 / 60);
    expect(validBattle(JSON.parse(JSON.stringify(b)))).toBe(true);
  });
}
