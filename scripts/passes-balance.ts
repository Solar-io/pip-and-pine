// Legal input replay only: no level skips, injected gold, enemy edits or cooldown resets.
import { apply, newBattle, tick, validBattle } from '../src/passes/combat';
import { gap, locate, maps, totals } from '../src/passes/maps';
import {
  HEIGHT,
  WIDTH,
  difficulties,
  kinds,
  type Battle,
  type Command,
  type Difficulty,
  type Point,
} from '../src/passes/model';

export const plans = [
  // Active: orders for the ranger and powers. summit, crest and tall buy levels 3 and 4.
  'needle',
  'kiln',
  'recover',
  'summit',
  'crest',
  'tall',
  // Lazy tricks that must not work.
  'one', // levels only the first tower, with full orders
  'solo', // one tower, so the ranger does the work
  'idle', // never upgrades, never orders
  'handsoff', // good mixed build taken to level 4, never orders
  'handsoff2',
  'archers',
  'embers',
  'frost',
  'archers4',
  'embers4',
  'frost4',
] as const;
export type Plan = (typeof plans)[number];
const sites = [
  [1, 4, 3, 6, 8, 11, 9, 0, 7, 10, 2, 5, 12],
  [4, 5, 7, 9, 1, 3, 6, 8, 11, 10, 2, 0, 12],
  [9, 7, 6, 12, 3, 5, 4, 8, 1, 10, 2, 11, 0],
  [0, 1, 7, 8, 6, 9, 10, 4, 5, 11, 12, 2, 3],
  [3, 7, 6, 5, 1, 10, 11, 0, 4, 9, 12, 2, 8],
];
// Lowercase: specialization 0. Uppercase: specialization 1.
const needle = 'aeaFaAA',
  kiln = 'eFeaAaa';
const lines: Record<Plan, string> = {
  needle,
  kiln,
  recover: needle,
  summit: needle,
  crest: kiln,
  tall: needle,
  one: needle,
  solo: 'a',
  idle: 'aFaFaFaFaFaFa',
  handsoff: needle,
  handsoff2: kiln,
  archers: 'aaaaaaaa',
  embers: 'eeeeeeee',
  frost: 'FFFFFFFF',
  archers4: 'aaaaaaaa',
  embers4: 'eeeeeeee',
  frost4: 'FFFFFFFF',
};
const actives: Plan[] = ['needle', 'kiln', 'recover', 'summit', 'crest', 'tall', 'one', 'solo'];
const levelled: Plan[] = ['summit', 'crest', 'handsoff', 'handsoff2', 'archers4', 'embers4', 'frost4'];
function orders(map: number, plan: Plan): Command[] {
  const bought = [...lines[plan]].map((code, i) => ({
    site: sites[map][i],
    kind: kinds['afe'.indexOf(code.toLowerCase())],
    branch: (code === code.toUpperCase() ? 1 : 0) as 0 | 1,
  }));
  const raise = ({ site, branch }: (typeof bought)[number]): Command => ({ type: 'upgrade', site, branch });
  const build = ({ site, kind }: (typeof bought)[number]): Command => ({ type: 'build', site, kind });
  if (plan === 'idle' || plan === 'solo') return bought.map(build);
  // Grow upward first: finish each tower before buying the next.
  if (plan === 'tall') return bought.flatMap((t) => [build(t), raise(t), raise(t), raise(t)]);
  const queue = bought.flatMap((t, i) => (plan === 'one' && i ? [build(t)] : [build(t), raise(t)]));
  if (plan === 'one') queue.push(raise(bought[0]), raise(bought[0]));
  if (levelled.includes(plan)) queue.push(...bought.map(raise), ...bought.map(raise));
  return queue;
}

