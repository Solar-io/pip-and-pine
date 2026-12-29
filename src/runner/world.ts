import type { Bleed } from '../contract';
import { beast } from './beast';
import { ember, hazard, shadow, warning, waymark } from './cargo';
import { gateway } from './gateway';
import { drawCourier } from './hero';
import { type Brush, grain, line, poly, wash } from './ink';
import { type Land, type Slice, type View } from './land';
import { lands } from './lands';
import { driftX, grovesToShield, moves, type Obstacle, PLACE, placeAt, places, type Row, type Run } from './model';
import { type Hole, hole } from './holes';
import { type Camera, camera, clamp, far, ground, stride } from './road';
import { seamNear } from './seams';
import { burst, sparks, wake } from './wake';

// A hole opens just ahead of the mark the jump is judged at, and runs on past it.
const LIP = 1.6,
  DROP = 2.4;
const holes: Partial<Record<Obstacle, true>> = { gap: true, crack: true, fallen: true };

// The course forgets a gate the moment it is passed. Remember it here for the few metres it
// takes to leave the picture. This is only ever a picture: nothing is saved or tested against it.
let seen: { seed: unknown; at: number; rows: Row[]; past: Row[] } = { seed: 0, at: 0, rows: [], past: [] };
function passing(s: Run): Row[] {
  if (s.crash) return s.rows;
  if (seen.seed !== s.seed || s.distance < seen.at || s.distance - seen.at > 6) {
    seen = { seed: s.seed, at: s.distance, rows: s.rows, past: [] };
  }
  if (seen.rows !== s.rows) {
    const gone = seen.rows.filter((r) => r.at <= s.distance && !r.fork);
    seen.past = [...seen.past.filter((r) => s.distance - r.at < 7), ...gone];
    // Whatever was hit has gone to pieces (see `burst`).
    if (s.flash > 0.4 && gone.length) {
      const row = gone[gone.length - 1]!, lane = Math.round(s.x) + 1;
      if (!holes[row.lanes[lane]!] && row.lanes[lane] !== 'roofgap') {
        const lanes = [...row.lanes] as Row['lanes'];
        lanes[lane] = 'clear';
        seen.past[seen.past.length - 1] = { ...row, lanes };
      }
    }
    seen.rows = s.rows;
  }
  seen.at = s.distance;
  return [...seen.past, ...s.rows];
}

/** Every hole in sight, with the rows of one fallen stretch joined up. */
function openings(rows: Row[], t: number): Hole[] {
  const list: Hole[] = [];
  for (const row of rows) {
    const z = row.at - t;
    if (z > far - 4) break;
    for (let i = 0; i < 3; i++) {
      const kind = row.lanes[i]!;
      if (!holes[kind]) continue;
      const open = kind === 'fallen' && list.find((h) => h.kind === kind && h.lane === i - 1 && z - h.back < 5);
      if (open) open.back = z + DROP;
      else list.push({ near: z - LIP, back: z + DROP, lane: i - 1, kind });
    }
  }
  return list;
}

function road(c: Brush, cam: Camera, land: Land, v: View, gaps: Hole[], pits: Hole[], from: number, to: number) {
  const { split, project, chosen } = cam,
    t = v.t;
  const start = Math.floor((t + Math.max(-5, from)) / stride),
    finish = Math.ceil((t + Math.min(far + 9, to)) / stride);
  function opacity(side: number, n: number) {
    const mist = clamp((far + 9 - (n * stride - t)) / 17);
    return side && side !== chosen ? mist * clamp(split / 5) : mist;
  }
  const runs: Slice[][] = [];
  const open: Record<string, Slice[] | undefined> = {};
  function span(near: number, back: number, n: number) {
    const a = project(near),
      b = project(back),
      forked = near >= split;
    for (const side of forked ? [-1, 1] : [0]) {
      const s: Slice = { a: cam.exit(a, near, side), b: cam.exit(b, back, side), n, side };
      const gap = side && side !== chosen ? undefined : gaps.find((g) => near < g.back - 0.01 && back > g.near + 0.01);
      c.globalAlpha = opacity(side, n);
      if (gap) {
        if (open[side] && land.brink) land.brink(c, s.b, v);
        open[side] = undefined;
        continue;
      }
      const pit = side && side !== chosen ? undefined : pits.find((g) => near < g.back - 0.01 && back > g.near + 0.01);
      if (pit) s.bare = pit.lane;
      let run = open[side];
      if (!run) runs.push((run = open[side] = []));
      run.push(s);
      land.slab(c, s, v);
    }
  }
  const marks = [split, from, to, ...[...gaps, ...pits].flatMap((g) => [g.near, g.back])];
  for (let n = finish; n >= start; n--) {
    const a = stride * n - t,
      b = a + stride;
    const cuts = marks.filter((m) => m > a + 0.001 && m < b - 0.001).sort((p, q) => q - p);
    let back = b;
    for (const near of [...cuts, a]) {
      if (near >= from - 0.01 && back <= to + 0.01) span(near, back, n);
      back = near;
    }
  }
  // The farthest slices are a few pixels tall and still half mist; lines start nearer.
  for (const run of runs) {
    const near = run.filter((s) => s.n * stride - t < far - 6);
    if (!near.length) continue;
    c.globalAlpha = opacity(near[0]!.side, 0);
    land.strips(c, near, v);
  }
  for (const run of runs) {
    for (const s of run) {
      c.globalAlpha = opacity(s.side, s.n);
      for (const edge of [-1, 1]) land.trim(c, s, edge, v);
    }
  }
  c.globalAlpha = 1;
}

