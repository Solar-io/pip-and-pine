import type { Cabinet, Game, Input, Outlook } from '../contract';
import { dusk, sow } from '../surround';
import {
  advance,
  arrows,
  box,
  bursts,
  eyes,
  fields,
  gleam,
  gold,
  int,
  ivory,
  line,
  mint,
  num,
  orange,
  oval,
  pine,
  poly,
  pop,
  scene,
  type Scene,
} from './kit';
import { direction } from './grid';
import { camps, crossings, oldCrossings, places, type Friend, type Lane, type Place, type Row } from './brook-places';
import * as art from './brook-art';

// Twelve 40px rows. Speeds are in pixels/sec. A hop can land between grid columns
// after a ride; never snap that fractional offset away over water.
const nests = [60, 220, 420];
const mod = (a: number, n: number) => ((a % n) + n) % n;
type Span = Pick<Outlook, 'left' | 'right'>;
const field: Span = { left: 0, right: 480 };
function traffic([speed, gap, offset]: Lane, time: number, factor: number, view = field) {
  const first = mod(time * speed * factor + offset, gap);
  if (view !== field) {
    // The same convoy, seen from further back. Only the scenery asks for this.
    const all: number[] = [];
    for (let a = first + gap * Math.floor((view.left - 90 - first) / gap); a < view.right + 90; a += gap) all.push(a);
    return all;
  }
  return [first - gap, first, first + gap, first + 2 * gap, first + 3 * gap];
}
type Hop = Scene & {
  course?: 2 | 3; // 2: three crossings in turn. 3: places, friends and hazards.
  level?: number;
  remaining?: number; // Fixed 60 Hz ticks, not wall time.
  row: number;
  x: number;
  dir: number;
  queue: number | number[];
  leap: number;
  wait: number;
  lives: number;
  mail: number;
  camp?: number;
  // Course 3 only, from here down.
  got?: number; // friends met on this letter, one bit each
  spike?: number; // the hedgehog is with you
  otter?: number;
  safe?: number; // seconds the hedgehog still shields you
  halt?: number; // seconds the badger still holds the road
  calm?: number; // seconds the beaver still holds the rafts
  lagR?: number; // road and river time spent standing still
  lagW?: number;
  dizzy?: number; // a goose has honked at you
  baa?: number; // a sheep is in the way
  late?: number; // seconds "Out of time" still shows
};
const extras = 'got spike otter safe halt calm lagR lagW dizzy baa';
const fresh = () => ({ got: 0, spike: 0, otter: 0, safe: 0, halt: 0, calm: 0, lagR: 0, lagW: 0, dizzy: 0, baa: 0 });
const home = () => ({ row: 11, x: 220, dir: 0, queue: [] as number[], leap: 0, wait: 0 });
const arrow = (k: number) => [1, -1, 13, -13].includes(k);
// Old routes stored just one pending direction (0 when empty).
const buffered = (q: Hop['queue']) => (Array.isArray(q) ? q.length <= 3 && q.every(arrow) : q === 0 || arrow(q));
const starts = (s: Hop) => s.x - (s.leap && Math.abs(s.dir) === 1 ? s.dir * s.leap * 40 : 0);
const altitude = (s: Hop) =>
  20 + 40 * s.row + (s.leap && Math.abs(s.dir) === 13 ? (-s.dir / 13) * s.leap * 40 : 0);
