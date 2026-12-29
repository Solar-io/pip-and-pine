// One frame of Timber Climb, from the sky forward. The place is printed once to a sheet, what
// moves is drawn from scene(), and nothing here ever writes to the hike.
import type { Outlook } from '../contract';
import { ease as kinder, floors, height, route, routes, scene, sites, total, ward, type Hike, type Route, type Stone } from '../climb-model';
import { dangers } from '../climb-picker';
import { dusk } from '../surround';
import { bend, clamp, cut, halo, once, oval, outline, placed, ring, rnd, rule, still, type Brush } from './ink';
import { goat, star } from './goat';
import { landOf } from './lands';
import { hanging, pip, shield, swinging, type Pose } from './pip';
import { beacon, beaconAt, bridge, cairn, heap, ladder, lamps, lifts, markers, masts, planks, ropeLadder, rolling } from './route';
import { banner, plaque, shout, strip } from './signs';
import { bunting, debris, force, geese, owl, puffer, weather, wind } from './sky';

export type Scene = ReturnType<typeof scene>;
/** Backing pixels to a field unit: enough for a tablet to keep the lines clean. */
export const GRAIN = 3;

// --- The sheet ------------------------------------------------------------------------------------
type Print = { level: number; low: boolean; below?: HTMLCanvasElement; sheet: HTMLCanvasElement; gaps: Map<number, HTMLCanvasElement>; bunting: [number, number][]; breath: (dir: number) => number };
const prints = new WeakMap<Brush, Print>();
/** Seconds the view takes to climb from the lower part to the upper. */
const RISE = 0.8;
const paper = (w: number, h: number) => {
  const sheet = document.createElement('canvas');
  sheet.width = w * GRAIN;
  sheet.height = h * GRAIN;
  const c = sheet.getContext('2d')!;
  c.scale(GRAIN, GRAIN);
  c.lineCap = c.lineJoin = 'round';
  return { sheet, c };
};
const spotKey = (x: number, y: number) => x * 1000 + y;
/** What stands between bridge `row` and the one above it. */
const rails = ({ gold, ropes, lamps }: Route, row: number) => {
  return [gold[row], ropes[row], row % 2 ? lamps[(row - 1) / 2] : 0].filter(Boolean);
};
function print(level: number, low: boolean): Print {
  const way = route(level, low),
    land = landOf(level),
    { sheet, c } = paper(500, 620),
    gaps = new Map<number, HTMLCanvasElement>();
  once(() => {
    land.paint(c, { left: 0, right: 500, top: 0, bottom: 640 });
    // Keep the scenery behind each loose board: it shows when the board goes.
    for (const p of way.planks ?? []) {
      const patch = paper(54, 32),
        x = p.x - 27,
        y = floors[p.row] - 4;
      patch.c.drawImage(sheet, x * GRAIN, y * GRAIN, 54 * GRAIN, 32 * GRAIN, 0, 0, 54, 32);
      gaps.set(spotKey(p.x, floors[p.row]), patch.sheet);
    }
    floors.forEach((y, row) => bridge(c, y, row, land.dress));
    way.ropes.forEach((x, row) => x && ropeLadder(c, x, floors[row]));
    way.gold.forEach((x, row) => way.lifts?.includes(row) || ladder(c, x, floors[row]));
    markers(c, !!way.west);
    if (!way.goat) cairn(c, !!way.west, land.dress);
    // The way on from a lower part: a ladder that runs up and out of the picture, where the beacon would be.
    if (low) ladder(c, way.west ? 80 : 420, floors[4]);
    // Fixed specks of paper grain, so nothing shimmers on pause, save or restart.
    let seed = 761;
    for (const ink of ['#fff8d81c', '#260c2918']) {
      c.fillStyle = ink;
      for (let i = 0; i < 15000; i++) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        c.fillRect((seed & 65535) / 131, (seed >>> 16) / 105.7, i % 9 ? 0.8 : 2, 0.6);
      }
    }
  });
  const flags: [number, number][] = [];
  if (way.wind)
    for (let row = 1; row < 5; row++)
      for (let x = 32; x < 480; x += 39) if (rails(way, row - 1).every((at) => Math.abs(at - x) > 30)) flags.push([x, floors[row] + 20]);
  // The wind's face needs a patch of open sky at each end of a bridge.
  const breath = (dir: number) => [2, 1, 0].map((row) => ({ row, x: dir > 0 ? 38 : 462 })).find(({ row, x }) => rails(way, row).every((at) => Math.abs(at - x) > 40)) ?? { row: 2 };
  return { level, low, sheet, gaps, bunting: flags, breath: (dir) => floors[breath(dir).row] - 60 };
}

