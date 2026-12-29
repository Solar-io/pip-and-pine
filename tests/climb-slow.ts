// A slow, clumsy climber, to tell "possible" from "playable". It knows only what the screen shows,
// answers a new danger after 0.35 to 0.5 s, judges a moving thing by eye with a shaky thumb, fluffs
// about one answer in twelve, and never tries a move out on a copy of the game.
import type { Keys } from '../src/contract';
import { climb } from '../src/climb';
import { floors, scene, sites, type Hike, type Stone } from '../src/climb-model';

const DT = 1 / 60;
const WALK = 196;
/** Seconds to answer something new, how often the answer is fluffed, and how shaky the thumb is. */
export const slow = { react: 0.35, blunder: 0.08, shake: 0.045 };
export const kid = { react: 0.65, blunder: 0.2, shake: 0.08 };
/** Press this long before a rock arrives, so that it passes under the top of the jump. */
const LEAD = 0.32;

export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One rope's worth of attention: what has been noticed, and how it will be answered. */
export function climber(rand: () => number, { react, blunder, shake } = slow) {
  type Answer = { at: number; lead: number; skip: boolean };
  const seen = new Map<unknown, Answer>();
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
  let now = 0;
  /** `at` is when it can first act on `thing`; a blunder is either no answer or a late one. */
  const notice = (thing: unknown) => {
    let a = seen.get(thing);
    if (!a) {
      const wrong = rand() < blunder,
        skip = wrong && rand() < 0.5;
      a = { at: now + react + 0.15 * rand() + (wrong ? 0.3 : 0), lead: LEAD + shake * gauss() - (wrong ? 0.05 + 0.2 * rand() : 0), skip };
      seen.set(thing, a);
    }
    return a;
  };
  const knows = (thing: unknown) => {
    const a = notice(thing);
    return !a.skip && now >= a.at;
  };
  // Where the thumb means to stop is never quite the ladder.
  const aim = 12 * (2 * rand() - 1);
  let idle = 2 * rand(); // looking around before setting off
  let goatMoves = 0,
    goatMode = '',
    liftWaits = 0,
    liftState = '',
    owls = 0,
    owlUp = false,
    throws = 0,
    hoisting = false;

  return function play(s: Hike, view: ReturnType<typeof scene>): { held: Keys; pressed: Keys } {
    now += DT;
    const route = sites(s);
    const speed = route.speed * (1 - 0.08 * (view.ease ?? 0));
    const keys: Keys = {};
    let jump = false;
    const done = () => ({ held: jump ? { ...keys, a: true } : keys, pressed: jump ? ({ a: true } as Keys) : {} });
    if ((idle -= DT) > 0) return done();

    /** How far a rock still has to roll to reach `x` on `row`, going by eye; null if it never will. */
    const away = (b: Stone, row: number, x: number) => {
      if (b.row === row) return (x - b.x) * b.dx > -30 ? (x - b.x) * b.dx : null;
      if (b.row !== row + 1) return null;
      return (b.dx > 0 ? 500 - b.x : b.x) + (b.dx > 0 ? 500 - x : x);
    };
    const coming = (row: number, x: number, within: number, after = -Infinity) =>
      s.stones.some((b) => {
        const d = knows(b) ? away(b, row, x) : null;
        return d !== null && d > -30 && d / speed < within && d / speed > after;
      });

    // The goat hoisting a rock is a warning; the rock that leaves his hooves is that same one.
    const thrownFrom = route.west ? (view.goat.fight ? 70 : 20) : view.goat.fight ? 430 : 480;
    if (view.goat.pose === 'windup') {
      if (!hoisting) throws++;
      notice('throw' + throws);
    }
    hoisting = view.goat.pose === 'windup';
    const held = seen.get('throw' + throws);
    for (const b of s.stones) if (held && !seen.has(b) && b.row === 4 && Math.abs(b.x - thrownFrom) < 8) seen.set(b, held);
    // Every rock on the screen is in plain view, whatever he is busy with.
    for (const b of s.stones) notice(b);

    // The goat: each change of his pose is news.
    const goat = view.goat.fight ? view.goat : null;
    if (goat && goat.pose !== goatMode) {
      goatMode = goat.pose;
      if (goatMode === 'tell' || goatMode === 'back') goatMoves++;
    }
    const fighting = !!goat && goat.pose !== 'beaten';

    // Where to go on this bridge.
    let target: number;
    let ladder = false;
    const lift = view.lifts.find((l) => l.bottom === floors[s.row]);
    if (s.row < 4) {
      const gold = route.gold[s.row],
        rope = route.ropes[s.row];
      target = rope && Math.abs(rope - s.x) < Math.abs(gold - s.x) ? rope : gold;
      ladder = true;
    } else if (!fighting) target = route.west ? 55 : 445;
    else if (s.hammer) target = goat!.x;
    else target = view.hammer.pickup ? view.hammer.pickup.x : route.west ? 320 : 180;

    let wanted = target + (ladder ? aim : 0);
    // Wait beside a lift until it is seen to be down.
    if (lift && target === lift.x && !s.steps) {
      if (lift.state !== liftState) {
        liftState = lift.state;
        if (liftState === 'waiting') liftWaits++;
      }
      // Get out from under one coming down, but don't walk back along a bridge for one going up.
      const out = lift.state === 'falling' || Math.abs(s.x - target) > 45;
      if (lift.state !== 'waiting' || !knows('lift' + liftWaits)) wanted = out ? target + (s.x < target ? -45 : 45) : s.x;
    }
    // Step out from under an owl's mark.
    const owl = view.owl;
    if (!!owl !== owlUp) {
      owlUp = !!owl;
      if (owl) owls++;
    }
    if (owl && !s.steps && Math.abs(owl.target.y - floors[s.row]) < 1 && knows('owl' + owls)) {
      // Stay on this side of it, well clear; by a wall, the only room is the other way.
      let side = s.x < owl.target.x ? -1 : 1;
      if (owl.target.x + side * 70 < 20 || owl.target.x + side * 70 > 480) side = -side;
      wanted = side < 0 ? Math.min(wanted, owl.target.x - 70) : Math.max(wanted, owl.target.x + 70);
    }

    const walk = !s.steps && !s.riding && Math.abs(wanted - s.x) > 6 ? Math.sign(wanted - s.x) : 0;
    if (walk) keys[walk > 0 ? 'right' : 'left'] = true;

    if (ladder && wanted === target + aim && !s.riding && !s.hammer && !s.jump && Math.abs(s.x - target) < 22) {
      const ready = !lift || target !== lift.x || (lift.state === 'waiting' && knows('lift' + liftWaits));
      // Near the top, look along the next bridge; at the foot, along this one.
      // Nobody can jump on a lift, so step on only if no rock will get there before it leaves, or be
      // rolling across the landing as the platform rises into it (about a second later).
      const aboard = lift && target === lift.x && !s.steps ? lift.leaves : null;
      const clear =
        aboard !== null ? !coming(s.row, target, aboard + 0.4) && !coming(s.row + 1, target, aboard + 1.35, aboard + 0.65)
        : s.steps > 0.55 ? s.steps > 0.75 || !coming(s.row + 1, target, 0.55) : s.steps > 0.2 || !coming(s.row, target, 0.3);
      if (ready && clear) keys.up = true;
    }

    /** Seconds until something `d` away arrives, minding that the walk ends where it is going. */
    const until = (d: number, dx: number) => {
      const closing = speed - dx * walk * WALK,
        walking = walk ? Math.abs(wanted - s.x) / WALK : 0;
      if (closing > 0 && d / closing <= walking) return d / closing;
      return walking + Math.max(0, d - closing * walking) / speed;
    };
    // Jumping, only from a bridge.
    if (!s.jump && !s.steps && !s.riding) {
      for (const b of s.stones) {
        if (b.row !== s.row && b.row !== s.row + 1) continue;
        const d = away(b, s.row, s.x),
          a = notice(b);
        if (d === null || a.skip || now < a.at || s.hammer) continue;
        if (d > -10 && until(d, b.dx) <= a.lead) jump = true;
      }
      // A rock still over his head is seen coming too, by anyone standing near enough to be caught.
      if (s.row === 4 && view.goat.pose === 'windup') {
        const from = thrownFrom,
          dx = route.west ? 1 : -1,
          d = (s.x - from) * dx + Math.max(0, s.cool) * speed,
          a = notice('throw' + throws);
        if (!a.skip && now >= a.at && !s.hammer && d > 0 && until(d, dx) <= a.lead) jump = true;
      }
      // A hole in the planks is in plain sight; a blunder jumps too late or not at all.
      for (const [i, p] of (view.planks ?? []).entries()) {
        if (p.state !== 'broken' || Math.abs(p.y - floors[s.row]) > 1 || !walk) continue;
        const d = (p.x - s.x) * walk;
        const a = notice(`plank${i}`);
        if (d > 0 && d < 24 + WALK * Math.max(0.02, a.lead - 0.2) && knows(`plank${i}`)) jump = true;
      }
      if (goat && s.row === 4 && !s.hammer && (goat.pose === 'charge' || goat.pose === 'back')) {
        const a = notice('goat' + goatMoves),
          dir = goat.facing,
          d = (s.x - goat.x) * dir;
        const closing = route.goat!.speed - dir * walk * WALK;
        if (!a.skip && now >= a.at && d > 0 && closing > 0 && d / closing <= a.lead) jump = true;
      }
    }
    return done();
  };
}

