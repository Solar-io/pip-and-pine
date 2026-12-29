// The road on its canvas: where every wagon stands, what the camera looks at, and when to paint.
// It knows nothing about turns. The table tells it what to show and it glides there.
import { type Clock, clockwork } from '../../harbor/view/clock';
import { speed } from '../../harbor/view/speed';
import { el } from '../../journeys/table';
import type { Engine, Seat, Shown, State } from '../types';
import { follow, type Lens, lens, type View, whole } from './camera';
import { clamp, ease, mix } from './ink';
import { between, HALF, type Spot, survey } from './road';
import { type Cart, paintScene, plant, type World } from './scene';
import { seasonAt } from './seasons';

export interface Pose {
  seat: Seat; // whose wagon the camera follows
  now: Seat | null; // whose turn it is: the orange pin on the whole road
  look: number | null; // a space to look at instead
  target: number | null; // the landing space
  ahead: number[] | null; // the spaces a spin could reach
  count: { n: number; left: number } | null; // the number over the wagon
  roads: number[] | null; // the first space of each road at a fork
  side: 'cards' | 'letter' | null; // what covers part of the view
  home: boolean; // everyone is at the lodge
  map: boolean; // the whole road
}
interface Wagon extends Cart {
  from: number;
  to: number;
  part: number; // how far between the two
  place: number; // its spot in the yard, once retired
  drift: { x: number; z: number; nudge: number }; // beside whoever shares its space
}
const YARD = { x: 0.95, z: 29.36, gap: 1.38 };
/** Shown before anything is measured, and in tests that lay nothing out. */
const NOWHERE = { x: 0, y: 0, seen: false };

let land: World | undefined;
/** The same for every match, so it is planted once. */
export function landOf(engine: Engine): World {
  if (!land) {
    const spots = survey(engine.spaces);
    land = { spots, land: plant(engine.spaces, engine.roads, spots) };
  }
  return land;
}

