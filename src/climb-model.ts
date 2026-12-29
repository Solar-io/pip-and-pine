// Timber Climb's rules: the nine peaks, their dangers, the goat and the hammer. No drawing here.
// The painter reads scene(), which says where everything is and what it is about to do.
import type { Input } from './contract';

export const floors = [550, 437, 324, 211, 98];
// Keep the original switchbacks for the first three peaks, including mid-rung saves.
const ladders = [414, 113, 365, 60];
type Plank = { row: number; x: number };
export type Route = {
  name: string;
  gold: number[];
  ropes: number[];
  lamps: number[];
  beat: number[];
  speed: number;
  west?: boolean;
  planks?: Plank[];
  lifts?: number[]; // rows whose gold ladder is a moving lift instead
  hammer?: Plank; // one swing a try; fights hang their own on the top bridge
  owls?: boolean;
  wind?: boolean;
  goat?: { hp: number; speed: number; tell: number; wait: number }; // a fight peak
  low?: Route; // the lower part, climbed before this layout
};
// Peaks 2 to 9 are climbed in two parts. A route below is the upper part; `lower` is the way up to it:
// long crossings with the peak's dangers on the path, no lanterns and no fight. Where a lift in the
// middle of a bridge means waiting, the rocks come further apart.
type Lower = Pick<Route, 'gold' | 'ropes' | 'planks' | 'lifts' | 'hammer'> & { beat?: number[] };
const upper: Route[] = [
  { name: 'Ember', gold: ladders, speed: 130, ropes: [206, 0, 0, 0], lamps: [462, 443], beat: [3.6] },
  { name: 'Glacier', gold: ladders, speed: 154, ropes: [126, 306, 0, 284], lamps: [39, 451], beat: [2, 2.96],
    planks: [{ row: 1, x: 216 }, { row: 2, x: 210 }], hammer: { row: 2, x: 270 } },
  { name: 'Aurora', gold: ladders, speed: 178, ropes: [284, 59, 177, 335], lamps: [458, 37], beat: [1.78, 2.1, 2.75],
    goat: { hp: 3, speed: 180, tell: 1.3, wait: 0.8 } },
  // Across the divide, the beacon and the chute alternate banks. A shorter
  // crossing can trade away the detour for a shield on the exposed top bridge.
  { name: 'Cinder', gold: [350, 72, 282, 423], ropes: [172, 0, 392, 160], lamps: [452, 46], beat: [1.55, 2.85], speed: 174, west: true,
    owls: true, hammer: { row: 1, x: 240 } },
  { name: 'Falls', gold: [432, 252, 76, 306], ropes: [230, 74, 398, 0], lamps: [42, 453], beat: [2.55, 1.65, 2.2], speed: 181,
    lifts: [2], planks: [{ row: 1, x: 342 }, { row: 3, x: 191 }], hammer: { row: 1, x: 150 } },
  { name: 'Luna', gold: [192, 427, 94, 368], ropes: [415, 58, 295, 0], lamps: [46, 454], beat: [1.5, 1.72, 2.9], speed: 184, west: true,
    owls: true, goat: { hp: 4, speed: 215, tell: 1.1, wait: 0.8 } },
  { name: 'Copper', gold: [405, 85, 441, 98], ropes: [0, 244, 165, 325], lamps: [38, 54], beat: [2.65, 1.52, 2.35, 1.64], speed: 186,
    lifts: [0, 2], wind: true, hammer: { row: 1, x: 170 } },
  { name: 'Frost', gold: [292, 71, 418, 242], ropes: [440, 356, 0, 432], lamps: [454, 39], beat: [1.44, 2.62, 1.7], speed: 190, west: true,
    planks: [{ row: 1, x: 181 }, { row: 2, x: 214 }, { row: 3, x: 330 }], owls: true, wind: true, hammer: { row: 2, x: 285 } },
  { name: 'Zenith', gold: [446, 53, 376, 76], ropes: [227, 318, 94, 263], lamps: [42, 451], beat: [1.46, 1.68, 1.54, 2.83], speed: 194,
    lifts: [1], planks: [{ row: 3, x: 179 }], owls: true, wind: true, goat: { hp: 5, speed: 240, tell: 0.95, wait: 0.8 } },
];
const lower: (Lower | undefined)[] = [
  undefined, // Ember is one part
  { gold: [430, 80, 430, 80], ropes: [0, 0, 0, 0], planks: [{ row: 1, x: 250 }, { row: 3, x: 270 }], hammer: { row: 2, x: 250 } },
  { gold: [420, 70, 430, 90], ropes: [0, 0, 0, 0], hammer: { row: 2, x: 250 } },
  { gold: [430, 80, 380, 430], ropes: [0, 0, 0, 180], hammer: { row: 2, x: 230 } },
  { gold: [430, 80, 320, 80], ropes: [0, 0, 0, 0], lifts: [2], planks: [{ row: 1, x: 250 }, { row: 3, x: 200 }], hammer: { row: 1, x: 340 }, beat: [3.8, 3.2] },
  { gold: [360, 80, 420, 430], ropes: [0, 0, 0, 160], hammer: { row: 2, x: 250 } },
  { gold: [340, 80, 140, 80], ropes: [0, 0, 0, 0], lifts: [0, 2], hammer: { row: 1, x: 240 }, beat: [3.6, 3] },
  { gold: [430, 80, 420, 430], ropes: [0, 0, 0, 170], planks: [{ row: 1, x: 250 }, { row: 2, x: 250 }, { row: 4, x: 260 }], hammer: { row: 2, x: 340 } },
  { gold: [420, 160, 430, 80], ropes: [0, 0, 0, 0], lifts: [1], planks: [{ row: 3, x: 260 }], hammer: { row: 2, x: 300 } },
];
export const routes: Route[] = upper.map((r, i) => {
  const way = lower[i];
  if (!way) return r;
  const { name, speed, beat, west, owls, wind } = r;
  return { ...r, low: { name, speed, beat, west, owls, wind, lamps: [], ...way } };
});