// --- What has just happened ------------------------------------------------------------------------
// The rules keep no record of a bonk or a smashed rock. The picture notices the difference from
// the frame before, for as long as this page is open.
type Event = { is: 'bonk' | 'smash' | 'feathers' | 'fall' | 'lamp' | 'burst'; at: number; x: number; y: number; facing: number };
type Memory = {
  now: number; clock: number; level: number; low: boolean; hp: number; x: number; y: number; jump: number; facing: number; hammer: number; lanterns: number;
  goat: number; stones: Stone[]; owl: Scene['owl']; events: Event[]; landed: number; beaten: number; bruised: number;
};
const memories = new WeakMap<Hike, Memory>();
function recall(s: Hike, scene: Scene): Memory {
  const old = memories.get(s),
    y = height(s),
    now = old ? old.now + (s.clock >= old.clock ? Math.min(0.1, s.clock - old.clock) : 1 / 60) : 100;
  const next: Memory = {
    now, clock: s.clock, level: s.level, low: !!s.low, hp: s.hp, x: s.x, y, jump: s.jump, hammer: s.hammer ?? 0, lanterns: s.lanterns ?? 0,
    facing: s.row % 2 ? -1 : 1, goat: scene.goat.hp, stones: s.stones.map((b) => ({ ...b })), owl: scene.owl,
    events: old?.events.filter((e) => now - e.at < 1.1) ?? [], landed: old?.landed ?? 0, beaten: old?.beaten ?? 0, bruised: old?.bruised ?? 0,
  };
  memories.set(s, next);
  if (!old) return next;
  const add = (is: Event['is'], x: number, y: number) => next.events.push({ is, at: now, x, y, facing: old.facing });
  if (old.level !== s.level || old.low !== !!s.low) {
    next.events = [];
    next.beaten = 0;
    // A beacon reached, not a peak chosen from the cards.
    if (old.clock) add('burst', s.x, y - 24);
    return next;
  }
  if (old.hp > s.hp) {
    add('fall', old.x, old.y);
    return next;
  }
  // He looks where he is going, and keeps looking there.
  const dx = s.x - old.x;
  next.facing = Math.abs(dx) > 0.25 && Math.abs(dx) < 60 ? Math.sign(dx) : old.facing;
  if (old.jump && !s.jump) next.landed = now;
  if (scene.goat.hp < old.goat) {
    // In front of him and above Pip, so the burst never hides the look on his face.
    add('bonk', clamp(scene.goat.x + (sites(s).west ? 88 : -88), 40, 460), 32);
    next.bruised = now;
    if (!scene.goat.hp) next.beaten = now;
  }
  const spent = old.lanterns === 3 && next.lanterns === 7;
  if (old.hammer || spent)
    for (const b of old.stones) {
      const kept = s.stones.some((n) => (n.row === b.row && n.dx === b.dx && Math.abs(n.x - b.x) < 40) || (n.row === b.row - 1 && n.dx === -b.dx));
      if (!kept && Math.abs(b.x - old.x) < 80) add('smash', b.x, floors[b.row] - 14);
    }
  if (spent) add('burst', s.x, y - 26);
  if (old.owl?.phase === 'dive' && !scene.owl && old.owl.progress < 0.93) add('feathers', old.owl.x, old.owl.y);
  if (next.lanterns !== 7) for (const slot of [0, 1]) if (next.lanterns & ~old.lanterns & (1 << slot)) add('lamp', sites(s).lamps[slot], floors[slot * 2 + 1] - 65);
  if (next.hammer > old.hammer) add('burst', s.x, y - 26);
  return next;
}
function events(c: Brush, m: Memory, calm: boolean) {
  for (const e of m.events) {
    const a = m.now - e.at;
    if (e.is === 'bonk') {
      if (a > 0.6) continue;
      const k = calm ? 0.68 : 0.68 * Math.min(1, a * 9) * (1 - clamp((a - 0.42) * 6));
      placed(c, e.x, e.y, () => {
        cut(c, '#ff7b3d', 'M0 -48L10 -26 30 -40 26 -17 50 -16 32 0 48 18 25 17 28 40 9 26 0 46 -10 26 -30 38 -25 16 -48 16 -32 0 -48 -18 -25 -17 -28 -40 -9 -26Z', outline, 3);
        cut(c, '#fff27a', 'M0 -33L7 -18 21 -28 18 -12 35 -11 22 0 33 12 18 12 20 28 6 18 0 32 -7 18 -21 26 -18 11 -33 11 -22 0 -33 -12 -18 -12 -20 -28 -6 -18Z');
      }, k);
      if (k > 0.2) shout(c, 'Bonk!', e.x, e.y + 2, 30 * k, -0.12, '#ffffff');
    } else if (calm) continue;
    else if (e.is === 'smash' && a < 0.55) {
      ring(c, '#fff4d9', 4 * (1 - a / 0.55), e.x, e.y, 12 + a * 70);
      for (let i = 0; i < 8; i++) {
        const turn = i * 0.785 + rnd(i, 3) * 0.6,
          far = a * (120 + rnd(i, 4) * 90);
        placed(c, e.x + Math.cos(turn) * far, e.y + Math.sin(turn) * far * 0.8 + a * a * 190, () => cut(c, i % 2 ? '#9aa6b0' : '#586075', 'M-6 2L-2 -6 6 -3 4 5Z', '#252433', 1.6), 1 - a, 1 - a, a * 14 + i);
      }
    } else if (e.is === 'feathers' && a < 1)
      for (let i = 0; i < 8; i++)
        placed(c, e.x + (rnd(i, 6) - 0.5) * 90 * Math.min(1, a * 3) + Math.sin(a * 6 + i) * 7, e.y - 20 + a * (34 + rnd(i, 7) * 44) - Math.sin(Math.min(1, a * 2) * Math.PI) * 18, () => {
          cut(c, i % 2 ? '#8a5a3c' : '#f0d3a4', 'M-8 0Q0 -6 9 0Q0 5 -8 0Z', outline, 1.4);
        }, 1 - a * 0.4, 1 - a * 0.4, Math.sin(a * 7 + i) + i);
    else if (e.is === 'fall' && a < 0.95)
      placed(c, e.x - e.facing * a * 46, e.y - 26 - Math.sin(Math.min(1, a * 2.4) * Math.PI) * 26 + a * a * 420, () =>
        pip(c, { x: 0, y: 26, facing: e.facing, step: 0, jump: 0, sway: 0, blink: false, act: 'tumble' }), 1, 1, -e.facing * a * 9);
    else if ((e.is === 'lamp' || e.is === 'burst') && a < 0.6) {
      ring(c, e.is === 'lamp' ? '#fff27a' : '#c5ffdb', 5 * (1 - a / 0.6), e.x, e.y, 14 + a * 80);
      for (let i = 0; i < 7; i++) {
        const turn = i * 0.9 + 0.3;
        star(c, e.x + Math.cos(turn) * a * 95, e.y + Math.sin(turn) * a * 95, 6.5 * (1 - a), i % 2 ? '#fff27a' : '#ffffff');
      }
    }
    if (e.is === 'fall' && a < 0.4) star(c, e.x, e.y - 24, 26 * (1 - a * 1.6), '#ff7b3d');
  }
}

