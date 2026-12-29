import type { Input } from '../contract';
import { CHASE, type Drift, grovesToShield, HEAD_START, type Lane, moves, type Obstacle, type Pace, PLACE, placeAt, type PlaceId, type Row, type Run } from './model';
import { bank, defaults, firstMissions, fresh, items, MAX_BOOSTS, mission, owns, spent, tally } from './shop';

interface Course extends Run {
  air: number; // seconds left in the jump; height alone loses the direction on reload
  ridgeEmbers: number;
}

const sight = 65, firstFork = 100, section = 150;
const blink = 0.45;
const lanes: Lane[] = [-1, 0, 1];
// Metres per second at the start and at the cap, by pace. Each run gains 1 m/s every 100 m.
const starts = [14, 17, 20], caps = [30, 34, 38];
const speed = (pace: Pace, metres: number) => Math.min(caps[pace], starts[pace] + metres / 100);
// Shares of the 0.65 s jump and 0.55 s slide. Faster paces are quicker on their feet,
// short enough that one move is over before the next gate 20 m on needs its tap.
const quick = (pace: Pace) => [0.8, 0.68, 0.58][pace];
const flight = (pace: Pace, q = quick(pace)) => 0.65 * q;
const duck = (pace: Pace, q = quick(pace)) => 0.55 * q;
// Saves from before the speeds were raised, twice over: how fast they ran and how quick they were.
const earlier = [
  { speed: (p: Pace, m: number) => Math.min(24 + 3 * p, 12 + p + m / 100), quick: (p: Pace) => 24 / (24 + 3 * p) },
  { speed: (p: Pace, m: number) => Math.min(18 + 3 * p, 10 + p + m / 100), quick: () => 1 },
];
const savedBy = (s: Run) => earlier.find(e => s.speed === e.speed(s.pace, s.distance));
const forksAt = (metres: number) => Math.floor((metres - firstFork) / section) + 1;
// A head start is not a run of your own: the stamps count only what was covered.
const goals = (s: Run) => (s.distance - s.from >= 500 ? 1 : 0) | (s.embers >= 50 ? 2 : 0) |
  (s.forks - forksAt(s.from) >= 3 ? 4 : 0);
const height = (air: number, total: number) => 4 * (air / total) * (1 - air / total);
const nearest = (x: number): Lane => x < -0.5 ? -1 : x > 0.5 ? 1 : 0;