const delivered = (s: Hop) => nests.filter((_, i) => s.mail & (1 << i)).length;
// Accelerate all lanes together so raft riders and train/dive warnings stay in sync.
// Level five sets the ceiling. The next letter (or life) gets a fresh clock.
const rounds = [20, 16, 14, 13, 12];
const pace = (i: number) => 1 + i * 0.06;
const maxLevel = Math.floor(Number.MAX_SAFE_INTEGER / 3);
const rank = (level: number) => Math.min(rounds.length, level) - 1;
export const brookBudget = (level: number, n: number) => (rounds[rank(level)] - n) * 60;
// Which place this letter crosses. Level 1 and older saves change with each letter.
const journey = (s: Hop) => s.course === 3 && s.level! > 1 ? mod(s.level! - 2, places.length) : -1;
const quicken = (p: Place, i: number): Place => ({
  ...p,
  rows: p.rows.map((r, row): Row => {
    const [v, gap, x, width] = r.lane;
    return { ...r, lane: [v * pace(i), gap, x + (row % 2 ? 19 : -13) * i, width] };
  }),
});
const paced = rounds.map((_, i) => [...crossings, ...places].map((p) => quicken(p, i)));
/** The map under this state: what is painted, carried and collided with. */
export function brookPlace(s: Hop): Place {
  const j = journey(s),
    n = j < 0 ? Math.min(2, delivered(s)) : crossings.length + j;
  return s.level ? paced[rank(s.level)][n] : oldCrossings[n];
}
const clock = (s: Hop) => s.level ? s.time * pace(rank(s.level)) : s.time;
// Keep the difficulty ceiling but rotate through a range of safe opening phases.
const laneTime = (s: Hop) => s.level && s.level > rounds.length ? s.time + ((s.level - rounds.length) % 5) * 0.25 : s.time;
// Each miss makes a place kinder, until a finished level wins the life back: slower
// traffic, a longer clock, wider rafts and slimmer trucks.
const grace = (s: Hop) => s.course === 3 ? Math.min(2, Math.max(0, 3 - s.lives)) : 0;
// Keep the v1 multiplication order: (time × speed) × factor at an exact raft edge.
const factor = (s: Hop) => !s.level ? 1 + Math.min(2, delivered(s)) * 0.1 : 1 - grace(s) * 0.18;
/** A letter's clock in ticks, with the extra that follows a miss. */
export const brookLimit = (s: Hop) => brookBudget(s.level!, delivered(s)) + grace(s) * 7 * 60;
const robinTime = 8 * 60;
const moored = (row: Row, x: number) => !!row.piers?.some((a) => Math.abs(a - x) < 23);
// Milk floats drive 2.6 seconds and stand 1.4. A turning current runs four seconds each way.
const rounding = 4, driving = 2.6;
const stopping = (t: number) => mod(t, rounding) >= driving;
const ebbing = (t: number) => mod(t, 8) >= 4;
/** The moment a lane has reached: stop-and-go, turns, and time a friend has held. */
function laneClock(s: Hop, row: Row, t = laneTime(s)) {
  t -= (row.kind === 'water' ? s.lagW : s.lagR) ?? 0;
  if (row.stop) return Math.floor(t / rounding) * driving + Math.min(mod(t, rounding), driving);
  if (row.turn) return 4 - Math.abs(mod(t, 8) - 4);
  return t;
}
const held = (s: Hop, row: Row) => !!(row.kind === 'water' ? s.calm : s.halt);
// Where the animals are. Painted and collided from the same numbers.
function gooseAt(s: Hop, g: Place['geese'][number]) {
  const span = g.to - g.x,
    way = mod(s.time * g.speed, span * 2);
  return { row: g.row, x: g.x + (way < span ? way : span * 2 - way), face: way < span ? 1 : -1 };
}
function sheepAt(s: Hop, p: Place['sheep'][number]) {
  const t = mod(s.time, p.rest * 2),
    walk = Math.min(1, mod(t, p.rest) / 0.7),
    [from, to] = t < p.rest ? [p.to, p.x] : [p.x, p.to];
  // Nobody has walked anywhere at the start of a level.
  const x = s.time < p.rest ? p.x : from + (to - from) * walk;
  return { row: p.row, x, face: to > from ? 1 : -1, walking: s.time >= p.rest && walk < 1 };
}
/** A trout rests, rings the water for a second, then leaps. */
function troutAt(s: Hop, t: Place['trout'][number]) {
  const phase = mod(s.time + t.at, 4.4);
  return phase < 2.8 ? 'rest' : phase < 3.8 ? 'warn' : 'leap';
}
/** What the speaker listens for. */
export function brookCues(s: Hop) {
  const p = brookPlace(s);
  return {
    met: s.course === 3 ? p.friends.filter((_, i) => s.got! & (1 << i)).map((f) => f.kind) : [],
    saved: s.safe ?? 0,
    carried: s.otter ?? 0,
    dizzy: s.dizzy ?? 0,
    baa: s.baa ?? 0,
    trout: p.trout.some((t) => troutAt(s, t) === 'leap'),
  };
}
// Train warning lasts over ten hops. A whole train spans the crossing during
// red; wait on the verge or use another lane to time the approach.
function signal(row: Row, time: number) {
  if (row.kind !== 'rail') return null;
  const phase = mod(time + row.siding!, 6);
  return phase < 2 || phase >= 4.9 ? 'clear' : phase < 4 ? 'warn' : 'train';
}
// An eddy in the last crossing submerges the middle rafts. The painted white
// rings and the simulation use exactly the same clock, including on resume.
function tide(row: Row, time: number) {
  if (!row.dive) return 'up';
  const phase = mod(time, 5);
  return phase < 3 || phase >= 4.7 ? 'up' : phase < 4 ? 'warn' : 'down';
}
/** At home on a place's first letter, before the first hop. */
const reading = (s: Hop) => !!brookPlace(s).news && s.mail === 0 && s.row === 11 && s.dir === 0;
function fail(s: Hop, hot: boolean) {
  pop(s, s.x, 20 + s.row * 40, hot);
  s.lives--;
  const camp = s.camp;
  Object.assign(s, home(), { wait: 0.3, camp: 0 });
  if (s.course === 3) Object.assign(s, { got: 0, safe: 0, halt: 0, calm: 0, dizzy: 0, baa: 0 });
  if (s.level) s.remaining = s.lives ? brookLimit(s) : 0;
  if (camp) {
    s.row = 7;
    s.x = camp;
  }
}
// A bump with a wheel or a trout: a friend may take it for you.
function bumped(s: Hop) {
  if (s.safe) return;
  if (!s.spike) return fail(s, true);
  s.spike = 0;
  s.safe = 2.5;
  pop(s, s.x, 20 + s.row * 40);
}
function splash(s: Hop) {
  if (!s.otter) return fail(s, false);
  const rows = brookPlace(s).rows;
  // The next bank ahead, or back to the last one when the mailboxes come first.
  let row = s.row;
  while (row > 0 && rows[row].kind !== 'grass') row--;
  if (!row) for (row = s.row; rows[row].kind !== 'grass'; row++);
  pop(s, s.x, 20 + s.row * 40);
  Object.assign(s, { row, x: Math.max(20, Math.min(460, Math.round((s.x - 20) / 40) * 40 + 20)), leap: 0, dir: 0, queue: [], otter: 0, wait: 0.3 });
  pop(s, s.x, 20 + row * 40);
}
function meet(s: Hop, kind: Friend) {
  if (kind === 'robin') s.remaining = Math.min(brookLimit(s) + robinTime, s.remaining! + robinTime);
  else if (kind === 'hedgehog') s.spike = 1;
  else if (kind === 'otter') s.otter = 1;
  else if (kind === 'badger') s.halt = 4;
  else s.calm = 5;
}