export type Stone = { x: number; row: number; dx: number };
type Owl = { t: number; x: number; row: number; dir: number }; // t < 0 waits; then the tell, then the dive
const goatModes = ['ready', 'tell', 'charge', 'back', 'dizzy', 'beaten'] as const;
type Goat = { hp: number; x: number; mode: (typeof goatModes)[number]; t: number };
export type Hike = {
  traverse?: true; // Untagged hikes still end at Aurora.
  // true on the lower part, false once through it; absent on Ember and in older saves, which are on the upper.
  low?: boolean;
  v?: 2; // hikes begun since the goat: the finish needs him beaten
  row: number;
  x: number;
  jump: number;
  steps: number;
  hp: number;
  level: number;
  clock: number;
  stones: Stone[];
  cool: number;
  score: number;
  finished: boolean;
  lanterns?: number; // lower/upper collected bits, then a spent ward bit
  medals?: number; // one bit per fully lit peak
  beat?: number;
  from?: number; // the peak this hike set out from
  reached?: number; // the highest peak ever stood on; kept by New game
  falls?: number[]; // ropes lost on each uncleared peak, which makes it kinder
  hammer?: number; // seconds of smashing left
  spent?: number; // seconds until a fight's hammer hangs again; -1 gone until the next try
  cracks?: number[]; // seconds since each weak plank was first trodden
  owl?: Owl;
  riding?: true;
  goat?: Goat;
};

export const JUMP = 1.51; // of a jump, per second
const WALK = 196;
export const HAMMER = 5;
export const OWL_TELL = 1;
export const OWL_DIVE = 0.7;
export const WIND = { period: 7, tell: 4.4, gust: 5.4 };
export const LIFT = { period: 5, up: 1.8, top: 3, down: 3.8 };