// The course keeps one skeleton of gates, whose timing is proven at every pace. Past the
// first 500 m each place dresses them in its own obstacles and adds its own trick.
type Skin = Record<'log' | 'arch' | 'rock', Obstacle>;
const skins: Record<Exclude<PlaceId, 'gate'>, Skin> = {
  forest: { log: 'log', arch: 'arch', rock: 'rock' },
  mine: { log: 'gap', arch: 'brace', rock: 'cart' },
  river: { log: 'snag', arch: 'rope', rock: 'barrel' },
  roofs: { log: 'roofgap', arch: 'washing', rock: 'chimney' },
  dusk: { log: 'nest', arch: 'owl', rock: 'stump' },
  crumble: { log: 'crack', arch: 'beam', rock: 'rubble' },
};
const golden = ['mine', 'river', 'roofs', 'dusk', 'crumble'] as const;
function hash(seed: number, at: number) {
  let n = Math.imul(seed ^ Math.imul(at, 0x2545f491), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
}
// The Ember gate borrows from every place, one gate at a time.
function flavour(seed: number, at: number) {
  const { id } = placeAt(at);
  return id === 'gate' ? golden[hash(seed, at) % golden.length]! : id;
}

function dress(seed: number, at: number, lanes: Row['lanes']): Pick<Row, 'lanes' | 'drift'> {
  const place = flavour(seed, at), skin = skins[place];
  const wall = lanes[0] === lanes[1] && lanes[1] === lanes[2];
  const dressed = lanes.map((k) => {
    // A roof gap always spans the roof, so a single lane gets a line to duck instead.
    if (place === 'roofs' && k === 'log' && !wall) return skin.arch;
    return k === 'log' || k === 'arch' || k === 'rock' ? skin[k] : k;
  }) as Row['lanes'];
  let drift: Drift | undefined;
  if (place === 'river' && !wall) {
    // A barrel rolls out of the open lane into its place beside it.
    const open = dressed.indexOf('clear');
    const to = [open - 1, open + 1].find((i) => dressed[i] === 'barrel');
    if (open >= 0 && to !== undefined) drift = { from: (open - 1) as Lane, to: (to - 1) as Lane };
  }
  if (place === 'dusk' && !wall) {
    const to = dressed.indexOf('owl');
    if (to >= 0) {
      const from = to === 1 ? (hash(seed, at) & 1) * 2 : 1;
      drift = { from: (from - 1) as Lane, to: (to - 1) as Lane };
    }
  }
  return drift ? { lanes: dressed, drift } : { lanes: dressed };
}

// Address randomness by fork, not frame. Both roads share their first 65 m so a
// choice never moves a hazard or changes a pickup already in the sight line.
function windowAhead(s: Run) {
  const rows: Row[] = [], trail: Run['trail'] = [];
  const end = s.distance + sight;
  let last = 0, from: Lane = 0;
  function gate(at: number, pattern: Row['lanes'] | null, to: Lane, fork = false) {
    if (at > s.distance || (at === s.distance && s.crash)) {
      // `calm` clears the road just ahead of a head start or a save from an earlier course.
      if (pattern && at <= end && (fork || at < PLACE || at >= s.calm)) {
        rows.push(fork || !s.era || at < PLACE ? { at, lanes: pattern, fork } : { at, ...dress(s.seed, at, pattern), fork });
      }
      // One bead every five metres, bending towards a suggested passage.
      // Fan out before the sign so the trail never chooses a road for you.
      const start = Math.max(last + 5, Math.floor(s.distance / 5) * 5 + 5);
      for (let m = start; m <= Math.min(at, end); m += 5) {
        if (fork) {
          for (const lane of lanes) trail.push({ at: m, lane });
        } else {
          const lane = nearest(from + (to - from) * (m - last) / (at - last));
          trail.push({ at: m, lane });
        }
      }
    }
    last = at;
    from = to;
  }
  if (!s.forks) {
    gate(55, ['log', 'log', 'log'], 0);
    gate(80, ['arch', 'arch', 'arch'], 0);
    gate(firstFork, ['clear', 'clear', 'clear'], 0, true);
  } else {
    last = firstFork + (s.forks - 1) * section;
  }
  if (s.forks) stretch(s, last, s.forks, gate);
  if (end > last) stretch(s, last, s.forks + 1, gate);
  return { rows, trail };
}

function stretch(s: Run, base: number, index: number,
                 gate: (at: number, pattern: Row['lanes'] | null, to: Lane, fork?: boolean) => void) {
  let bits = s.seed ^ Math.imul(index, 0x9e3779b1);
  function pick(n: number) {
    bits = Math.imul(bits ^ (bits >>> 16), 0x45d9f3b);
    return (bits >>> 0) % n;
  }
  function wall(offset: number, kind: Obstacle, lane: Lane = 0) {
    gate(base + offset, [kind, kind, kind], lane);
  }
  function pass(offset: number, lane: Lane) {
    const pattern: Row['lanes'] = ['rock', 'rock', 'rock'];
    pattern[lane + 1] = 'clear';
    gate(base + offset, pattern, lane);
  }
  // In the Crumbling heights an edge lane drops away for a stretch: go around it.
  function mix(offset: number, edge: Lane) {
    const pattern: Row['lanes'] = ['log', 'arch', 'clear'];
    if (index > 3 - s.pace) pattern[2] = 'rock';
    const turn = pick(3);
    for (let i = 0; i < turn; i++) pattern.push(pattern.shift()!);
    let to = lanes[(pick(2) + 3 - turn) % 3]!;
    const at = base + offset;
    if (!s.era || at < PLACE || flavour(s.seed, at) !== 'crumble') return gate(at, pattern, to);
    pattern[edge + 1] = 'fallen';
    if (to === edge) to = pattern[1] === 'rock' ? (-edge as Lane) : 0;
    gate(at, pattern, to);
    for (const step of [5, 10]) {
      const open: Row['lanes'] = ['clear', 'clear', 'clear'];
      open[edge + 1] = 'fallen';
      gate(at + step, open, to);
    }
  }

  // A forced detour, then a choice of tricks. At Gale's cap even the closest gates,
  // 20 m apart, give 20/38 s for its 0.38 s jump or two 1/6 s lane changes.
  const side = pick(2) ? 1 : -1;
  pass(25, side);
  mix(45, -side as Lane);
  gate(base + sight, null, side); // common trail waypoint before the roads diverge
  const jumpFirst = pick(2) === 0;
  const first = jumpFirst ? 'log' : 'arch', second = jumpFirst ? 'arch' : 'log';
  if (s.road === 'grove') {
    wall(75, first);
    wall(115, second);
  } else {
    wall(70, first, side);
    pass(90, side === 1 ? -1 : 1);
    wall(110, second);
    mix(130, side as Lane);
  }
  gate(base + section, ['clear', 'clear', 'clear'], 0, true);
}

type Belongings = Pick<Run, 'bank' | 'earned' | 'owned' | 'hero' | 'wake' | 'boosts' | 'missions'>;
// A save from before there was a bank keeps the embers it was carrying.
function belongings(s?: Run): Belongings {
  if (s && s.era !== undefined) {
    return { bank: s.bank, earned: s.earned, owned: [...s.owned], hero: s.hero, wake: s.wake, boosts: s.boosts,
      missions: s.missions.map((m) => ({ ...m })) };
  }
  const embers = s?.embers ?? 0;
  return { bank: embers, earned: embers, owned: [], hero: defaults.hero, wake: defaults.wake, boosts: 0, missions: firstMissions() };
}

/** `head` spends a head start. An unused one goes back in the pocket. */
export function startRun(pace: Pace = 0, previous?: Run, seed = Math.random() * 2 ** 32, head = false): Run {
  const kept = belongings(previous);
  if (previous && previous.from && fresh(previous)) kept.boosts++;
  const from = head && kept.boosts ? HEAD_START : 0;
  if (from) kept.boosts--;
  const s: Course = {
    pace, seed: seed >>> 0, distance: from, speed: speed(pace, from), x: 0, lane: 0,
    air: 0, jump: 0, slide: 0, road: 'grove', forks: Math.max(0, forksAt(from)), groves: 0, shield: false, spare: false,
    flash: 0, chase: 0, embers: 0, ridgeEmbers: 0, score: 0, best: previous ? [...previous.best] : [0, 0, 0],
    goals: previous?.goals ?? 0, crash: null, rows: [], trail: [], ...kept,
    era: 1, from, calm: from ? from + 40 : 0,
  };
  return Object.assign(s, windowAhead(s));
}

/** Choose or put back the head start, before the first step. */
export function setHeadStart(run: Run, on: boolean): boolean {
  if (!fresh(run) || !!run.from === on || (on && !run.boosts)) return false;
  Object.assign(run, startRun(run.pace, run, (run as Course).seed, on));
  return true;
}

// Saves from before shields came every third Grove did not count them. One taken is
// enough to explain a shield in hand, and leaves the next two Groves to earn another.
const grovesBefore = (s: Run) =>
  s.shield || (s.road === 'grove' && s.forks > Math.max(0, forksAt(s.from ?? 0))) ? 1 : 0;

// Bring a save from an earlier release up to date, keeping its place on the road and its
// point in a jump or slide. A run that had already crashed stays exactly as it ended.
export function upgrade(run: Run): void {
  const s = run as Course;
  s.groves ??= grovesBefore(s);
  if (s.era !== undefined) return;
  const old = savedBy(s);
  if (old && !s.crash) {
    const scale = quick(s.pace) / old.quick(s.pace);
    s.speed = speed(s.pace, s.distance);
    s.air = Math.min(flight(s.pace), s.air * scale);
    s.jump = height(s.air, flight(s.pace));
    s.slide = Math.min(duck(s.pace), s.slide * scale);
  }
  Object.assign(s, belongings(s), { era: s.crash ? 0 : 1, from: 0, calm: 0, spare: false, chase: 0 });
  if (s.crash) return;
  // The road past 500 m has changed: leave a clear second before its first new gate.
  if (s.distance + sight >= PLACE) s.calm = Math.ceil((s.distance + s.speed * 1.2) / 5) * 5;
  Object.assign(s, windowAhead(s));
}

// True when the runner came through untouched.
function hit(s: Course, row: Row): boolean {
  const lane = nearest(s.x);
  if (row.fork) {
    s.forks++;
    s.road = lane === -1 ? 'grove' : 'ridge';
    if (s.road === 'grove') {
      if (grovesToShield(s.groves) === 1) {
        s.shield = true;
        s.spare = owns(s, 'plate');
      }
      s.groves++;
    }
    return true;
  }
  const obstacle = row.lanes[lane + 1]!;
  const move = moves[obstacle];
  if (move === 'none' || (move === 'jump' && s.jump >= 0.35) || (move === 'slide' && s.slide > 0)) return true;
  if (s.flash) return false;
  // A stumble into a fallen lane scrambles back onto the middle of the road.
  if (obstacle === 'fallen') s.lane = 0;
  if (s.spare) s.spare = false;
  else if (s.shield) s.shield = false;
  else if (s.era && !s.chase) s.chase = CHASE;
  else {
    s.crash = obstacle;
    s.distance = row.at;
    return false;
  }
  s.flash = blink;
  return false;
}

// What a clean pass through a gate counts for in the missions.
function deeds(s: Course, row: Row) {
  if (row.fork) {
    tally(s, 'fork');
    if (s.road === 'grove') tally(s, 'grove');
    return;
  }
  const move = moves[row.lanes[nearest(s.x) + 1]!];
  if (move === 'jump' || move === 'slide') tally(s, move);
  // The later rows of a fallen stretch are the same obstacle.
  const stretch = row.lanes.includes('fallen') && row.lanes.filter((k) => k === 'clear').length === 2;
  if (!stretch && row.lanes.some((k) => moves[k] === 'around')) tally(s, 'around');
}

export function advance(run: Run, input: Input, dt: number): void {
  const s = run as Course;
  if (s.crash) return;
  upgrade(s);
  const { left, right, up, a, down } = input.pressed;
  // Steer the destination, not the sprite. A second tap queues the far lane.
  if (left && s.lane > -1) s.lane--;
  if (right && s.lane < 1) s.lane++;
  s.x += Math.max(-6 * dt, Math.min(6 * dt, s.lane - s.x));
  if (!s.air && !s.slide) {
    if (up || a) s.air = flight(s.pace);
    else if (down) s.slide = duck(s.pace);
  }
  s.air = Math.max(0, s.air - dt);
  s.jump = height(s.air, flight(s.pace));
  s.slide = Math.max(0, s.slide - dt);
  s.flash = Math.max(0, s.flash - dt);
  s.chase = Math.max(0, s.chase - dt);

  const before = s.distance;
  s.distance += s.speed * dt;
  // The cabinet steps at 60 Hz (<= 0.7 m). Resolve each crossed mark once,
  // including a bead on a sign at the *outgoing* road's rate.
  if (Math.floor(before / 5) !== Math.floor(s.distance / 5)) {
    const mine = nearest(s.x);
    const due = s.trail.filter(e => e.at <= s.distance);
    if (due.some(e => e.lane === mine) || (owns(s, 'magnet') && due.some(e => Math.abs(e.lane - mine) === 1))) {
      s.embers++;
      bank(s, s.road === 'ridge' ? 2 : 1);
      tally(s, 'ember');
      if (s.road === 'ridge') {
        s.ridgeEmbers++;
        tally(s, 'ridge');
      }
    }
    const row = s.rows[0];
    if (row && row.at <= s.distance && hit(s, row)) deeds(s, row);
    if (!s.crash) {
      tally(s, 'metre', 5);
      if (Math.floor(before / PLACE) !== Math.floor(s.distance / PLACE)) tally(s, 'place');
    }
    Object.assign(s, windowAhead(s));
  }
  s.speed = speed(s.pace, s.distance);
  s.score = Math.floor(s.distance) - s.from + 10 * (s.embers + s.ridgeEmbers);
  s.best[s.pace] = Math.max(s.best[s.pace], s.score);
  s.goals |= goals(s);
}

function integer(n: unknown, max: number): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max;
}