// One order at a time. Guard the lead until enemies bunch, then spend
// powers on groups (or the boss). No perfect aim between decision frames.
function order(b: Battle): Command | undefined {
  const foes = b.enemies
    .map((e) => ({ e, at: locate(b.map, e), left: totals[b.map][e.route] - e.distance }))
    .filter((t) => t.at[0] >= 0 && t.at[0] <= WIDTH && t.at[1] >= 0 && t.at[1] <= HEIGHT)
    .sort((a, z) => a.left - z.left);
  if (!foes.length) return;
  const boss = foes.find((t) => t.e.kind === 'Crown');
  const first = boss && boss.e.distance > 300 && foes[0].left > 300 ? boss : foes[0];
  const pack = (p: Point) => foes.filter((t) => gap(p, t.at) < 84).reduce((sum, t) => sum + t.e.hp, 0);
  const group = foes.reduce((best, t) => (pack(t.at) > pack(best.at) ? t : best));
  const at = group.at;
  if (!b.cooldown.Flare && (pack(at) > 160 + 25 * b.wave || first.left < 260))
    return { type: 'cast', power: 'Flare', at };
  if (!b.cooldown.Block && first.e.distance > 300) return { type: 'block', at: first.at };
  if (!b.hero.revive && gap(b.hero.to, first.at) > 90) return { type: 'move', at: first.at };
  if (!b.cooldown.Briar && foes.length > 1) return { type: 'cast', power: 'Briar', at };
  if (!b.cooldown.Squall && first.e.distance > 200) return { type: 'cast', power: 'Squall', at: first.at };
}
export function simulate(
  map: number,
  difficulty: Difficulty,
  plan: Plan = 'needle',
  stopWave = 12,
  seconds = Infinity,
  observer?: (b: Battle, c: Command) => void,
  interval = 1.5,
): Battle {
  if (!Number.isFinite(interval) || interval < 1 / 60) throw new RangeError('Invalid order interval');
  const b = newBattle(map, difficulty);
  function issue(c: Command) {
    if (!apply(b, c)) return false;
    observer?.(b, c);
    return true;
  }
  const queue = orders(map, plan);
  const active = actives.includes(plan);
  while (!b.result && b.wave < stopWave) {
    const play = plan !== 'recover' || b.wave > 0;
    if (play) {
      while (queue.length && issue(queue[0])) queue.shift();
      if (active) {
        const guards: Point[] = [
          [218, 240],
          [320, 243],
          [583, 278],
          [154, 239],
          [442, 247],
        ];
        issue({ type: 'move', at: guards[map] });
        if (b.wave === 11)
          b.towers.forEach((t, site) => {
            if (t?.kind === 'Archer' && t.branch === 0 && t.priority !== 'Strong') issue({ type: 'target', site, priority: 'Strong' });
          });
      }
    } else {
      issue({ type: 'build', kind: 'Archer', site: [12, 12, 11, 2, 12][map] });
      issue({ type: 'move', at: [880, 490] });
    }

    if (!issue({ type: 'launch' })) throw new Error('Cannot launch');
    for (let frame = 0; b.live; frame++) {
      if (b.wave === stopWave && frame / 60 >= seconds) break;
      if (frame > 60 * 180) throw new Error('Stalled');
      tick(b, 1 / 60);
      if (active && play && b.live && frame % Math.round(interval * 60) === 0) {
        const cmd = order(b);
        if (cmd && !issue(cmd)) throw new Error(JSON.stringify(cmd));
      }
    }
    if (!validBattle(JSON.parse(JSON.stringify(b)))) throw new Error(`Invalid checkpoint: ${map}/${b.wave}`);
    if (b.live) return b;
  }
  return b;
}
if (import.meta.main) {
  const interval = Number(Bun.argv[2] ?? 1.5);
  console.log(`One live order per ${interval} s or slower. Results: hearts left on victory / L + loss wave.`);
  console.log(['pass', 'level', ...plans].join('\t'));
  for (const [i, m] of maps.entries()) {
    for (const d of difficulties) {
      const results = plans.map((plan) => {
        const b = simulate(i, d, plan, 12, Infinity, undefined, interval);
        return b.result === 'won' ? String(b.lives) : 'L' + b.wave;
      });
      console.log([m.name, d, ...results].join('\t'));
    }
  }
}