type Pen = CanvasRenderingContext2D;
const routes = crossings.map((p) => p.name);
// A different print for each letter: a meadow in the sun, copper leaves and
// a mill sluice, then indigo water with lamp reflections and silver grasses.
const inks = [
  ['#85bf5e', '#b8db68', '#43855b', '#1a7395', '#299da6', '#454d5c', '#ffdd84'],
  ['#ce7641', '#f8b953', '#944239', '#18586d', '#23818c', '#573c4a', '#ffbb40'],
  ['#34375d', '#62629a', '#242743', '#142949', '#214166', '#29243f', '#8dd8ee'],
  // Blossom morning and a frosty dawn for the places further on.
  ['#7fbf86', '#c3e6a8', '#3f7f6b', '#236a8f', '#2f8fae', '#515a6e', '#ffd3df'],
  ['#8fb3b0', '#d3e8e2', '#557f85', '#1d5578', '#2a708f', '#4a4f68', '#fff1b8'],
];
function verge(c: Pen, b: number, n: number, camp: number, view = field) {
  const [leaf, light, shade] = inks[n],
    wide = view.right - view.left;
  box(c, view.left, b - 20, wide, 40, 0, leaf);
  box(c, view.left, b - 20, wide, 5, 0, light);
  box(c, view.left, b + 14, wide, 6, 0, shade);
  for (let i = Math.floor(view.left / 21); i * 21 < view.right + 21; i++) {
    const a = i * 21 + (b % 7) * 3;
    oval(c, a, b + 8, 9, 3, shade + '80');
    if (n === 1) {
      poly(
        c,
        i % 2 ? '#ffcb48' : '#ab3634',
        a - 9,
        b,
        a - 4,
        b - 1,
        a - 6,
        b - 6,
        a - 1,
        b - 3,
        a + 3,
        b - 11,
        a + 5,
        b - 5,
        a + 10,
        b - 6,
        a + 5,
        b + 4,
        a,
        b + 5,
      );
      line(c, '#823f38', 1, a - 3, b + 7, a + 3, b - 3);
    } else if (n === 2 && !(i % 4)) {
      oval(c, a, b, 18, 18, '#ffc65a24');
      box(c, a - 2, b - 6, 4, 19, 1, pine);
      box(c, a - 7, b - 9, 14, 16, 5, orange);
      box(c, a - 5, b - 8, 10, 13, 4, gold);
      box(c, a - 3, b - 7, 6, 11, 2, ivory);
      line(c, pine, 3, a - 6, b - 10, a + 6, b - 10);
    } else {
      for (const j of [-1, 1]) oval(c, a + j * 3, b + 3, 3, 7, shade, undefined, 0, j * 0.68);
      if (mod(i, 3) === 1) {
        for (let j = 0; j < 5; j++)
          oval(c, a + 4 * Math.sin(j * 1.26), b - 4 + 4 * Math.cos(j * 1.26), 3, 3, ivory);
        oval(c, a, b - 4, 2.5, 2.5, gold);
      }
    }
  }
  if (b === 300 && view === field)
    for (const a of camps) {
      oval(c, a, b + 9, 25, 7, '#11242e70');
      poly(c, pine, a - 24, b + 14, a - 9, b - 16, a + 10, b - 16, a + 24, b + 14);
      poly(c, camp === a ? mint : gold, a - 19, b + 11, a - 8, b - 13, a + 8, b - 13, a + 20, b + 11);
      poly(c, '#af4a39', a - 6, b - 13, a + 8, b - 13, a + 20, b + 11, a + 6, b + 11);
      poly(c, pine, a - 14, b + 11, a - 6, b - 7, a + 2, b + 11);
      line(c, pine, 2, a + 6, b - 10, a + 6, b - 22);
      poly(c, camp === a ? mint : ivory, a + 6, b - 22, a + 23, b - 18, a + 6, b - 13);
      if (camp === a) gleam(c, a + 19, b - 5, 8);
    }
}
function railway(c: Pen, way: number, b: number, time: number, light: NonNullable<ReturnType<typeof signal>>, view = field) {
  const { left, right } = view;
  box(c, left, b - 20, right - left, 40, 0, '#413746');
  for (let j = Math.floor(left / 16) * 16; j < right; j += 16) {
    box(c, j, b - 15, 9, 30, 2, '#865a42');
    if (light === 'warn') {
      poly(c, gold, j, b - 20, j + 8, b - 20, j + 2, b - 14, j - 6, b - 14);
      poly(c, gold, j, b + 14, j + 8, b + 14, j + 2, b + 20, j - 6, b + 20);
    }
  }
  for (const side of [-1, 1]) line(c, '#bcc6c2', 3, left, b + side * 9, right, b + side * 9);
  const color = light === 'warn' ? gold : light === 'train' ? orange : mint;
  if (light === 'warn') {
    for (const x of [64, 159, 254, 349, 444]) {
      poly(c, pine, x - 12, b + 11, x, b - 13, x + 12, b + 11);
      poly(c, gold, x - 9, b + 9, x, b - 10, x + 9, b + 9);
      line(c, pine, 2.5, x, b - 4, x, b + 2);
      oval(c, x, b + 6, 1.5, 1.5, pine);
    }
  }
  if (light === 'train')
    for (let i = Math.floor(left / 88) - 1; i * 88 < right + 88; i++) {
      const a = i * 88 + mod(way * time * 375, 88);
      box(c, a - 45, b - 14, 90, 32, 4, pine);
      box(c, a - 42, b - 16, 84, 31, 5, orange);
      box(c, a - 40, b - 13, 80, 25, 5, '#8e3635');
      box(c, a - 39, b - 7, 78, 14, 2, gold);
      for (let k = -30; k <= 30; k += 12) box(c, a + k - 4, b - 5, 8, 10, 2, '#284254');
      line(c, ivory, 2, a - 38, b - 12, a + 38, b - 12);
    }
  if (view === field) for (const a of [13, 467]) {
    box(c, a - 11, b - 17, 22, 33, 6, pine);
    oval(c, a, b - 6, 7, 7, color);
    if (light === 'clear') line(c, ivory, 3, a - 5, b + 10, a, b + 5, a + 5, b + 10);
    else {
      line(c, ivory, 3, a, b + 3, a, b + 7);
      oval(c, a, b + 11, 1.8, 1.8, ivory);
    }
  }
}
function ford(c: Pen, b: number, place: Place, row: Row, s: Hop, sign: number, view = field) {
  const phase = tide(row, clock(s));
  for (const a of traffic(row.lane, laneClock(s, row), factor(s), view)) {
    c.save();
    c.translate(a, b);
    c.scale(sign, 1);
    if (phase === 'down') {
      for (let j = -1; j <= 1; j++) oval(c, j * 31, 1, 17, 7, '#18283f41', '#abebf2', 1);
    } else {
      for (const j of [-1, 1]) line(c, '#bcf9e9', 2, -70, 17 * j, -55, 13 * j, -38, 14 * j);
      box(c, -58, -13, 116, 32, 11, '#0c384a');
      for (let j = -1; j <= 1; j++) {
        const y = j * 10;
        box(c, -58, y - 5, 116, 10, 5, '#713630');
        box(c, -57, y - 5, 114, 8, 4, place.ink === 2 ? '#b06759' : '#df9550');
        line(c, '#ffca77', 1.5, -49, y - 3, -9, y - 3, 6, y - 1, 29, y - 2);
        oval(c, 46, y - 1, 5, 3, '#824737');
        oval(c, 46, y - 1, 2, 1, gold);
      }
      for (const k of [-1, 1]) {
        box(c, k * 36 - 3, -15, 6, 30, 2, '#60342a');
        line(c, '#d27c41', 2, k * 36, -14, k * 36, 14);
      }
      oval(c, -21, -6, 6, 11, '#4b9c4e', pine, 1, 0.8);
      if (phase === 'warn') {
        line(c, ivory, 2, -55, -15, 55, -15, 55, 15, -55, 15, -55, -15);
        for (let j = -2; j <= 2; j++) oval(c, j * 20, (j % 2) * 6, 6, 6, '#a1dfff74', ivory, 2);
      }
    }
    c.restore();
  }
  if (view === field) for (const a of row.piers ?? []) {
    oval(c, a, b + 4, 26, 17, '#c1ebe3');
    box(c, a - 23, b - 15, 46, 33, 11, pine);
    box(c, a - 21, b - 14, 42, 28, 10, '#7ca09c');
    box(c, a - 20, b - 14, 39, 22, 9, '#d8d5b0');
    line(c, pine, 3, a - 7, b + 1, a, b - 6, a + 7, b + 1);
  }
}
function wagon(c: Pen, r: number, row: number, n: number, milk = false, lamp = false) {
  const paint = milk ? '#f3efe0' : n === 2 ? '#9763bc' : row % 2 ? orange : '#58b6bb';
  box(c, -r, -11, r * 2, 29, 7, '#141f3275');
  for (const j of [-1, 1]) for (const k of [-1, 1]) box(c, k * (r - 13) - 7, 13 * j - 4, 14, 8, 2, '#112134');
  box(c, -r, -13, r * 2, 26, 6, pine);
  box(c, -r + 1, -12, r * 2 - 2, 23, 5, paint);
  box(c, r - 24, -11, 11, 21, 3, '#174659');
  box(c, r - 22, -9, 7, 8, 2, '#85dbd4');
  box(c, r - 12, -9, 8, 17, 2, paint);
  line(c, ivory, 1.5, r - 11, -8, r - 6, -8);
  box(c, -r + 2, -11, 2 * r - 29, 22, 3, milk ? '#b9d7df' : row % 2 ? gold : ivory);
  if (milk) {
    // A float carries its bottles on its back, and lights an amber lamp while it stands.
    for (let x = -r + 8; x < r - 30; x += 10)
      for (const y of [-5, 5]) {
        oval(c, x, y, 3.6, 3.6, ivory, pine, 1);
        oval(c, x, y, 1.5, 1.5, orange);
      }
    oval(c, r - 18, 0, 5, 5, lamp ? gold : '#8a7a52', pine, 1.5);
    if (lamp) oval(c, r - 18, 0, 11, 11, '#ffc4534d');
    return;
  }
  for (const k of [-1, 1]) {
    oval(c, -11, k * 4, 5, 8, '#48916a', undefined, 0, k * 0.78);
    oval(c, r - 2, k * 8, 2, 4, ivory);
    poly(c, n === 2 ? '#ffe28060' : '#ffe28023', r, k * 8 - 2, r + 22, k * 8 - 6, r + 22, k * 8 + 6, r, k * 8 + 2);
  }
  for (let j = 0; j < row % 3; j++) box(c, -r + 5 + 6 * j, -10, 3, 20, 1, paint);
}
const classicRules = [
  'Tap an arrow to hop once or hold to keep hopping. Avoid delivery trucks. Grass is safe. Land on either striped tent halfway across to restart there once after a miss. Delivering resets your stop.',
  'Ride sideways on a wooden raft and hop before it drifts off the edge. Hop up from the top raft under an open gold envelope. A closed box will not accept a second letter. Water and collisions cost one of five lives.',
  'Clover Road has two highways. After one letter, Mill Crossing brings a railway and two fixed stone piers. Cross the tracks on green. Amber stripes warn you to clear the lane before the red express arrives.',
  'For the last letter, Lantern Run adds a second train and diving rafts in the middle channel. White bubbles warn of a dive. Wait on the steps or use the central stone to stay dry. Deliver to all three boxes in any order.',
];
const turnRules = [
  'Deliver to all three gold mailboxes in any order to start another level. Each letter has its own clock. Traffic speeds up and time gets shorter through level five. How far can you get on three lives?',
  'Tap to hop ahead, or swipe to hop any way. On a keyboard press an arrow to hop or hold it to repeat. Wait on grass for a gap. Land on a striped tent to restart there once after a miss. A miss or timeout costs one life and resets the clock. Delivering clears the tent.',
  'Ride the rafts sideways. Hop before the edge and hop up under an open envelope to deliver. After the first letter, watch for a train and two stone steps. Cross on green and clear the tracks on amber.',
  'The third letter adds another train and diving rafts. Bubbles warn of a dive. Wait on the steps or use the central stone to stay dry. Reach level three to earn a star.',
];
const rules = [
  'Deliver to all three gold mailboxes in any order to finish a level. Each letter has its own clock. You start with three lives and win one back with every level, up to three. On your last life the traffic slows and the clock is longer.',
  'Tap to hop ahead, or swipe to hop any way. On a keyboard press an arrow to hop or hold it to repeat. Wait on grass for a gap. Land on a striped tent to restart there once after a miss. A miss or timeout costs one life.',
  'Ride the rafts sideways and hop off before the edge. Cross the railway on green; amber means the red express is coming. White bubbles mean a raft is about to dive.',
  'Level 1 crosses Clover Road, Mill Crossing and Lantern Run. Then come twelve more places: Robin Meadow, Goose Green, Hedgehog Hollow, Muddy Mile, Otter Weir, Sheep Fold, Badger Crossing, Milk Round, Beaver Pool, Trout Rapids, Turning Tide and Harvest Festival. After that they come round again. Traffic speeds up through level five.',
  'Friends are waiting on the grass. Hop onto one to get its help, once for each letter. Robin gives eight more seconds. Hedgehog saves you from one bump. Otter saves you from one splash and carries you to a bank. Badger stops the road for four seconds. Beaver holds the rafts still for five.',
  'Watch out: a goose honks and you stand still for a moment. A sheep is in the way until it moves. Hops out of mud are slow. A milk float stops and starts. A trout leaps where the water rings. A turning current runs one way, then the other.',
  'Reach level three to earn a star.',
];
export const brook: Cabinet<Hop> & Pick<Game<Hop>, 'rulesFor'> = {
  id: 'brook',
  name: 'Brook Hop',
  modes: ['solo'],
  blurb: 'Deliver the post past rivers, roads and new friends.',
  minutes: '1–6 min',
  width: 480,
  height: 480,
  controls: arrows,
  hint: 'Hold arrows to hop · Tents save a crossing · Deliver to gold',
  pitch:
    'Carry the post across fifteen crossings. Meet a robin, an otter and a badger who lend a hand, and mind the goose, the sheep and the leaping trout.',
  rules,
  rulesFor: (s) => s.course === 3 ? rules : s.course ? turnRules : classicRules,
  initial: () => ({ ...home(), course: 3, level: 1, remaining: brookBudget(1, 0), time: 0, fx: [], lives: 3, mail: 0, camp: 0, ...fresh() }),
  valid(v) {
    const s = v as Hop;
    const modern = !!s && Object.hasOwn(s, 'camp');
    const tagged = !!s && Object.hasOwn(s, 'course');
    const placed = tagged && s.course === 3;
    if (!(
      fields(s, 'row x dir queue leap wait lives mail time fx' + (modern ? ' camp' : '') + (tagged ? ' course level remaining' : '') + (placed ? ' ' + extras : '') + (s && Object.hasOwn(s, 'late') ? ' late' : '')) &&
      (s.late === undefined || num(s.late, 0, 2)) &&
      (!modern ||
        s.camp === 0 ||
        (typeof s.camp === 'number' && camps.includes(s.camp) && s.mail !== 7 && s.lives > 0)) &&
      scene(s) &&
      int(s.row, 0, 11) &&
      num(s.x, 12, 468) &&
      (s.dir === 0 || arrow(s.dir)) &&
      buffered(s.queue) &&
      num(s.leap, 0, 1) &&
      num(s.wait, 0, 0.3) &&
      (!s.leap || (s.dir !== 0 && num(starts(s), 12, 468) && num(altitude(s), 20, 460))) &&
      int(s.lives, 0, tagged ? 3 : 5) &&
      int(s.mail, 0, tagged ? 6 : 7) &&
      (!tagged || (
        modern && (s.course === 2 || placed) && int(s.level, 1, maxLevel) &&
        (s.lives ? int(s.remaining, 1, brookLimit(s) + (placed ? robinTime : 0)) : s.remaining === 0)
      )) &&
      (s.row !== 0 ||
        (s.leap > 0 && s.dir === -13 && nests.some((a, i) => Math.abs(a - s.x) <= 23 && !(s.mail & (1 << i)))))
    )) return false;
    return !placed || (
      int(s.got, 0, (1 << brookPlace(s).friends.length) - 1) && int(s.spike, 0, 1) && int(s.otter, 0, 1) &&
      num(s.safe, 0, 2.5) && num(s.halt, 0, 4) && num(s.calm, 0, 5) &&
      num(s.lagR, 0, 86400) && num(s.lagW, 0, 86400) && num(s.dizzy, 0, 1.6) && num(s.baa, 0, 0.5)
    );
  },
  status(s) {
    const camp = s.camp ? ' · Camp' : '';
    const n = delivered(s);
    if (!s.level) return `${n}/3 · ${routes[Math.min(2, n)]} · ${s.lives} lives${camp}`;
    const title = `${s.level >= 3 ? '★ ' : ''}Level ${s.level}`;
    const seconds = Math.ceil(s.remaining! / 60);
    return `${title} · ${n}/3 · ${seconds}s · ${s.lives} ${s.lives === 1 ? 'life' : 'lives'}${camp}`;
  },
  result(s) {
    if (s.level) return s.lives ? null : `Level ${s.level} · ${(s.level - 1) * 3 + delivered(s)} delivered`;
    return s.mail === 7 ? 'Mail delivered!' : !s.lives ? 'End of the route' : null;
  },
  tick(s, input, dt) {
    if (brook.result(s)) return;
    advance(s, dt);
    const active = !s.wait;
    if (s.late !== undefined && (s.late -= dt) <= 0) delete s.late;
    hop(s, input, dt);
    // A new wait marks a delivery or a crash, so a stamp on the last frame
    // counts and a crash costs just one life. Paused cabinets never tick.
    // Whoever is still reading about something new has not set out.
    if (active && !s.wait && s.remaining && !reading(s)) {
      s.remaining--;
      if (!s.remaining) {
        fail(s, false);
        s.late = 2;
      }
    }
  },
  surround: {
    // Held upright, only still woods and meadow show. On its side the lanes run on.
    key: (s, v) => (v.left < 0 ? undefined : `${journey(s)}:${Math.min(2, delivered(s))}`),
    paint: country,
  },
  paint(c, s) {
    const place = brookPlace(s),
      n = place.ink,
      palette = inks[n];
    ribbon(c, s, field);
    // A row of little gabled postal cottages set into the top bank.
    for (const x of [12, 122, 163, 283, 326, 366, 471]) {
      oval(c, x, 23, 20, 16, pine);
      oval(c, x - 4, 15, 15, 14, palette[2]);
      oval(c, x - 8, 10, 10, 8, palette[1]);
      if (n === 2) {
        line(c, pine, 2, x, 6, x, 25);
        oval(c, x, 24, 5, 6, gold);
        gleam(c, x, 24, 4);
      }
    }
    for (const [i, a] of nests.entries()) {
      const done = s.mail & (1 << i);
      box(c, a - 24, 3, 48, 35, 9, pine);
      box(c, a - 19, 7, 38, 25, 4, done ? mint : gold);
      poly(c, pine, a - 29, 9, a - 14, 0, a + 14, 0, a + 29, 9);
      line(c, n === 2 ? gold : orange, 3, a - 24, 7, a - 13, 1, a + 13, 1, a + 24, 7);
      if (done) line(c, pine, 4, a - 10, 19, a - 3, 26, a + 10, 13);
      else {
        line(c, '#944328', 3, a - 17, 10, a, 22, a + 17, 10);
        gleam(c, a, 23, 5);
      }
    }
    company(c, s, place);
    // The card stays until the first hop, and the clock waits with it.
    if (reading(s)) art.card(c, place.news!, place.name);
    const lift = Math.sin(s.leap * Math.PI),
      a = starts(s),
      b = altitude(s);
    oval(c, a, b + 10, 14, 6, '#0a292963');
    c.save();
    c.translate(a, b - lift * 7);
    c.scale(1 + lift * 0.15, 1 + lift * 0.15);
    for (const j of [-1, 1]) {
      oval(c, j * 7, -13, 5, 12, ivory, pine, 2, j * 0.23);
      oval(c, j * 7, -14, 2, 7, '#f69584', undefined, 0, j * 0.23);
      oval(c, j * 10, 11, 6, 5, ivory, pine);
    }
    oval(c, 0, 8, 12, 9, orange, pine);
    oval(c, 0, -1, 15, 12, ivory, pine);
    eyes(c, 0, -2, 6);
    box(c, -7, 10, 14, 8, 1, gold);
    line(c, pine, 1, -7, 10, 0, 15, 7, 10);
    oval(c, 0, 2, 3, 2, '#a65751');
    box(c, -9, 6, 18, 5, 2, mint);
    if (s.safe) art.shield(c, s.safe < 0.6 && s.time % 0.2 < 0.1 ? 0.35 : 1);
    if (s.dizzy! > 0.6) art.dizzy(c, s.time);
    c.restore();
    if (s.spike) art.companion(c, 'hedgehog', a - 19, b + 8);
    if (s.otter) art.companion(c, 'otter', a + 19, b + 8);
    bursts(c, s);
    if (s.late) art.banner(c, 'Out of time');
  },
};

