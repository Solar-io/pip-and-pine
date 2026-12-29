import { expect, test } from 'bun:test';
import { apply, newBattle, tick, validBattle, forecast } from '../src/passes/combat';
import { maps, project, locate } from '../src/passes/maps';
import type { Command, Kind, Point } from '../src/passes/model';
import { breachCheckpoint } from '../scripts/passes-breach';
import { initialCampaign, settle, stars, unlocked, validCampaign } from '../src/passes/progress';
import { simulate } from '../scripts/passes-balance';

// Recorded winning line on the first playtest, one-based site numbers.
const build = (site: number, kind: Kind): Command => ({ type: 'build', site: site - 1, kind });
const upgrade = (site: number, branch: 0 | 1 = 0): Command => ({ type: 'upgrade', site: site - 1, branch });
const strong = (site: number): Command => ({ type: 'target', site: site - 1, priority: 'Strong' });
const plan: Command[][] = [
  [build(2, 'Ember')],
  [build(4, 'Frost')],
  [upgrade(2)],
  [upgrade(4)],
  [build(10, 'Frost')],
  [build(5, 'Frost')],
  [build(12, 'Archer')],
  [upgrade(5), build(6, 'Archer')],
  [build(11, 'Archer')],
  [upgrade(10, 1)],
  [build(1, 'Ember')],
  [build(13, 'Archer'), strong(4), strong(1), upgrade(12)],
];
function passive(park?: Point) {
  const b = newBattle(0, 'Normal');
  if (park) apply(b, { type: 'move', at: park });
  const hearts: number[] = [];
  for (const before of plan) {
    // An early leak can leave too little gold for the next purchase.
    for (const cmd of before) apply(b, cmd);
    if (!apply(b, { type: 'launch' })) throw Error('Cannot launch');
    for (let i = 0; i < 9000 && b.live; i++) tick(b, 1 / 60);
    if (b.live || !validBattle(b)) throw Error('Bad checkpoint');
    hearts.push(b.lives);
    if (b.result) break;
  }
  return { hearts, wave: b.wave, result: b.result };
}

test('Pinefold: exact twelve-wave walk-away purchase order cannot win Normal', () => {
  expect(passive().result).toBe('lost');
  // Even the formerly automatic opening placement needs support.
  const parked = passive([218, 142]);
  expect(parked.result).toBe('lost');
  expect(parked.hearts[5]).toBeLessThan(12);
});
test('The ranger starts on the road of every pass, in the fight from the first wave', () => {
  for (const i of maps.keys()) expect(project(i, newBattle(i, 'Normal').hero.at).gap).toBeLessThan(28);
});
test('Pinefold: the forecast warns of a fatal breach and Briar exposes the Crown', () => {
  const b = simulate(0, 'Normal', 'needle', 12, 7.2);
  const crown = b.enemies.find((e) => e.kind === 'Crown')!;
  expect(crown).toBeDefined();
  expect(forecast(b)).toContain('Defeat the Crown');
  const at = locate(0, crown);
  b.cooldown.Briar = 0; // isolate the effect on the boss
  expect(apply(b, { type: 'cast', power: 'Briar', at })).toBe(true);
  expect(crown.root).toBeGreaterThanOrEqual(3);
  expect(crown.mark).toBeGreaterThanOrEqual(3);
});

test('Crown: a solitary boss exposes its flank at a block; a breach ends the pass', () => {
  const b = simulate(0, 'Normal', 'needle', 12, 7.2);
  const crown = b.enemies.find((e) => e.kind === 'Crown')!;
  b.enemies = [crown];
  b.towers.fill(null);
  b.hero.at = b.hero.to = [80, 295];
  b.cooldown.Block = 0;
  b.spawn = 12;
  const at = locate(0, crown);
  expect(apply(b, { type: 'block', at })).toBe(true);
  const d = crown.distance;
  for (let i = 0; i < 240; i++) tick(b, 1 / 60);
  expect(crown.distance).toBe(d);
  expect(crown.mark).toBeGreaterThan(0);
  for (let i = 0; i < 3600 && b.live; i++) tick(b, 1 / 60);
  expect(b.lives).toBe(0);
  expect(b.result).toBe('lost');
});

test('Pinefold: the twelve-heart walk-away line loses on Crown escape, even after resume', () => {
  const s = initialCampaign();
  s.screen = 'battle';
  s.battle = breachCheckpoint();
  expect(s.battle.lives).toBe(12);
  expect(validCampaign(s)).toBe(true);
  expect(validBattle({ ...s.battle, crownEscaped: true })).toBe(false);
  const resumed: typeof s = JSON.parse(JSON.stringify(s));
  for (const campaign of [s, resumed]) {
    const b = campaign.battle!;
    for (let i = 0; i < 600 && b.live; i++) tick(b, 1 / 60);
    expect(b.result).toBe('lost');
    expect(b.lives).toBe(0);
    expect(b.crownEscaped).toBe(true);
    settle(campaign);
    expect(stars(b)).toBe(0);
    expect(campaign.records[0]).toEqual({});
    expect(unlocked(campaign, 1)).toBe(false);
    expect(validCampaign(JSON.parse(JSON.stringify(campaign)))).toBe(true);
  }
  expect(resumed).toEqual(s);
  const end = s.battle;
  expect(validBattle({ ...end, result: 'won', lives: 5 })).toBe(false);
  expect(validBattle({ ...end, crownEscaped: 'yes' })).toBe(false);
  expect(validBattle({ ...end, effects: [] })).toBe(false);
  expect(validBattle({ ...end, crownEscaped: undefined, lives: 12, result: 'lost' })).toBe(false);
  expect(validBattle({ ...newBattle(0, 'Normal'), crownEscaped: true })).toBe(false);
});

test('A full Easy pass can lose all eighteen hearts to a single Crown and still reload', () => {
  const b = simulate(1, 'Easy', 'needle', 12, 7.2);
  expect(b.lives).toBe(18);
  for (let i = 0; i < 6000 && b.live; i++) tick(b, 1 / 60);
  expect(b.crownEscaped).toBe(true);
  expect(b.lives).toBe(0);
  expect(b.result).toBe('lost');
  expect(validBattle(JSON.parse(JSON.stringify(b)))).toBe(true);
});