// Reject extra payload as well as missing fields on the untrusted JSON path.
function sameShape(raw: unknown, keys: string[]): boolean {
  return !!raw && typeof raw === 'object' && !Array.isArray(raw) &&
    Object.keys(raw).length === keys.length && keys.every(k => Object.hasOwn(raw, k));
}
// Equal as JSON, whatever the order of the keys.
function same(raw: unknown, sample: unknown): boolean {
  if (!sample || typeof sample !== 'object') return raw === sample;
  if (Array.isArray(sample))
    return Array.isArray(raw) && raw.length === sample.length && sample.every((v, i) => same(raw[i], v));
  return sameShape(raw, Object.keys(sample)) &&
    Object.entries(sample).every(([k, v]) => same((raw as Record<string, unknown>)[k], v));
}

function validBelongings(s: Course): boolean {
  if (!integer(s.bank, 1e9) || !integer(s.earned, 1e9) || !integer(s.boosts, MAX_BOOSTS) || !Array.isArray(s.owned)) return false;
  // Once each, in shop order. A head start is counted, never owned.
  const listed = items.map((i) => i.id).filter((id) => id !== 'start' && s.owned.includes(id));
  if (!same(s.owned, listed)) return false;
  for (const kind of ['hero', 'wake'] as const)
    if (s[kind] !== defaults[kind] && !items.some((i) => i.id === s[kind] && i.kind === kind && owns(s, i.id))) return false;
  if (!Array.isArray(s.missions) || s.missions.length !== 3 ||
      !s.missions.every((m) => sameShape(m, ['n', 'done']) && integer(m.n, 1e6) && integer(m.done, mission(m.n).need - 1)) ||
      new Set(s.missions.map((m) => m.n)).size !== 3) return false;
  // Every finished mission paid at least 15, and nothing was bought on credit.
  const finished = Math.max(...s.missions.map((m) => m.n)) - 2;
  return s.earned >= s.embers + 15 * finished && s.bank <= s.earned - spent(s);
}