export const start = () => ({ x: 44, row: 0, jump: 0, steps: 0, clock: 0, cool: 1.3, beat: 0, stones: [] as Stone[] });
export const height = (s: Hike) => floors[s.row] - s.steps * 113 - 60 * Math.sin(s.jump * Math.PI);
export const ward = (s: Hike) => s.lanterns === 3;
export const total = (s: Hike) => (s.traverse ? routes.length : 3);
const allLamps = (s: Hike) => (1 << total(s)) - 1;
const ceiling = (s: Hike) => (s.traverse ? 7500 : 5000);
export const route = (level: number, low?: boolean) => (low ? routes[level - 1].low! : routes[level - 1]);
export const sites = (s: Hike) => route(s.level, s.low);
/** 0 on a first try and the first retry; each further lost rope softens the peak, up to 3. */
export const ease = (s: Hike) => Math.max(0, Math.min(3, (s.falls?.[s.level - 1] ?? 0) - 1));
export const goatHealth = (s: Hike) => (sites(s).goat ? Math.max(2, sites(s).goat!.hp - ease(s)) : 0);
const goatHome = (s: Hike) => (sites(s).west ? 45 : 455);
const inward = (s: Hike) => (sites(s).west ? 1 : -1); // from the goat toward the bridge
const liftPhase = (s: Hike, row: number) => (s.clock + row * 1.3) % LIFT.period;
const liftAt = (phase: number) =>
  phase < LIFT.up ? 0
  : phase < LIFT.top ? (phase - LIFT.up) / (LIFT.top - LIFT.up)
  : phase < LIFT.down ? 1
  : 1 - (phase - LIFT.down) / (LIFT.period - LIFT.down);
const crackAfter = (s: Hike) => 0.6 + 0.2 * ease(s);
const mendAfter = (s: Hike) => crackAfter(s) + 4 - ease(s);
const broken = (s: Hike, i: number) => (s.cracks?.[i] ?? 0) >= crackAfter(s);
const hammerTime = (s: Hike) => HAMMER + ease(s);

export const end = (s: Hike) =>
  s.finished
    ? 'Beacon lit! · ' + s.score + (s.medals === allLamps(s) ? ' · All lamps' : '')
    : !s.hp
      ? 'Out of ropes · ' + s.score
      : null;

export const initial = (): Hike => ({
  ...start(), traverse: true, v: 2, level: 1, score: 0, hp: 4, lanterns: 0, medals: 0, finished: false, from: 1, reached: 1,
});

/** Every peak above the first is begun on its lower part. */
function begin(s: Hike) {
  if (s.level > 1) s.low = true;
  else delete s.low;
}
/** Stand at the foot of this part of the peak with nothing carried over from the last try. */
function retry(s: Hike) {
  Object.assign(s, start());
  delete s.hammer;
  delete s.spent;
  delete s.cracks;
  delete s.owl;
  delete s.riding;
  // The goat keeps his bruises when you fall.
  if (s.goat) Object.assign(s.goat, { hp: Math.min(s.goat.hp, goatHealth(s)), x: goatHome(s), mode: s.goat.hp ? 'ready' : 'beaten', t: sites(s).goat!.wait });
}

/** New game: back to the highest peak reached, with four fresh ropes. A finished climb starts again at the foot. */
export function restart(old: Hike): Hike {
  const reached = old.finished ? (old.traverse ? routes.length : 4) : Math.max(old.reached ?? old.level, old.level);
  const level = old.finished && old.traverse ? 1 : reached;
  const next: Hike = { ...initial(), level, from: level, reached, ...(old.falls && { falls: [...old.falls] }) };
  begin(next);
  return next;
}

/** A hike that has not moved yet may set out from any peak already reached. */
export const untouched = (s: Hike) =>
  !!s.traverse && !s.finished && s.low !== false && s.hp === 4 && !s.score && !s.clock && s.level === (s.from ?? 1);
export function setOut(s: Hike, level: number) {
  if (!untouched(s) || !Number.isInteger(level) || level < 1 || level > (s.reached ?? 1)) return;
  s.reached = Math.max(s.reached ?? 1, s.level);
  s.level = s.from = level;
  s.lanterns = 0;
  s.medals = 0;
  delete s.goat;
  begin(s);
  retry(s);
}