// --- After the end ------------------------------------------------------------------------------------
const rockets: [number, number, number, string][] = [
  [92, 132, 44, '#ffd35c'], [252, 60, 54, '#ff8fa0'], [388, 158, 40, '#8cf5d2'], [180, 226, 30, '#cbb8ff'], [328, 262, 26, '#ffe9a0'],
  [70, -96, 60, '#8cf5d2'], [300, -140, 74, '#ffd35c'], [460, -70, 50, '#ff8fa0'], [-120, 40, 66, '#ff8fa0'], [-280, 130, 54, '#ffd35c'], [640, 60, 70, '#cbb8ff'], [800, 150, 58, '#8cf5d2'], [-190, -60, 48, '#cbb8ff'], [720, -70, 56, '#ffd35c'],
];
function fireworks(c: Brush) {
  for (const [x, y, r, ink] of rockets) {
    halo(c, x, y, r * 1.3, ink + '60');
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + r,
        k = i % 2 ? 1 : 0.68;
      bend(c, ink, 2.4, x + Math.cos(a) * r * 0.24, y + Math.sin(a) * r * 0.24, x + Math.cos(a) * r * 0.7 * k, y + Math.sin(a) * r * 0.7 * k, x + Math.cos(a) * r * k, y + Math.sin(a) * r * k + r * 0.12);
      oval(c, '#ffffff', x + Math.cos(a) * r * k, y + Math.sin(a) * r * k + r * 0.14, 2.2);
    }
  }
}
function confetti(c: Brush) {
  for (let i = 0; i < 90; i++)
    placed(c, rnd(i, 41) * 490 + 5, rnd(i, 42) * 560, () => cut(c, ['#ffd35c', '#ff6a5a', '#7fe0c8', '#ffffff', '#b79fff'][i % 5], i % 2 ? 'M-4 -2.500H4V2.500H-4Z' : 'M-3 -4L4 0 -3 4Z'), 1, 1, i);
}