export type Run = { cleared: boolean; tries: number; seconds: number }; // seconds: the try that got up

/** What 0.45.1 shows on peak 1, which has no scene() to ask: rocks, and the goat hoisting the next. */
const plain = (s: Hike) =>
  ({ ease: 0, goat: { fight: false, pose: s.cool < 0.8 ? 'windup' : 'idle' }, planks: [], lifts: [], owl: null, hammer: {} }) as unknown as ReturnType<typeof scene>;

/**
 * Takes one part of a peak with up to `limit` ropes, under the game's own rules: a lost rope is remembered,
 * the peak grows kinder, and New game after four keeps that. A try is one rope.
 */
export function attempt(level: number, seed: number, limit = 12, game = climb, low = false, skill = slow): Run {
  const rand = random(seed * 31 + level);
  const fresh = () => ({ ...game.initial(), level, from: level, reached: level, ...(low && { low }) }) as Hike;
  let s = fresh();
  for (let tries = 1; tries <= limit; tries++) {
    const play = climber(rand, skill),
      hp = s.hp;
    for (let i = 0; i < 90 * 60; i++) {
      const input = play(s, game === climb ? scene(s) : plain(s));
      game.tick(s, input, DT);
      if (s.level > level || s.finished || (low && !s.low)) return { cleared: true, tries, seconds: (i + 1) * DT };
      if (s.hp < hp) break;
    }
    // Ninety seconds without clearing or falling is a try spent all the same.
    if (s.hp === hp) s = { ...s, hp: hp - 1 };
    // New game starts the peak again from its lower part: put this hike back on the part being measured.
    if (!s.hp) s = { ...fresh(), ...(s.falls && { falls: s.falls }) };
  }
  return { cleared: false, tries: limit, seconds: 0 };
}