/** Lose a rope. A shield takes a blow instead, though nothing shields a drop through the planks. */
function hurt(s: Hike, drop = false) {
  if (!drop && ward(s)) {
    s.lanterns = 7;
    return false;
  }
  s.hp--;
  (s.falls ??= [])[s.level - 1] = Math.min(99, (s.falls[s.level - 1] ?? 0) + 1);
  for (let i = 0; i < s.falls.length; i++) s.falls[i] ??= 0;
  retry(s);
  return true;
}

function ensureGoat(s: Hike) {
  if (s.goat) return s.goat;
  // A save from before the goat may stand right where he now does: he starts off seeing stars.
  const close = s.row === 4 && Math.abs(s.x - goatHome(s)) < 90;
  return (s.goat = { hp: goatHealth(s), x: goatHome(s), mode: close ? 'dizzy' : 'ready', t: close ? 1.6 : sites(s).goat!.wait });
}

function goatStep(s: Hike, goat: Goat, dt: number) {
  const fight = sites(s).goat!,
    home = goatHome(s),
    far = 500 - home,
    // A kinder fight warns for longer. The charge keeps its speed: a slower one is harder to jump.
    pace = fight.speed;
  const run = (to: number, speed: number) => {
    goat.x += Math.sign(to - goat.x) * Math.min(Math.abs(to - goat.x), speed * dt);
    return goat.x === to;
  };
  if (goat.mode === 'beaten') return;
  if (goat.mode === 'ready') {
    // He lowers his horns only at a climber who has made it up to him.
    goat.t = s.row === 4 ? goat.t - dt : fight.wait;
    if (goat.t <= 0) {
      goat.mode = 'tell';
      goat.t = fight.tell + 0.2 * ease(s);
    }
  } else if (goat.mode === 'tell' || goat.mode === 'dizzy') {
    goat.t -= dt;
    if (goat.t <= 0) {
      goat.mode = goat.mode === 'tell' ? 'charge' : 'back';
      goat.t = 0;
    }
  } else if (goat.mode === 'charge') {
    if (run(far, pace)) goat.mode = 'back';
  } else if (run(home, pace)) {
    goat.mode = 'ready';
    goat.t = fight.wait;
  }
}

/** The goat against the climber, `left` to `right` being everywhere a thumb dragged this step. Returns true if the step is over. */
function meet(s: Hike, goat: Goat, left: number, right: number) {
  // Running at you he is mostly horns and hooves, low and narrow enough to jump.
  const running = goat.mode === 'charge' || goat.mode === 'back';
  if (s.row !== 4 || goat.mode === 'beaten' || goat.mode === 'dizzy' || floors[4] - height(s) >= (running ? 22 : 30)) return false;
  const reach = s.hammer ? 52 : running ? 22 : 34;
  if (goat.x < left - reach || goat.x > right + reach) return false;
  if (s.hammer) {
    // One good bonk spends the hammer and knocks you both apart.
    goat.hp--;
    delete s.hammer;
    s.spent = 3;
    s.jump = 0;
    s.x = Math.max(60, Math.min(440, goat.x + (goat.x < 250 ? 1 : -1) * 130));
    goat.mode = goat.hp ? 'dizzy' : 'beaten';
    goat.t = 1.6;
    if (!goat.hp) s.stones = s.stones.filter((b) => b.row !== 4);
    return true;
  }
  if (hurt(s)) return true;
  // The shield bounces you clear.
  s.jump = 0;
  s.x = Math.max(60, Math.min(440, goat.x + (goat.x < 250 ? 1 : -1) * 130));
  goat.mode = 'dizzy';
  goat.t = 1;
  return true;
}

