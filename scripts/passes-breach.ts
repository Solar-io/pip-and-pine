import { apply, newBattle, tick, validBattle } from '../src/passes/combat';
import type { Command, Kind } from '../src/passes/model';

// Walk-away Pinefold playtest. One-based sites, orders only between waves.
const build = (site: number, kind: Kind): Command => ({ type: 'build', site: site - 1, kind });
const upgrade = (site: number): Command => ({ type: 'upgrade', site: site - 1, branch: 0 });
const strong = (site: number): Command => ({ type: 'target', site: site - 1, priority: 'Strong' });
const plan = [
  [build(9, 'Archer'), build(4, 'Ember')],
  [build(11, 'Archer')],
  [build(2, 'Archer'), strong(4)],
  [upgrade(4), strong(2)],
  [build(1, 'Archer')],
  [build(13, 'Ember')],
  [upgrade(2)],
  [build(12, 'Ember')],
  [build(3, 'Archer')],
  [upgrade(9), build(6, 'Archer'), strong(9)],
  [build(5, 'Frost')],
  [build(7, 'Archer'), build(10, 'Frost')],
];

export function breachCheckpoint() {
  const b = newBattle(0, 'Normal');
  for (const orders of plan) {
    for (const cmd of orders) if (!apply(b, cmd)) throw Error(JSON.stringify(cmd));
    if (!apply(b, { type: 'launch' })) throw Error('Cannot launch');
    const frames = b.wave === plan.length ? 32 * 60 : 9000;
    for (let i = 0; i < frames && b.live; i++) tick(b, 1 / 60);
    if (b.result || !validBattle(b)) throw Error(`Bad checkpoint on wave ${b.wave}`);
  }
  return b;
}