/** Friends, animals and the marks they leave on the field. */
function company(c: Pen, s: Hop, place: Place) {
  const bob = Math.sin(s.time * 4);
  for (const t of place.trout) {
    const phase = troutAt(s, t),
      y = 20 + t.row * 40;
    // The place is always faintly marked; rings swell just before the leap.
    for (const r of phase === 'warn' ? [9 + ((s.time * 22) % 12), 21] : [13])
      oval(c, t.x, y, r, r * 0.6, 'transparent', phase === 'warn' ? ivory : '#d9fbf46b', phase === 'warn' ? 2.5 : 1.5);
    if (phase === 'leap') art.creature(c, 'trout', t.x, y);
  }
  for (const [i, f] of place.friends.entries())
    if (s.course === 3 && !(s.got! & (1 << i))) art.welcome(c, f.kind, f.x, 20 + f.row * 40 + bob, bob);
  for (const p of place.sheep) {
    const at = sheepAt(s, p),
      y = 20 + at.row * 40;
    art.creature(c, 'sheep', at.x, y, at.face, at.walking ? Math.sin(s.time * 18) * 3 : 0);
    if (s.baa && Math.abs(at.x - s.x) < 50 && Math.abs(at.row - s.row) === 1) art.say(c, 'baa!', at.x, y - 24);
  }
  for (const g of place.geese) {
    const at = gooseAt(s, g),
      y = 20 + at.row * 40;
    art.creature(c, 'goose', at.x, y, at.face, Math.sin(s.time * 14) * 3);
    if (s.dizzy! > 0.6 && at.row === s.row) art.say(c, 'honk!', at.x, y - 24);
  }
}