function owlStep(s: Hike, dt: number) {
  const wait = () => -(4.5 + ease(s));
  const owl = (s.owl ??= { t: -3, x: s.x, row: s.row, dir: 1 });
  const was = owl.t;
  owl.t += dt;
  if (was < 0 && owl.t >= 0) {
    // It waits for someone standing on a bridge, then marks the spot.
    if (s.steps || s.riding) owl.t = -0.5;
    else Object.assign(owl, { x: s.x, row: s.row, dir: s.x < 250 ? 1 : -1 });
  }
  if (owl.t >= OWL_TELL + OWL_DIVE) owl.t = wait();
}
function owlAt(owl: Owl) {
  const p = Math.max(0, Math.min(1, (owl.t - OWL_TELL) / OWL_DIVE));
  return { x: owl.x + owl.dir * (p - 0.5) * 120, y: floors[owl.row] - 18 - 200 * (2 * p - 1) ** 2, p };
}

export function windAt(clock: number) {
  const phase = clock % WIND.period;
  return {
    phase: phase < WIND.tell ? ('calm' as const) : phase < WIND.gust ? ('tell' as const) : ('gust' as const),
    dir: Math.floor(clock / WIND.period) % 2 ? 1 : -1,
    progress:
      phase < WIND.tell ? phase / WIND.tell
      : phase < WIND.gust ? (phase - WIND.tell) / (WIND.gust - WIND.tell)
      : (phase - WIND.gust) / (WIND.period - WIND.gust),
  };
}