export function survey(level: number, trials: number, game = climb, low = false, skill = slow) {
  const runs = Array.from({ length: trials }, (_, i) => attempt(level, i + 1, 12, game, low, skill));
  const times = runs.filter((r) => r.cleared && r.tries === 1).map((r) => r.seconds).sort((a, b) => a - b);
  const sorted = runs.map((r) => (r.cleared ? r.tries : 13)).sort((a, b) => a - b);
  return {
    first: runs.filter((r) => r.cleared && r.tries === 1).length / trials,
    median: sorted[trials >> 1],
    p90: sorted[Math.floor(trials * 0.9)],
    stuck: runs.filter((r) => !r.cleared).length / trials,
    clean: times[times.length >> 1] ?? 0, // median seconds of a first try that got up
  };
}

/** The whole climb from the foot, New game after each fourth rope, until the last beacon or `limit` hikes. */
export function hike(seed: number, skill = slow, limit = 30) {
  const rand = random(seed);
  let s = climb.initial(),
    play = climber(rand, skill),
    frames = 0;
  for (let hikes = 1; hikes <= limit; ) {
    const before = `${s.level} ${s.low} ${s.hp}`;
    climb.tick(s, play(s, scene(s)), DT);
    if (s.finished) return { finished: true, hikes, seconds: ++frames * DT, level: s.level };
    // A new part or a lost rope is a fresh look around. Ninety seconds on one spends the hike.
    if (before !== `${s.level} ${s.low} ${s.hp}`) play = climber(rand, skill);
    if (!s.hp || ++frames > hikes * 20 * 60 * 60) {
      s = climb.restart!(s);
      hikes++;
    }
  }
  return { finished: false, hikes: limit, seconds: frames * DT, level: s.level };
}