function scenery(c: Brush, cam: Camera, land: Land, v: View, from: number, to: number) {
  const step = land.every,
    end = Math.min(44, to);
  for (let i = Math.floor((v.t + end) / step) + 1; i >= Math.floor((v.t - 9) / step); i--) {
    for (const side of [-1, 1]) {
      const z = i * step + side * step * 0.257 - v.t;
      if (z < Math.max(-9, from) || z > end) continue;
      c.globalAlpha = clamp((39 - z) / (land === lands.forest ? 19 : 9));
      if (c.globalAlpha) land.prop(c, v, cam.project(z), side, i);
    }
  }
  c.globalAlpha = 1;
}

interface Prop {
  z: number;
  lane: number;
  kind: Obstacle | 'ember' | 'fork' | 'courier' | 'warning';
  tell?: Row;
}
function cast(s: Run, rows: Row[], gaps: Hole[], t: number): Prop[] {
  const props: Prop[] = [];
  for (const row of rows) {
    const z = row.at - t;
    if (z < -5 || z > far) continue;
    if (row.fork) props.push({ z, lane: 0, kind: 'fork' });
    else
      row.lanes.forEach((kind, i) => {
        if (kind === 'clear' || holes[kind]) return;
        if (kind === 'roofgap') return props.push({ z: z - LIP, lane: i - 1, kind: 'warning' });
        const tell = row.drift?.to === i - 1 ? row : undefined;
        props.push({ z, lane: tell ? driftX(row, t) : i - 1, kind, tell });
      });
  }
  // A plate stands at the near lip of every hole: jump this one, or keep out of that one.
  for (const h of gaps) if (h.near > -4) props.push({ z: h.near, lane: h.lane, kind: h.kind === 'fallen' ? 'fallen' : 'warning' });
  const magnet = s.owned.includes('magnet');
  for (const e of s.trail) {
    const z = e.at - t;
    if (z < 0 || z > far) continue;
    // The magnet leans an ember in the next lane towards the runner over its last few metres.
    const pull = magnet && Math.abs(e.lane - s.x) < 1.5 ? clamp(1 - z / 7) ** 2 : 0;
    props.push({ z, lane: e.lane + (s.x - e.lane) * pull, kind: 'ember' });
  }
  props.push({ z: 0, lane: s.x, kind: 'courier' });
  return props.sort((a, b) => b.z - a.z);
}

function actors(c: Brush, cam: Camera, land: Land, s: Run, clear: number, props: Prop[], from: number, to: number) {
  const size = Math.min(1, cam.lane / 118);
  for (const { z, lane, kind, tell } of props) {
    if (z < from || z >= to) continue;
    const p = cam.project(z);
    c.save();
    c.globalAlpha = clamp((far - z) / 7) * clamp(1 + z / 4.5);
    if (kind === 'fork') {
      c.globalAlpha *= clamp(z / 2);
      const scale = Math.max(p.k, 0.78) * size;
      const gap = Math.max(66 * scale, 1.1 * p.lane);
      const limit = clear / 2 - gap - 62 * scale;
      const center = Math.max(-limit, Math.min(limit, p.x));
      for (const sign of [-1, 1]) {
        c.save();
        c.translate(center + sign * gap, p.y - 55 * p.k);
        c.scale(scale, scale);
        waymark(c, sign < 0, sign < 0 ? s.lane === -1 : s.lane !== -1, grovesToShield(s.groves ?? 0));
        c.restore();
      }
    } else if (kind === 'courier') {
      runner(c, cam, land, s, size);
    } else {
      // The runner can still change exit until the fork. Show the upcoming rows
      // on the selected road only; never put hazards in midair between decks.
      const road = cam.along(z);
      const scale = (road.lane / cam.lane) * size;
      if (tell) telegraph(c, cam, tell, s.distance);
      c.translate(road.x + lane * road.lane, road.y);
      c.scale(scale, scale);
      if (kind === 'ember') {
        shadow(c, 1, 0, 22, 7);
        ember(c, s.distance * 0.61 + z);
      } else if (kind === 'warning') warning(c);
      else hazard(c, kind, s.distance, tell ? tell.drift!.to - lane : 0);
    }
    c.restore();
  }
}