export type Stage = ReturnType<typeof raise>;
/** `still`: a picture of the table, with no weather and nothing that moves. */
export function raise(root: HTMLElement, engine: Engine, clock: Clock, s: State, still = false) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const world = landOf(engine);
  const { spots } = world;
  const box = el('div', 'oy-road');
  const view = el('canvas');
  view.setAttribute('aria-hidden', 'true');
  box.append(view);

  const wagons: Wagon[] = s.players.map((p, i) => ({
    kind: p.piece, x: 0, z: 0, turn: i * 7, from: 0, to: 0, part: 0, place: 0, drift: { x: 0, z: 0, nudge: 0 },
  }));
  let pose: Pose = { seat: s.seat, now: s.seat, look: null, target: null, ahead: null, count: null, roads: null, side: null, home: false, map: false };
  let camera: View | null = null;
  let seen: Lens | null = null; // the lens of the last painting
  let burst: { seat: Seat; part: number } | null = null;
  let time = 3; // the weather's own clock
  let last = 0;
  let moving = true;
  const painted = new Set<() => void>(); // told after each painting, to place season names

  // ---------- where things stand ----------
  const yard = (place: number) => ({ x: YARD.x + (place - 1) * YARD.gap, z: YARD.z, dx: 1, dz: 0 });
  const spotOf = (w: Wagon) => (w.place && !w.part ? yard(w.place) : between(spots[w.from], spots[w.to], w.part));
  /** Wagons that share a space: whoever is playing stands in front, the others beside and behind. */
  function arrange(k: number) {
    const base = wagons.map(spotOf);
    wagons.forEach((w, i) => {
      const p = base[i];
      const group = wagons.map((_, j) => j).filter((j) => !wagons[j].place && Math.hypot(base[j].x - p.x, base[j].z - p.z) < 0.62);
      group.sort((a, b) => Number(b === pose.seat) - Number(a === pose.seat) || a - b);
      const n = w.place ? 0 : group.indexOf(i);
      const [x, z] = group.length < 2 || w.place ? [0, 0] : group.length === 2 ? [[0.2, -0.16], [-0.52, 0.34]][n] : [[0, -0.26], [-1.06, 0.12], [1.06, 0.12], [0.1, 0.72]][n];
      const nudge = group.length < 2 || w.place ? 0 : (n - (group.length - 1) / 2) * 1.5;
      const near = (from: number, to: number) => {
        if (Math.abs(to - from) > 0.004) moving = true;
        return mix(from, to, k);
      };
      w.drift = { x: near(w.drift.x, x), z: near(w.drift.z, z), nudge: near(w.drift.nudge, nudge) };
      // On a road running up the screen, beside each other means across it.
      // The pins on the whole road only step sideways.
      const s = camera?.map ? 0 : 1;
      Object.assign(w, { x: p.x + w.drift.x * s * (1 - 0.35 * Math.abs(p.dz)), z: p.z + w.drift.z * s, nudge: w.drift.nudge, left: p.dx < -0.12, now: i === pose.now });
    });
  }
  function aim(W: number, H: number): View {
    const small = W < 600;
    if (pose.map) return whole(W, H);
    if (pose.home) {
      const unit = Math.min(H * 0.15, W / (small ? 6 : 9.4));
      const mid = pose.side && !small ? 0.34 : 0.5;
      return { x: YARD.x + YARD.gap * 1.5 + (small ? 0 : 0.2), z: YARD.z + 0.2, pitch: 0.5, far: 4.6, unit, foot: small ? (pose.side ? 0.88 : 0.74) : 0.775, air: 1, map: 0, mid, plain: true };
    }
    const w = wagons[pose.seat];
    const p = spotOf(w);
    const spot = pose.look === null ? null : spots[pose.look];
    if (spot) return follow(spot, W, H);
    if (pose.roads) {
      // Back off and look between the two roads.
      const ways = pose.roads.map((id) => spots[id + 1]);
      const x = ways.reduce((sum, q) => sum + q.x - p.x, 0) / ways.length;
      const z = ways.reduce((sum, q) => sum + q.z - p.z, 0) / ways.length;
      return follow({ x: p.x + x * 0.45, z: p.z + z * 0.45 }, W, H, 0, 1.35);
    }
    // Lean toward the landing space, or down the road before a spin, but keep the wagon near the middle.
    const goal = pose.target === null ? null : spots[pose.target];
    const lean = pose.side ? 0 : goal ? goal.x - p.x : Math.abs(p.dx) > 0.3 ? Math.sign(p.dx) * (pose.ahead ? 3.4 : 1) : 0;
    const most = small ? 1.5 : 3.2;
    const to = follow(p, W, H, clamp(lean, -most, most));
    if (!pose.side) return to;
    // Cards cover the right of a wide screen and the top of a phone.
    if (small) return { ...to, foot: pose.side === 'letter' ? 0.88 : 0.74 };
    return { ...to, x: p.x, mid: pose.side === 'letter' ? 0.32 : clamp(130 / W, 0.12, 0.24) };
  }

  // ---------- painting ----------
  const size = () => [view.clientWidth, view.clientHeight];
  function paint(dt: number) {
    const [W, H] = size();
    if (!W || !H) return;
    const d = Math.min(2, window.devicePixelRatio || 1);
    if (view.width !== Math.round(W * d) || view.height !== Math.round(H * d)) {
      view.width = Math.round(W * d);
      view.height = Math.round(H * d);
    }
    moving = false;
    const k = calm.matches || !camera ? 1 : 1 - Math.exp((-dt * 5) / speed());
    arrange(k);
    const to = aim(W, H);
    if (!camera || k === 1) camera = { ...to };
    else {
      for (const n of ['x', 'z', 'pitch', 'unit', 'foot', 'air', 'mid'] as const) {
        const [a, b] = [camera[n], to[n]];
        if (Math.abs(b - a) > (n === 'unit' ? 0.15 : 0.002)) moving = true;
        camera[n] = mix(a, b, k);
      }
      camera.far = Math.exp(mix(Math.log(camera.far), Math.log(to.far), k));
      camera.map = camera.pitch > 0.85 ? 1 : 0;
      camera.plain = to.plain;
    }
    const w = wagons[pose.seat];
    const c = view.getContext('2d')!;
    c.setTransform(d, 0, 0, d, 0, 0);
    seen = paintScene(c, W, H, camera, world, wagons, {
      t: calm.matches ? 3 : time,
      target: pose.target ?? -1,
      ahead: pose.ahead && !pose.map ? pose.ahead.map((id) => spots[id]) : null,
      count: pose.count && !pose.map ? { ...pose.count, x: w.x, z: w.z } : null,
      burst: burst && !calm.matches ? { x: wagons[burst.seat].x, z: wagons[burst.seat].z, part: burst.part } : null,
    });
    for (const f of painted) f();
  }
  // The weather keeps its own clock: skipping a turn or stopping to read never stops the snow.
  const air = clockwork(root, () => 1);
  if (!still) void air.tween(1e12, () => {
    const now = performance.now();
    if (calm.matches && !moving) return;
    if (!moving && now - last < 31) return; // thirty frames a second is plenty for falling leaves
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    time += dt;
    paint(dt);
  });
  // A resized canvas is empty until it is painted again.
  const watch = new ResizeObserver(() => {
    if (still) camera = null;
    paint(0);
  });
  watch.observe(box);
  view.addEventListener('contextrestored', () => paint(0));

  /** Something changed that a still picture must show. */
  const touch = () => {
    moving = true;
  };
  const where = (x: number, z: number, h: number) => {
    const [W, H] = size();
    if (!W) return NOWHERE;
    const V = seen ?? lens(aim(W, H), W, H);
    const q = V.P(x, z, h);
    return { x: q.x, y: q.y, seen: q.d > V.near && q.x > 20 && q.x < W - 20 && q.y > 60 && q.y < H + 40 };
  };

  return {
    box,
    show(next: Partial<Pose>) {
      pose = { ...pose, ...next };
      touch();
    },
    /** Everyone to where the board says, at once. */
    sync(board: Shown) {
      wagons.forEach((w, i) => {
        Object.assign(w, { from: board.at[i], to: board.at[i], part: 0, place: board.place[i], spouse: board.spouse[i], kids: board.children[i], joining: undefined, lift: 0 });
      });
      burst = null;
      touch();
    },
    /** One space along the road. The wheels turn with it. */
    step(seat: Seat, from: number, to: number, ms: number) {
      const w = wagons[seat];
      const rolled = w.turn ?? 0;
      Object.assign(w, { from, to });
      return clock.tween(ms, (u) => {
        w.part = u >= 1 || calm.matches ? 1 : mix(u, ease(u), 0.35);
        w.turn = rolled + 118 * u;
        if (u >= 1) Object.assign(w, { from: to, part: 0 });
        touch();
      });
    },
    /** Off the road and into the row by the lodge. */
    async park(seat: Seat, place: number, ms: number) {
      const w = wagons[seat];
      const start = spotOf(w);
      const end = yard(place);
      const rolled = w.turn ?? 0;
      w.place = place;
      const { drift } = w;
      await clock.tween(ms, (u) => {
        const e = calm.matches ? 1 : ease(u);
        w.drift = { ...drift, x: mix(start.x - end.x, 0, e), z: mix(start.z - end.z, 0, e) };
        w.turn = rolled + 200 * e;
        touch();
      });
      w.drift = { x: 0, z: 0, nudge: 0 };
    },
    /** Someone runs up and climbs aboard, in a shower of petals. */
    async hop(seat: Seat, who: 'spouse' | number, ms: number) {
      const w = wagons[seat];
      if (who === 'spouse') w.spouse = true;
      else w.kids = (w.kids ?? 0) + who;
      await clock.tween(ms, (u) => {
        w.joining = calm.matches || u >= 0.5 ? undefined : { who, part: ease(u * 2) };
        burst = { seat, part: clamp((u - 0.32) / 0.68) };
        touch();
      });
      w.joining = undefined;
      burst = null;
      touch();
    },
    cheer: (seat: Seat, ms: number) =>
      clock.tween(ms, (part) => {
        burst = part < 1 ? { seat, part } : null;
        touch();
      }),
    waving(on: boolean) {
      for (const w of wagons) w.waving = on;
      touch();
    },
    lanterns(seats: readonly Seat[]) {
      wagons.forEach((w, i) => { w.lanterns = seats.includes(i as Seat); });
      touch();
    },
    /** Just above a wagon, and whether it is in view. */
    above: (seat: Seat) => where(wagons[seat].x, wagons[seat].z, pose.map ? 0.2 : pose.count ? 2.3 : 1.62),
    /** The far edge of a space. */
    on: (id: number) => where(spots[id].x, spots[id].z + (pose.map ? HALF : HALF * 0.6), 0.1),
    at: (x: number, z: number) => where(x, z, 0),
    /** The space under a tap. */
    hit(x: number, y: number): number | null {
      if (!seen) return null;
      let best: Spot | null = null;
      let near = 0.8;
      for (const p of spots) {
        const q = seen.P(p.x, p.z);
        const far = Math.hypot(q.x - x, (q.y - y) * 1.4) / q.k;
        if (q.d > seen.near && far < near) [near, best] = [far, p];
      }
      return best?.id ?? null;
    },
    season: (seat: Seat) => Math.round(seasonAt(spotOf(wagons[seat]).z)),
    painted,
    /** Straight to what the pose asks for. */
    cut() {
      camera = null;
      paint(0);
    },
    pause: air.pause,
    destroy() {
      watch.disconnect();
      air.destroy();
    },
  };
}