export function tick(s: Hike, { pressed, held, dragX, rise = 0 }: Input, dt: number) {
  if (end(s)) return;
  s.clock = Math.min(1e6, s.clock + dt);
  const route = sites(s),
    kind = ease(s);
  const goat = route.goat && ensureGoat(s);
  if (goat) goatStep(s, goat, dt);
  if (s.hammer) {
    s.hammer -= dt;
    if (s.hammer <= 0) {
      delete s.hammer;
      s.spent = goat ? 3 : -1;
    }
  } else if (s.spent && s.spent > 0) {
    s.spent -= dt;
    if (s.spent <= 0) delete s.spent;
  }
  // No rocks while he charges or reels, and none once he is beaten.
  if (goat && goat.mode !== 'ready') s.cool = Math.max(s.cool - dt, 0.9);
  else s.cool -= dt;
  if (s.cool <= 0) {
    if (s.stones.length < 30) s.stones.push({ x: route.west ? (goat ? 70 : 20) : goat ? 430 : 480, row: 4, dx: route.west ? 1 : -1 });
    const beat = s.beat ?? 0;
    s.cool = route.beat[beat] * (1 + 0.12 * kind);
    s.beat = (beat + 1) % route.beat.length;
  }

  // Check the whole path of a fast drag, not just its endpoint.
  let left = s.x, right = s.x;
  const move = (dx: number) => {
    s.x = Math.max(14, Math.min(486, s.x + dx));
    left = Math.min(left, s.x);
    right = Math.max(right, s.x);
  };
  if (!s.steps && !s.riding) {
    for (const dx of dragX ?? []) move(dx);
    move(((held.right ? 1 : 0) - (held.left ? 1 : 0)) * WALK * dt);
    if (route.wind) {
      const gust = windAt(s.clock);
      if (gust.phase === 'gust') move(gust.dir * (80 - 15 * kind) * (s.jump ? 1.6 : 1) * dt);
    }
    if (!s.jump && pressed.a) s.jump = 0.001;
    if (s.jump) {
      s.jump += dt * JUMP;
      if (s.jump >= 1) s.jump = 0;
    }
  }
  // Take a detour before committing to a ladder: lamps hang above walking height.
  if (s.jump && (s.row === 1 || s.row === 3)) {
    const slot = (s.row - 1) / 2,
      bit = 1 << slot,
      x = route.lamps[slot];
    if (!((s.lanterns ?? 0) & bit) && Math.abs(x - s.x) < 22 && floors[s.row] - height(s) > 35) {
      s.lanterns = (s.lanterns ?? 0) | bit;
      s.score = Math.min(ceiling(s), s.score + 100);
    }
  }

  const lift = route.lifts?.includes(s.row) ? route.gold[s.row] : undefined;
  const arrive = () => {
    s.steps = 0;
    s.row++;
    // The lower part scores nothing, so a best from the shorter climb still compares.
    if (!s.low) s.score = Math.min(ceiling(s), s.score + 25);
  };
  const climbing = (held.up || rise) && !s.jump && s.row < 4 && !s.hammer;
  if (s.riding) {
    const phase = liftPhase(s, s.row);
    s.steps = liftAt(phase);
    if (phase >= LIFT.top) {
      delete s.riding;
      arrive();
    }
  } else if (climbing && lift && !s.steps && Math.abs(s.x - lift) < 25 && liftPhase(s, s.row) < LIFT.up) {
    s.x = lift;
    s.riding = true;
  } else if (climbing) {
    const fork = route.ropes[s.row];
    // Someone saved part way up what is now a lift shaft may finish the climb.
    const gold = lift && !s.steps ? 0 : route.gold[s.row];
    const rail = [gold, fork].find((x) => x && Math.abs(s.x - x) < 25);
    if (rail) {
      s.x = rail;
      s.steps += rise ? (rise / 113) * (rail === fork ? 1.32 / 1.95 : 1) : dt * (rail === fork ? 1.32 : 1.95);
      if (s.steps >= 1) arrive();
    }
  }

  const standing = !s.jump && !s.steps && !s.riding;
  // A lift coming down squashes whoever waits underneath. A kinder peak leaves this out.
  if (standing && kind < 2 && route.lifts?.includes(s.row) && Math.abs(s.x - route.gold[s.row]) < 18) {
    const phase = liftPhase(s, s.row);
    if (phase > LIFT.down && liftAt(phase) < 0.3) {
      if (hurt(s)) return;
      s.x = route.gold[s.row] + (s.x < route.gold[s.row] ? -30 : 30); // the shield shoves you clear
    }
  }

  if (route.planks) {
    s.cracks ??= route.planks.map(() => 0);
    for (const [i, plank] of route.planks.entries()) {
      const on = standing && s.row === plank.row && right > plank.x - 24 && left < plank.x + 24;
      if (on && broken(s, i)) return void hurt(s, true);
      if (s.cracks[i] > 0 || (on && Math.abs(s.x - plank.x) < 24)) {
        s.cracks[i] += dt;
        if (s.cracks[i] >= mendAfter(s)) s.cracks[i] = 0;
      }
    }
  }

  // The hammer is picked up by walking into it.
  const hang = goat ? (goat.mode === 'beaten' ? undefined : { row: 4, x: 250 }) : route.hammer;
  if (hang && !s.hammer && !s.spent && standing && s.row === hang.row && right > hang.x - 22 && left < hang.x + 22)
    s.hammer = hammerTime(s);

  if (goat && meet(s, goat, left, right)) return;

  if (route.owls) {
    owlStep(s, dt);
    const owl = s.owl!;
    if (owl.t >= OWL_TELL) {
      const at = owlAt(owl);
      // It dives from high above: only the bridge under its mark is in danger.
      if (Math.abs(height(s) - floors[owl.row]!) < 60 && Math.abs(at.x - s.x) < (s.hammer ? 34 : 22) && Math.abs(at.y - (height(s) - 18)) < (s.hammer ? 36 : 24)) {
        if (!s.hammer && hurt(s)) return;
        owl.t = -(4.5 + kind);
      }
    }
  }

  const speed = route.speed * (1 - 0.08 * kind);
  for (const stone of s.stones) {
    stone.x += stone.dx * speed * dt;
    if (stone.x < 0 || stone.x > 500) {
      stone.row--;
      stone.dx *= -1;
      stone.x = Math.min(500, Math.max(0, stone.x));
    }
    const crossed = dragX?.length && stone.x >= left - 23 && stone.x <= right + 23;
    if (stone.row >= 0 && (crossed || Math.abs(stone.x - s.x) < 23) && Math.abs(floors[stone.row] - height(s)) < 24) {
      if (!s.hammer && hurt(s)) return;
      stone.row = -1; // smashed, or stopped by the shield
    }
  }
  s.stones = s.stones.filter((b) => b.row >= 0);
  // The ladder that ends a lower part answers a drag up, like any other; walking past it does too.
  const climbsOn = !!s.low && (held.up || !!rise) && !s.jump && Math.abs(s.x - (route.west ? 80 : 420)) < 25;
  if (s.row === 4 && (climbsOn || (route.west ? s.x <= 70 : s.x >= 430)) && (!goat || goat.mode === 'beaten')) {
    if (s.low) {
      s.low = false; // on to the upper part, with the same ropes
      return void retry(s);
    }
    s.score = Math.min(ceiling(s), s.score + 500);
    if (Number(!!((s.lanterns ?? 0) & 1)) + Number(!!((s.lanterns ?? 0) & 2)) === 2) s.medals = (s.medals ?? 0) | (1 << (s.level - 1));
    if (s.falls?.[s.level - 1]) s.falls[s.level - 1] = 0;
    if (s.level === total(s)) s.finished = true;
    else {
      s.level++;
      s.reached = Math.max(s.reached ?? 1, s.level);
      s.lanterns = 0;
      delete s.goat;
      begin(s);
      retry(s);
    }
  }
}

