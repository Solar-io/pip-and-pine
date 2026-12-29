// Can a king be beaten by not paying attention? Lazy players against one that knows each habit.
import { kings } from '../src/race/arena/depth';
import { committed } from '../src/race/arena/kings';
import { start, swim } from '../src/race/arena/swim';
import { near } from '../src/race/arena/motion';
import { bloom, distance, hazard, type Arena, type Level, type Point } from '../src/race/arena/world';

type Policy = (s: Arena) => { aim?: number; boost?: boolean };
const toward = (s: Arena, to: Point) => Math.atan2(to.y - s.swimmers[0].y, to.x - s.swimmers[0].x);

// Turn off the land and out of other swimmers' way, as any player does.
function dry(s: Arena, aim: number) {
  const p = s.swimmers[0],
    k = s.depth!.king;
  const others = [...s.swimmers.slice(1), ...(k ? [k.body] : [])];
  let best = aim,
    far = -1;
  for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.14]) {
    const a = aim + off;
    let d = 25;
    for (; d <= 125; d += 25) {
      const q = { x: p.x + d * Math.cos(a), y: p.y + d * Math.sin(a) };
      if (hazard(q, 18) || others.some((o) => distance(q, o) < 70 ** 2 || near(q, o.trail, 0, 36))) break;
    }
    if (d > 125) return a;
    if (d > far) {
      far = d;
      best = a;
    }
  }
  return best;
}
const nearest = <T extends Point>(s: Arena, list: T[]) =>
  list.reduce<T | undefined>((a, b) => (!a || distance(s.swimmers[0], b) < distance(s.swimmers[0], a) ? b : a), undefined);
const eat: Policy = (s) => {
  const f = nearest(s, s.food);
  return { aim: dry(s, f ? toward(s, f) : 0) };
};

export const lazy: Record<string, Policy> = {
  straight: (s) => ({ aim: dry(s, s.swimmers[0].angle) }),
  circle: (s) => ({ aim: s.tick * 0.08 }),
  'careful circle': (s) => ({ aim: dry(s, s.tick * 0.08) }),
  'boost circle': (s) => ({ aim: s.tick * 0.08, boost: true }),
  'wide circle': (s) => ({ aim: dry(s, s.tick * 0.02) }),
  weave: (s) => ({ aim: dry(s, Math.sin(s.tick / 40) * 1.4) }),
  'eat seeds': eat,
  'bloom camp': (s) => {
    const b = bloom(s);
    return { aim: distance(s.swimmers[0], b) > 130 ** 2 ? dry(s, toward(s, b)) : s.tick * 0.05 };
  },
  'chase king': (s) => (s.depth!.king ? { aim: dry(s, toward(s, s.depth!.king.body)) } : eat(s)),
};

// Knows the three habits, and nothing clever besides.
export const wise: Policy = (s) => {
  const d = s.depth!,
    k = d.king,
    p = s.swimmers[0];
  if (!k) return eat(s);
  const r = k.body;
  if (k.id === 1) {
    if (k.mode === 3) return { aim: dry(s, toward(s, r)) };
    if (k.mode) {
      const side = Math.sin(toward(s, r) + Math.PI - r.angle) >= 0 ? 1 : -1;
      return { aim: dry(s, r.angle + (side * Math.PI) / 2), boost: true };
    }
    // Stand off at flashing range.
    if (distance(p, r) > 420 ** 2) return { aim: dry(s, toward(s, r)) };
    return distance(p, r) < 260 ** 2 ? { aim: dry(s, toward(s, r) + Math.PI) } : { aim: s.tick * 0.08 };
  }
  if (k.id === 0) {
    const c = bloom(s);
    if (!committed(s)) return distance(p, c) > 200 ** 2 ? { aim: dry(s, toward(s, c)) } : eat(s);
    const a = Math.atan2(r.y - c.y, r.x - c.x) + 1.1;
    return { aim: dry(s, toward(s, { x: c.x + 130 * Math.cos(a), y: c.y + 130 * Math.sin(a) })) };
  }
  const prize = [...d.drops].sort((a, b) => distance(r, a) - distance(r, b))[0];
  if (!prize) return eat(s);
  if (k.mode) {
    // Cross her lane a little way in front of her.
    const at = { x: r.x + (prize.x - r.x) * 0.55, y: r.y + (prize.y - r.y) * 0.55 };
    const side = Math.sign(Math.sin(Math.atan2(at.y - r.y, at.x - r.x) - Math.atan2(p.y - r.y, p.x - r.x))) || 1;
    const lane = Math.atan2(prize.y - r.y, prize.x - r.x);
    const past = { x: at.x + 90 * Math.cos(lane + (side * Math.PI) / 2), y: at.y + 90 * Math.sin(lane + (side * Math.PI) / 2) };
    return { aim: dry(s, toward(s, past)), boost: distance(p, past) > 80 ** 2 && p.length > 10 };
  }
  // Wait well off the line between her and her prize.
  const lane = Math.atan2(prize.y - r.y, prize.x - r.x);
  const mid = { x: (r.x + prize.x) / 2, y: (r.y + prize.y) / 2 };
  const side = Math.sign(Math.sin(Math.atan2(p.y - mid.y, p.x - mid.x) - lane)) || 1;
  const wait = { x: mid.x + 340 * Math.cos(lane + (side * Math.PI) / 2), y: mid.y + 340 * Math.sin(lane + (side * Math.PI) / 2) };
  return { aim: distance(p, wait) > 60 ** 2 ? dry(s, toward(s, wait)) : s.tick * 0.08 };
};

// `alone` takes the sixteen rivals out and starts at the minute mark: nothing but the
// king can stop a lazy player, so it gets every chance.
export function hunt(policy: Policy, king: number, level: Level, seed: number, alone = true, ticks = 14_400) {
  // Every other king already beaten, so this one is the one to arrive.
  const beaten = [0, 1, 2].filter((i) => i < king).reduce((m, i) => m | (1 << i), 0);
  const s = start(level, undefined, seed, { beaten, skin: 0 });
  if (alone) {
    s.swimmers.length = 1;
    s.tick = 3500;
  }
  while (s.lives && s.tick < ticks && !(s.depth!.beaten & (1 << king))) {
    const move = policy(s);
    swim(s, { held: move.boost ? { a: true } : {}, pressed: {}, aim: move.aim });
  }
  return { won: !!(s.depth!.beaten & (1 << king)), tick: s.tick, met: s.tick > 3600 };
}

if (import.meta.main) {
  const alone = process.argv[3] !== 'full';
  const seeds = Array.from({ length: Number(process.argv[2] ?? 30) }, (_, i) => 991 * (i + 1));
  for (const level of [0, 1] as Level[])
    for (const [id, king] of kings.entries()) {
      const rows = Object.entries({ ...lazy, 'knows habit': wise }).map(([name, policy]) => {
        const runs = seeds.map((seed) => hunt(policy, id, level, seed, alone));
        return `${name} ${runs.filter((r) => r.won).length}/${runs.filter((r) => r.met).length}`;
      });
      console.log(`${level ? 'Swift' : 'Quiet'} · ${king.name} (won/met): ${rows.join(' · ')}`);
    }
}