// A barrel or an owl gives its move away: arrows across the road, and a ring where it will stop.
function telegraph(c: Brush, cam: Camera, row: Row, t: number) {
  const z = row.at - t,
    { from, to } = row.drift!;
  if (z < 3 || z > 60) return;
  const alpha = c.globalAlpha;
  const p = cam.along(z),
    now = driftX(row, t),
    way = to - from;
  const jump = moves[row.lanes[to + 1]!] === 'slide';
  c.globalAlpha = alpha * clamp((z - 3) / 5);
  const at = (lane: number) => p.x + lane * p.lane;
  c.lineWidth = Math.max(1.5, 5 * p.k);
  c.strokeStyle = jump ? '#fff0a8' : '#ff8151';
  c.beginPath();
  c.ellipse(at(to), p.y, p.lane * 0.46, p.lane * 0.46 * 0.42, 0, 0, Math.PI * 2);
  c.stroke();
  if (Math.abs(to - now) > 0.12) {
    // Three chevrons chase each other towards the ring.
    const beat = (t * 0.32) % 1;
    for (let i = 0; i < 3; i++) {
      const u = (i + beat) / 3;
      const x = at(from + way * (0.1 + 0.62 * u)),
        w = p.lane * 0.1 * way,
        h = p.lane * 0.13;
      c.globalAlpha = alpha * Math.sin(Math.PI * u) * clamp((z - 3) / 5);
      poly(c, '#ffe28a', x - w, p.y - h, x + w * 0.4, p.y - h, x + w * 1.7, p.y, x + w * 0.4, p.y + h, x - w, p.y + h, x + w * 0.3, p.y);
    }
  }
  c.globalAlpha = alpha;
}

function runner(c: Brush, cam: Camera, land: Land, s: Run, size: number) {
  const x = s.x * cam.lane + cam.project(0).x,
    y = ground - s.jump * 110;
  shadow(c, x + 5, ground + 1, size * (61 - 16 * s.jump), 17 - 4 * s.jump);
  wake(c, s, x, y, size);
  const ride = land === lands.mine ? 'cart' : land === lands.river ? 'raft' : undefined;
  // Blink a little while nothing can hit.
  if (s.flash && !s.crash && Math.floor(s.flash * 14) % 2) c.globalAlpha *= 0.55;
  drawCourier(c, s, x, y, 125 * size, ride);
  c.globalAlpha = 1;
  if (s.flash) burst(c, x, y, size, 1 - s.flash / 0.45);
}

// Morning, then sunset, the first time through the forest; lantern light the next.
const ROUND = PLACE * places.length;
const hourAt = (m: number) => (Math.floor(m / ROUND) % 2 ? 2 : m % ROUND < 300 ? 0 : 1);

export function paintWorld(c: CanvasRenderingContext2D, s: Run, bleed?: Bleed): void {
  const width = c.canvas.width / 2,
    half = width / 2,
    t = s.distance;
  // The path is measured on the clear glass; the scenery runs on behind the notch.
  const clear = width - 2 * (bleed?.side ?? 0),
    cam = camera(s, clear);
  // A run that ended before there were places keeps the forest it ran through.
  const seam = s.era ? seamNear(t) : undefined;
  const near = !s.era ? 'forest' : seam ? seam.from : placeAt(t).id;
  const hour = s.era ? hourAt(t) : Math.floor(t / 300) % 3;
  const v: View = { half, top: bleed?.top ?? 0, bottom: bleed?.bottom ?? 0, t, pan: cam.pan, lane: cam.lane, hour };
  const rows = passing(s);
  const gaps = openings(rows, t);
  const breaks: Hole[] = rows.filter((r) => r.lanes[1] === 'roofgap')
    .map((r) => ({ near: r.at - t - LIP, back: r.at - t + DROP, lane: 0, kind: 'roofgap' }));
  const pits = gaps.filter((g) => g.kind === 'fallen');
  const props = cast(s, rows, gaps, t);
  function layer(land: Land, v: View, from: number, to: number) {
    scenery(c, cam, land, v, from, to);
    road(c, cam, land, v, breaks, pits, from, to);
    for (const h of gaps.slice().reverse()) if (h.near < to && h.back > from) hole(c, cam, h, Math.max(from, -5));
    actors(c, cam, land, s, clear, props, from, to);
  }

  c.save();
  c.translate(half, 0);
  c.lineCap = c.lineJoin = 'round';
  let land = lands[near];
  land.far(c, v);
  if (seam) {
    // Through the gateway: the next place is painted inside its arch, which opens until it
    // is the whole screen.
    const z = seam.at - t;
    const next = lands[seam.to];
    gateway(c, cam.along(z), z, v, seam, () => {
      const ahead = { ...v, hour: hourAt(seam.at + 20) };
      next.far(c, ahead);
      layer(next, ahead, z, Infinity);
    });
    layer(land, z < 0 ? { ...v, hour: hourAt(seam.at - 20) } : v, -Infinity, z);
    if (z < 0) land = next;
  } else layer(land, v, -Infinity, Infinity);
  if (s.chase) beast(c, s, cam.lane, v);
  sparks(c, v, s.speed, land.streak);
  c.fillStyle = wash(c, 699, 800, ...land.shade);
  c.fillRect(-half, 699, width, 101 + v.bottom);
  c.restore();
}