/** Everything that moves or threatens, in the field's own units (500 by 620). The painter needs nothing else. */
export function scene(s: Hike) {
  const route = sites(s),
    west = !!route.west,
    goat = route.goat ? (s.goat ?? { hp: goatHealth(s), x: goatHome(s), mode: 'ready' as const, t: route.goat.wait }) : null;
  // A throw is coming: he hoists the rock for the last 0.8 s.
  const windup = s.cool < 0.8 && (!goat || goat.mode === 'ready');
  const owl = route.owls && s.owl && s.owl.t >= 0 ? s.owl : null;
  const pick = goat ? (goat.mode === 'beaten' ? undefined : { row: 4, x: 250 }) : route.hammer;
  return {
    ease: ease(s),
    goat: {
      fight: !!goat,
      x: goat ? goat.x : west ? 20 : 480,
      y: floors[4],
      facing: goat?.mode === 'back' ? (west ? -1 : 1) : west ? 1 : -1,
      pose: !goat || goat.mode === 'ready' ? (windup ? ('windup' as const) : ('idle' as const)) : goat.mode,
      // 0 to 1 through a tell or a daze, for poses that build.
      progress:
        goat?.mode === 'tell' ? Math.max(0, 1 - goat.t / (route.goat!.tell + 0.2 * ease(s)))
        : goat?.mode === 'dizzy' ? Math.max(0, 1 - goat.t / 1.6)
        : windup ? 1 - Math.max(0, s.cool) / 0.8
        : 0,
      hp: goat?.hp ?? 0,
      max: goatHealth(s),
    },
    planks: (route.planks ?? []).map((plank, i) => {
      const t = s.cracks?.[i] ?? 0;
      return {
        x: plank.x,
        y: floors[plank.row],
        width: 48,
        state: !t ? ('sound' as const) : broken(s, i) ? ('broken' as const) : ('cracking' as const),
        // through the crack, or through the time it stays open
        progress: !t ? 0 : broken(s, i) ? (t - crackAfter(s)) / (mendAfter(s) - crackAfter(s)) : t / crackAfter(s),
      };
    }),
    lifts: (route.lifts ?? []).map((row) => {
      const phase = liftPhase(s, row),
        at = liftAt(phase);
      return {
        x: route.gold[row],
        y: floors[row] - at * 113, // the platform's walking surface
        bottom: floors[row],
        top: floors[row + 1],
        state: phase < LIFT.up ? ('waiting' as const) : phase < LIFT.top ? ('rising' as const) : phase < LIFT.down ? ('top' as const) : ('falling' as const),
        leaves: phase < LIFT.up ? LIFT.up - phase : 0, // seconds left to step on
        ridden: !!s.riding && s.row === row,
      };
    }),
    owl: owl && {
      phase: owl.t < OWL_TELL ? ('tell' as const) : ('dive' as const),
      progress: owl.t < OWL_TELL ? owl.t / OWL_TELL : owlAt(owl).p,
      x: owlAt(owl).x,
      y: owlAt(owl).y,
      dir: owl.dir,
      target: { x: owl.x, y: floors[owl.row] },
    },
    wind: route.wind ? windAt(s.clock) : null,
    hammer: {
      pickup: pick && !s.hammer && !s.spent ? { x: pick.x, y: floors[pick.row] } : null,
      left: s.hammer ?? 0,
      full: hammerTime(s),
    },
  };
}