const earlierKeys = ['pace', 'seed', 'distance', 'speed', 'x', 'lane', 'air', 'jump', 'slide', 'road', 'forks', 'shield',
  'flash', 'embers', 'ridgeEmbers', 'score', 'best', 'goals', 'crash', 'rows', 'trail'];
const keys = Object.keys(startRun(0, undefined, 0));
const uncounted = keys.filter((k) => k !== 'groves'); // 0.34 to 0.38

export function validRun(raw: unknown): raw is Run {
  const counted = sameShape(raw, keys);
  const current = counted || sameShape(raw, uncounted);
  if (!current && !sameShape(raw, earlierKeys)) return false;
  // A save from before the places is read as it was written, on the course it ran.
  const filled = (current ? raw : { ...(raw as object), ...belongings(raw as Run), era: 0, from: 0, calm: 0, spare: false, chase: 0 }) as Course;
  const s = counted ? filled : { ...filled, groves: grovesBefore(filled) };
  if (!integer(s.pace, 2) || !integer(s.seed, 0xffffffff) || !Number.isFinite(s.distance) ||
      s.distance < 0 || s.distance > 1e9 ||
      !Number.isFinite(s.x) || Math.abs(s.x) > 1 || !lanes.includes(s.lane)) return false;
  if ((s.era !== 0 && s.era !== 1) || (s.from !== 0 && s.from !== HEAD_START) || s.distance < s.from ||
      !integer(s.calm, s.distance + sight) || s.calm % 5 ||
      (current && !s.era && (s.crash === null || s.from || s.calm || s.chase))) return false;
  const old = s.era ? undefined : savedBy(s);
  if (!old && s.speed !== speed(s.pace, s.distance)) return false;
  const q = old ? old.quick(s.pace) : quick(s.pace);
  if (!Number.isFinite(s.air) || s.air < 0 || s.air > flight(s.pace, q) || s.jump !== height(s.air, flight(s.pace, q)) ||
      !Number.isFinite(s.slide) || s.slide < 0 || s.slide > duck(s.pace, q) || (s.slide && s.air) ||
      !Number.isFinite(s.flash) || s.flash < 0 || s.flash > blink ||
      !Number.isFinite(s.chase) || s.chase < 0 || s.chase > CHASE || (s.chase && s.distance === s.from)) return false;
  const forks = forksAt(s.distance);
  const signed = firstFork + (forks - 1) * section;
  const sinceSign = s.distance - signed;
  const grove = s.road === 'grove';
  const passed = Math.max(0, forks - Math.max(0, forksAt(s.from))); // forks run through
  if (!integer(s.groves, passed) || (grove && passed && !s.groves) || (s.shield && !s.groves)) return false;
  // The last Grove gave a shield, and nothing stands close enough behind its sign to have taken it.
  const fresh25 = grove && passed && grovesToShield(s.groves - 1) === 1 && sinceSign < 25;
  if (s.forks !== forks || (!grove && s.road !== 'ridge') || typeof s.shield !== 'boolean' || typeof s.spare !== 'boolean' ||
      (!forks && (s.shield || !grove)) ||
      (!s.shield && fresh25) || (forks === 1 && !grove && s.shield)) return false;

  const pickups = Math.floor((s.distance - s.from) / 5);
  const onRoad = forks ? Math.min(pickups, Math.floor(sinceSign / 5)) : 0;
  if (!integer(s.embers, pickups) || !integer(s.ridgeEmbers, s.embers) ||
      s.ridgeEmbers > Math.max(0, pickups - Math.max(0, firstFork - s.from) / 5 - (grove ? onRoad : 0)) ||
      (!grove && s.embers - s.ridgeEmbers > pickups - onRoad) ||
      s.score !== Math.floor(s.distance) - s.from + 10 * (s.embers + s.ridgeEmbers) ||
      !Array.isArray(s.best) || s.best.length !== 3 || ![0, 1, 2].every(i => integer(s.best[i], 5e9)) ||
      s.best[s.pace]! < s.score || !integer(s.goals, 7) || (s.goals & goals(s)) !== goals(s)) return false;
  if (!validBelongings(s) || (s.spare && (!s.shield || !owns(s, 'plate')))) return false;

  // Reconstruct at most one section, never replay a run or trust saved gates.
  const { rows, trail } = windowAhead(s);
  if (!same(s.rows, rows) || !same(s.trail, trail)) return false;
  if (s.crash !== null) {
    if (s.shield || s.flash || (s.era && !s.chase) || rows[0]?.at !== s.distance || rows[0].fork) return false;
    const actual = { ...s, crash: null } as Course;
    hit(actual, rows[0]);
    if (!actual.crash || s.crash !== actual.crash) return false;
  }
  return true;
}