// --- The frame ------------------------------------------------------------------------------------
export function paint(c: Brush, s: Hike) {
  c.save();
  c.lineJoin = c.lineCap = 'round';
  let sheet = prints.get(c);
  if (sheet?.level !== s.level || sheet.low !== !!s.low) {
    const below = sheet?.level === s.level && sheet.low && s.low === false ? sheet.sheet : undefined;
    prints.set(c, (sheet = print(s.level, !!s.low)));
    sheet.below = below;
  }
  if (s.clock >= RISE) delete sheet.below;
  // Coming up from the lower part, the whole view climbs: that part drops away underneath.
  c.save();
  if (sheet.below && !still()) {
    const done = s.clock / RISE;
    c.translate(0, -620 * (1 - done * done * (3 - 2 * done)));
    c.drawImage(sheet.below, 0, 620, 500, 620);
  }
  c.drawImage(sheet.sheet, 0, 0, 500, 620);

  const calm = still(),
    t = calm ? 0 : s.clock,
    now = scene(s),
    m = recall(s, now),
    route = sites(s),
    land = landOf(s.level),
    f = force(now.wind),
    y = height(s),
    over = s.finished || !s.hp,
    tower = beaconAt(s.level),
    lanterns = s.lanterns ?? 0;
  if (land.geese) geese(c, land.geese, t);
  if (s.finished) fireworks(c);
  weather(c, land.weather, t, f, f * 60);
  bunting(c, sheet.bunting, now.wind, t, calm);
  // The goat has put this beacon out. It catches again when he gives in.
  const lit = !now.goat.fight ? 1 : now.goat.pose === 'beaten' ? (calm ? 1 : clamp((m.now - m.beaten - 0.5) * 1.6)) : 0;
  if (!s.low) beacon(c, tower.x, tower.west, tower.k, land.lamp, Number(!!(lanterns & 1)) + Number(!!(lanterns & 2)), lit, t, s.finished);
  planks(c, now, (x, y) => {
    const patch = sheet.gaps.get(spotKey(x, y));
    if (patch) c.drawImage(patch, 2 * GRAIN, 2 * GRAIN, 50 * GRAIN, 27 * GRAIN, x - 25, y - 2, 50, 27);
  }, calm);
  lifts(c, now, calm);
  lamps(c, route.lamps, lanterns, t);
  plaque(c, now, m.bruised ? m.now - m.bruised : 9);
  if (now.hammer.pickup && !over) hanging(c, now.hammer.pickup.x, now.hammer.pickup.y, t, calm);
  goat(c, now.goat, { x: s.x, y: y - 30 }, t, m.now - m.beaten, calm);
  if (!route.goat) heap(c, !!route.west);
  if (!s.finished) for (const b of s.stones) rolling(c, b, route.west ? (route.goat ? 70 : 20) : route.goat ? 430 : 480, route.goat ? 64 : 58);

  if (!over && ward(s)) shield(c, s.x, y - 26, t);
  const walking = !s.steps && !s.riding,
    act: Pose['act'] = s.finished ? 'cheer' : !s.hp ? 'sit' : s.riding ? 'ride' : s.steps ? 'climb' : now.hammer.left ? 'swing' : 'walk';
  const land0 = calm ? 1 : (m.now - m.landed) / 0.16;
  pip(c, {
    x: s.x, y, act,
    facing: s.finished ? (route.west ? -1 : 1) : m.facing,
    step: act === 'climb' ? Math.sin(s.steps * Math.PI * 7) : walking && !s.jump && !over ? Math.sin(s.x / 6) : 0,
    jump: walking ? Math.sin(s.jump * Math.PI) : 0,
    sway: calm ? 0 : Math.sin(s.clock * 4.5),
    blink: !calm && s.clock % 3.4 > 3.27,
    squash: land0 < 1 ? 1 - land0 : 0,
    blow: walking ? f : 0,
  });
  if (!s.hp) {
    // The last rope, frayed through.
    bend(c, outline, 6, 86, floors[0] - 3, 104, floors[0] - 16, 122, floors[0] - 4);
    bend(c, '#f2b65c', 3, 86, floors[0] - 3, 104, floors[0] - 16, 122, floors[0] - 4);
    for (const d of [-5, 0, 5]) rule(c, '#f2b65c', 1.8, 121, floors[0] - 4, 131, floors[0] - 5 + d);
  }
  if (now.hammer.left && !over) swinging(c, s.x, y, m.facing, now.hammer.left, now.hammer.full, s.clock, calm);
  if (!over) {
    owl(c, now, s.clock, calm);
    debris(c, land.dress, now.wind, s.clock, calm);
    wind(c, now.wind, s.clock, calm);
    puffer(c, now.wind, sheet.breath, s.clock, calm);
  }
  events(c, m, calm);
  if (s.finished) confetti(c);
  if (s.clock > 0 && s.clock < 2.5 && !over && s.row === 0) {
    const falls = s.falls?.[s.level - 1] ?? 0;
    banner(
      c,
      falls ? `${s.hp} rope${s.hp === 1 ? '' : 's'} left` : `Peak ${s.level} · ${route.name}`,
      !falls ? `${s.level > 1 ? (s.low ? 'Lower part · ' : 'Upper part · ') : ''}${dangers(s.level, s.low)}` : kinder(s) && falls <= 4 ? 'This peak goes a little easier now' : now.goat.fight && now.goat.hp < now.goat.max ? 'The goat keeps his bruises' : '',
      s.clock,
      calm,
    );
  }
  c.restore();
  strip(c, {
    part: s.level > 1 ? (s.low ? 'Lower part' : 'Upper part') : '',
    name: route.name, level: s.level, total: total(s), medals: s.medals ?? 0, hp: s.hp, lanterns, cool: s.cool, quiet: over || now.goat.pose === 'beaten',
    fights: routes.map((r) => !!r.goat),
  }, now);
  c.restore();
}

/** The range runs on past both ends of the bridges, up into the weather and down out of sight. */
export function around(c: Brush, s: Hike, v: Outlook) {
  const land = landOf(s.level);
  c.save();
  c.lineJoin = c.lineCap = 'round';
  once(() => {
    land.paint(c, { ...v, bottom: Math.max(v.bottom, 640) });
    if (s.finished) fireworks(c);
    masts(c, v, land.dress);
  });
  dusk(c, v, 500, 620, land.shade, 0.5);
  c.restore();
}