const between = (n: number, a: number, b: number) => Number.isFinite(n) && n >= a && n <= b;
const whole = (n: number, a: number, b: number) => Number.isInteger(n) && between(n, a, b);
const optional = <T>(x: T | undefined, ok: (x: T) => unknown) => x === undefined || !!ok(x);

export function valid(x: unknown) {
  const s = x as Hike;
  if (
    !s ||
    !whole(s.row, 0, 4) ||
    !between(s.x, 14, 486) ||
    !between(s.steps, 0, 1) ||
    (s.steps && s.row >= 4) ||
    !between(s.jump, 0, 1) ||
    !(s.traverse === undefined || s.traverse === true) ||
    !(s.v === undefined || (s.v === 2 && s.traverse)) ||
    !whole(s.level, 1, total(s)) ||
    !whole(s.hp, 0, 4) ||
    !(s.low === undefined || s.low === false || (s.low === true && s.level > 1 && !s.finished)) ||
    (s.low !== undefined && s.level < 2) ||
    typeof s.finished !== 'boolean'
  )
    return false;
  const route = sites(s),
    from = s.from ?? 1;
  return (
    (!s.traverse || !s.finished || (s.level === total(s) && s.row === 4 && s.hp > 0 && s.x >= 430 && (!s.v || s.goat?.hp === 0))) &&
    optional(s.from, (n) => whole(n, 1, s.level)) &&
    optional(s.reached, (n) => whole(n, s.level, routes.length)) &&
    optional(s.falls, (f) => Array.isArray(f) && f.length <= routes.length && f.every((n) => whole(n, 0, 99))) &&
    optional(s.lanterns, (n) => [0, 1, 2, 3, 7].includes(n)) &&
    // No gold badges for peaks this hike skipped.
    optional(s.medals, (n) => whole(n, 0, allLamps(s)) && !(n & ((1 << (from - 1)) - 1))) &&
    optional(s.beat, (n) => whole(n, 0, route.beat.length - 1)) &&
    between(s.clock, 0, 1e6) &&
    between(s.cool, -1, 5) &&
    between(s.score, 0, ceiling(s)) &&
    optional(s.hammer, (n) => between(n, 0, HAMMER + 3) && (route.hammer || route.goat)) &&
    optional(s.spent, (n) => n === -1 || between(n, 0, 3)) &&
    optional(s.cracks, (c) => Array.isArray(c) && c.length === route.planks?.length && c.every((n) => between(n, 0, 8))) &&
    optional(s.owl, (o) => route.owls && o && between(o.t, -8, OWL_TELL + OWL_DIVE) && between(o.x, 14, 486) && whole(o.row, 0, 4) && Math.abs(o.dir) === 1) &&
    optional(s.riding, (r) => r === true && route.lifts?.includes(s.row)) &&
    optional(s.goat, (g) => route.goat && g && whole(g.hp, 0, route.goat.hp) && (g.hp === 0) === (g.mode === 'beaten') && goatModes.includes(g.mode) && between(g.x, 45, 455) && between(g.t, -1, 5)) &&
    Array.isArray(s.stones) &&
    s.stones.length <= 30 &&
    s.stones.every((b) => b && whole(b.row, 0, 4) && between(b.x, -20, 520) && Math.abs(b.dx) === 1)
  );
}