/** Every lane from bank to bank, for the field or for as much of the valley as the phone can see. */
function ribbon(c: Pen, s: Hop, view: Span) {
  const place = brookPlace(s),
    n = place.ink,
    palette = inks[n],
    still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
    waterTime = still ? 0 : s.time;
  for (let i = 0; i < 12; i++) {
    const b = i * 40 + 20,
      row = place.rows[i],
      logs = row.kind === 'water',
      lane = row.lane,
      t = laneClock(s, row),
      // A turning current faces its rafts the way it now runs.
      sign = Math.sign(lane[0]) * (row.turn && ebbing(laneTime(s) - (s.lagW ?? 0)) ? -1 : 1);
    if (row.kind === 'grass') {
      verge(c, b, n, s.camp ?? 0, view);
      if (view === field) for (const m of place.mud) if (m.row === i) art.creature(c, 'mud', m.x, b);
      continue;
    }
    if (row.kind === 'rail') {
      railway(c, row.siding ? -1 : 1, b, clock(s), signal(row, clock(s))!, view);
      continue;
    }
    box(c, view.left, b - 20, view.right - view.left, 40, 0, logs ? palette[3 + (i % 2)] : palette[5]);
    for (let turn = Math.floor((view.left + 35) / 540); turn * 540 - 35 < view.right; turn++)
      for (let j = 0; j < 15; j++) {
        const a = turn * 540 + mod(j * 41 + (logs ? (row.turn ? t * 25 * Math.sign(lane[0]) : waterTime * sign * 25) : 0), 540) - 35;
        if (logs) {
          line(
            c,
            n === 2 ? '#ffe39091' : '#8ee3dc7a',
            2,
            a,
            b - 13 + (j % 3) * 12,
            a + 9 * sign,
            b - 15 + (j % 3) * 12,
            a + 17 * sign,
            b - 13 + (j % 3) * 12,
          );
          if (j % 4 === 0) oval(c, a, b + 10, 15, 4, '#0f374542');
        } else {
          box(c, a, b + 17, 22, 2, 1, '#fde4c285');
          line(c, '#ffffff33', 2, a, b - 9, a + sign * 8, b - 4, a, b + 1);
        }
      }
    if (row.turn) {
      // Arrows run with the current and turn gold in the last second before it turns.
      const soon = mod(laneTime(s) - (s.lagW ?? 0), 4) >= 3;
      for (let x = 50; x < 480; x += 95)
        line(c, soon && s.time % 0.4 < 0.25 ? gold : '#d9fbf4a8', soon ? 4 : 3, x - 6 * sign, b - 10, x + 6 * sign, b, x - 6 * sign, b + 10);
    }
    if (logs) ford(c, b, place, row, s, sign, view);
    else
      for (const a of traffic(lane, t, factor(s), view)) {
        c.save();
        c.translate(a, b);
        c.scale(sign, 1);
        const waiting = laneTime(s) - (s.lagR ?? 0);
        // The lamp burns while the float stands and blinks just before it moves off.
        wagon(c, lane[3] / 2, i, n, row.stop, !!row.stop && stopping(waiting) && (mod(waiting, rounding) < 3.4 || s.time % 0.2 < 0.1));
        c.restore();
      }
    if (view === field && held(s, row))
      for (const x of [14, 466]) logs ? art.dam(c, x, b) : art.halt(c, x, b);
  }
}
/** A tree from straight above, as the rest of this valley is drawn. */
function crown(c: Pen, x: number, y: number, r: number, n: number, lit: number) {
  const [leaf, light, shade] = inks[n];
  oval(c, x + r * 0.2, y + r * 0.34, r * 1.06, r * 0.95, '#0b1c2466');
  oval(c, x, y, r, r * 0.94, shade);
  oval(c, x - r * 0.12, y - r * 0.16, r * 0.78, r * 0.7, leaf);
  for (let j = 0; j < 3; j++)
    oval(c, x - r * 0.3 + j * r * 0.27, y - r * 0.36 + (j % 2) * r * 0.24, r * 0.25, r * 0.19, light + (lit > 0.5 ? 'd0' : '80'));
}
// The country the letters come from: woods above the mailboxes, and below the
// last verge the little post office where every round begins.
function country(c: Pen, s: Hop, v: Outlook) {
  const n = brookPlace(s).ink,
    [leaf, light, shade] = inks[n],
    wide = v.right - v.left;
  if (v.left < -2 || v.right > 482) {
    ribbon(c, s, v);
    // The hedge behind the mailboxes carries on along the top bank.
    for (let x = 12 - 48 * Math.ceil((12 - v.left) / 48); x < v.right + 20; x += 48) {
      if (x > 12 && x < 471) continue;
      const a = x > 471 ? x + 3 : x;
      oval(c, a, 23, 20, 16, pine);
      oval(c, a - 4, 15, 15, 14, shade);
      oval(c, a - 8, 10, 10, 8, light);
    }
    oval(c, 471, 23, 20, 16, pine);
    oval(c, 467, 15, 15, 14, shade);
    oval(c, 463, 10, 10, 8, light);
  }
  if (v.top < -2) {
    box(c, v.left - 2, v.top - 2, wide + 4, 3 - v.top, 0, shade);
    const d = sow(12 + n);
    for (let y = v.top - 14; y < -6; y += 27)
      for (let x = v.left - 20 + d() * 20; x < v.right + 30; x += 32 + d() * 17) {
        const b = y + d() * 15,
          r = 18 + d() * 11;
        crown(c, x, Math.min(b, -4 - r * 0.8), r, n, d());
      }
    box(c, v.left - 2, -8, wide + 4, 10, 0, shade);
    for (let x = v.left; x < v.right; x += 19) oval(c, x, -4, 13, 7 + d() * 4, leaf);
  }
  if (v.bottom > 482) {
    const low = v.bottom - 480,
      d = sow(77 + n);
    box(c, v.left - 2, 479, wide + 4, low + 3, 0, leaf);
    // Mown stripes run the same way as the lanes.
    for (let i = 0; i * 40 < low; i++) if (i % 2) box(c, v.left - 2, 480 + i * 40, wide + 4, 40, 0, shade + '38');
    const home = 480 + Math.min(96, low * 0.36),
      path = n === 2 ? '#8b83b0' : n === 1 ? '#e9bd78' : '#ead9a2';
    for (const [w, ink] of [[30, shade + '70'], [23, path]] as const) {
      c.beginPath();
      c.moveTo(220, 474);
      c.bezierCurveTo(220, home - 20, 226, home, 224, home + 14);
      c.bezierCurveTo(222, home + 70, 300, home + 60, 322, v.bottom + 20);
      c.lineWidth = w;
      c.lineCap = 'round';
      c.strokeStyle = ink;
      c.stroke();
    }
    for (let i = 0; i < 90; i++) {
      const a = v.left + d() * wide,
        b = 488 + d() * (low - 12);
      if (Math.abs(a - 236) < 62) continue;
      if (i % 4 === 0 && n !== 1) {
        for (let j = 0; j < 5; j++) oval(c, a + 4 * Math.sin(j * 1.26), b + 4 * Math.cos(j * 1.26), 2.8, 2.8, n === 2 ? '#c9c4ff' : ivory);
        oval(c, a, b, 2.3, 2.3, gold);
      } else if (i % 4 === 0) poly(c, i % 8 ? '#ffcb48' : '#ab3634', a - 8, b, a - 3, b - 5, a + 8, b - 5, a + 4, b + 4, a, b + 5);
      else for (const j of [-1, 1]) oval(c, a + j * 3, b, 2.6, 6.5, shade, undefined, 0, j * 0.68);
    }
    // The post office, seen from above like its mailboxes.
    c.save();
    c.translate(224, home + 34);
    oval(c, 5, 31, 62, 15, '#0b1c2466');
    box(c, -56, -30, 112, 62, 7, pine);
    box(c, -53, -28, 106, 30, 5, n === 2 ? '#a3574c' : orange);
    box(c, -53, 0, 106, 28, 5, '#b9472c');
    for (let j = -4; j <= 4; j++) line(c, '#7d2f2559', 2, j * 12, -26, j * 12, 26);
    line(c, '#ffcf8f', 3, -52, 0, 52, 0);
    box(c, 27, -22, 15, 17, 2, pine);
    box(c, 29, -20, 11, 12, 1, '#d9c9a4');
    box(c, -19, 11, 38, 24, 4, pine);
    box(c, -16, 14, 32, 18, 2, ivory);
    line(c, '#944328', 2.4, -14, 16, 0, 26, 14, 16);
    c.restore();
    for (const a of [96, 352]) {
      line(c, pine, 9, a - 52, home + 60, a + 52, home + 60);
      line(c, n === 2 ? '#77709b' : '#d6a665', 5, a - 52, home + 59, a + 52, home + 59);
      for (let j = -52; j <= 52; j += 26) box(c, a + j - 4, home + 50, 8, 17, 2, n === 2 ? '#77709b' : '#e6bd80');
    }
    for (let y = home + 104; y < v.bottom + 30; y += 34)
      for (let x = v.left - 6 + d() * 30; x < v.right + 30; x += 44 + d() * 22) {
        const r = 19 + d() * 10,
          gap = 224 + (y - home) * 0.55;
        if (Math.abs(x - gap) > 62) crown(c, x, y + d() * 10, r, n, d());
      }
  }
  dusk(c, v, 480, 480, n === 2 ? '9,9,30' : '10,30,34', 0.6);
}
function timers(s: Hop, dt: number) {
  for (const key of ['safe', 'dizzy', 'baa'] as const) s[key] = Math.max(0, s[key]! - dt);
  // A held road or river falls behind by exactly the time it stood.
  s.lagR = Math.min(86400, s.lagR! + Math.min(dt, s.halt!));
  s.lagW = Math.min(86400, s.lagW! + Math.min(dt, s.calm!));
  s.halt = Math.max(0, s.halt! - dt);
  s.calm = Math.max(0, s.calm! - dt);
}
function hop(s: Hop, input: Input, dt: number) {
  const airborne = s.leap > 0;
  // Only edges book future hops. Sample a hold at takeoff so release stops repeats.
  s.camp ??= 0;
  if (!Array.isArray(s.queue)) s.queue = s.queue ? [s.queue] : [];
  const tap = direction({ pressed: input.pressed, held: {} });
  if (tap && s.queue.length < 3) s.queue.push(tap);
  if (s.wait) {
    s.wait = Math.max(0, s.wait - dt);
    return;
  }
  if (s.course === 3) timers(s, dt);
  const place = brookPlace(s);
  // Honked at: feet stay put for the first second, and taps made then are dropped.
  if (s.dizzy! > 0.6) s.queue = [];
  else if (!s.leap) {
    const k = s.queue.shift() ?? direction(input);
    const next = s.row + Math.trunc(k / 13),
      tx = s.x + (Math.abs(k) === 1 ? k * 40 : 0);
    const goal = nests.findIndex((a, i) => Math.abs(a - tx) <= 23 && !(s.mail & (1 << i)));
    if (k && next <= 11 && tx >= 12 && tx <= 468 && (next > 0 || goal >= 0)) {
      if (place.sheep.some((p) => p.row === next && Math.abs(sheepAt(s, p).x - tx) < 30)) s.baa = 0.5;
      else {
        s.row = next;
        s.x = tx;
        s.dir = k;
        s.leap = 1;
      }
    }
  }
  if (s.leap) {
    const from = s.row - Math.trunc(s.dir / 13),
      stuck = place.mud.some((m) => m.row === from && Math.abs(m.x - (s.x - (Math.abs(s.dir) === 1 ? s.dir * 40 : 0))) <= 20);
    s.leap = Math.max(0, s.leap - dt * (stuck ? 2.4 : 6.2));
    if (s.leap) return;
    if (!s.row) {
      const id = nests.findIndex((a) => Math.abs(a - s.x) <= 23);
      s.mail |= 1 << id;
      if (s.course === 3) Object.assign(s, { got: 0, safe: 0, halt: 0, calm: 0, dizzy: 0, baa: 0 });
      if (s.level) {
        if (s.mail === 7) {
          s.level = Math.min(s.level + 1, maxLevel);
          s.mail = 0;
          s.time = 0;
          // A finished level gives a life back, and the friends stay behind.
          if (s.course === 3) Object.assign(s, { lives: Math.min(3, s.lives + 1), spike: 0, otter: 0, lagR: 0, lagW: 0 });
        }
        s.remaining = brookLimit(s);
      }
      pop(s, nests[id], 20);
      Object.assign(s, home(), { wait: 0.3, camp: 0 });
      return;
    }
  }
  if (s.row === 7 && airborne) {
    const camp = camps.find((a) => Math.abs(a - s.x) <= 20);
    if (camp && s.camp !== camp) {
      s.camp = camp;
      pop(s, camp, 300);
    }
  }
  const row = place.rows[s.row];
  if (row.kind === 'grass') {
    if (s.course !== 3) return;
    place.friends.forEach((f, i) => {
      if (s.got! & (1 << i) || f.row !== s.row || Math.abs(f.x - s.x) > 20) return;
      s.got! |= 1 << i;
      meet(s, f.kind);
      pop(s, f.x, 20 + f.row * 40);
    });
    if (!s.dizzy && !s.safe && place.geese.some((g) => g.row === s.row && Math.abs(gooseAt(s, g).x - s.x) < 26)) {
      if (s.spike) bumped(s);
      else {
        s.dizzy = 1.6;
        s.queue = [];
        pop(s, s.x, 20 + s.row * 40, true);
      }
    }
    return;
  }
  const rail = signal(row, clock(s));
  if (rail) {
    if (rail === 'train') bumped(s);
    return;
  }
  const lane = row.lane,
    logs = row.kind === 'water';
  if (moored(row, s.x)) return;
  // Preserve the fractional landing offset. A rider reaching a stone steps off.
  if (logs && !airborne && !held(s, row)) {
    s.x += row.stop || row.turn
      ? lane[0] * factor(s) * (laneClock(s, row) - laneClock(s, row, laneTime(s) - dt))
      : dt * lane[0] * factor(s);
    if (moored(row, s.x)) return;
  }
  if (logs && place.trout.some((t) => t.row === s.row && Math.abs(t.x - s.x) < 28 && troutAt(s, t) === 'leap')) return splash(s);
  const overlap =
    tide(row, clock(s)) !== 'down' &&
    traffic(lane, laneClock(s, row), factor(s)).some((x) => Math.abs(x - s.x) < lane[3] / 2 + (logs ? grace(s) * 7 : 10 - grace(s) * 3));
  if (logs) {
    if (!overlap || s.x < 12 || s.x > 468) splash(s);
  } else if (overlap) bumped(s);
}
