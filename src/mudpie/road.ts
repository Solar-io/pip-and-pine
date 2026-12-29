// The circuit itself: worn dirt, puddles, ramps and the barrier. Painted once for each screen shape.
import { sow } from '../surround';
import { type Ramp, type Track, onFork, pointAt, project } from '../trucks';
import type { Hazard } from './tracks';
import { type Brush, LIFT, TAU, darker, disc, fade, key, lighter, mix, oval, pond, shape, sheet, weave } from './ink';
import type { View } from './layout';
import type { Theme } from './themes';

export interface Post {
  x: number; // screen
  y: number;
  angle: number; // along the barrier, on screen
  south: boolean; // stands between the lane and the viewer, so it hides wheels rather than being hidden
  run: number; // which barrier it belongs to
  n: number;
}
/** Evenly spaced places along the edge of the lanes, missing out the mouths of crossings. */
export function posts(track: Track, view: View, offset: number, gap: number): Post[] {
  const out: Post[] = [];
  let run = 0;
  for (const side of [-1, 1]) {
    let since = gap,
      open = false,
      n = 0;
    let last: { x: number; y: number } | undefined;
    for (let s = 0; s < track.length; s += 0.35) {
      const p = pointAt(track, s);
      const angle = Math.atan2(
        pointAt(track, s + 1.4).y - pointAt(track, s - 1.4).y,
        pointAt(track, s + 1.4).x - pointAt(track, s - 1.4).x,
      );
      const at = { x: p.x - Math.sin(angle) * side * offset, y: p.y + Math.cos(angle) * side * offset };
      // Missing out the mouths of short cuts too.
      if (project(track, at).dist < offset - 0.12 || (track.forks ?? []).some((f) => onFork(f, at).dist < f.width / 2 + 1)) {
        open = false;
        last = undefined;
        continue;
      }
      if (!open) {
        open = true;
        run++;
        n = 0;
        since = gap;
      }
      if (last) since += Math.hypot(at.x - last.x, at.y - last.y);
      last = at;
      if (since < gap) continue;
      since -= gap;
      const shown = view.shown(angle);
      out.push({ x: view.x(at), y: view.y(at), angle: shown, south: Math.cos(shown) * side > -0.15, run, n: n++ });
    }
  }
  // Short cuts get the same edging on whatever stands clear of the loop.
  for (const fork of track.forks ?? [])
    for (const side of [-1, 1]) {
      const close = gap * 0.75;
      let since = close,
        n = 0;
      run++;
      for (let i = 1; i < fork.points.length; i++) {
        const p = fork.points[i - 1],
          q = fork.points[i],
          angle = Math.atan2(q.y - p.y, q.x - p.x),
          len = Math.hypot(q.x - p.x, q.y - p.y);
        for (let d = 0; d < len; d += 0.35) {
          const at = { x: p.x + Math.cos(angle) * d - Math.sin(angle) * side * (fork.width / 2 + 0.8), y: p.y + Math.sin(angle) * d + Math.cos(angle) * side * (fork.width / 2 + 0.8) };
          since += 0.35;
          // Clear of the loop, and not inside its own bend.
          if (since < close || project(track, at).dist < track.width / 2 + 0.1 || onFork(fork, at).dist < fork.width / 2 + 0.2) continue;
          since = 0;
          const shown = view.shown(angle);
          out.push({ x: view.x(at), y: view.y(at), angle: shown, south: Math.cos(shown) * side > -0.15, run, n: n++ });
        }
      }
    }
  return out;
}

export function road(track: Track, view: View, theme: Theme, ratio: number): HTMLCanvasElement {
  const [canvas, c] = sheet(view.w * ratio, view.h * ratio);
  c.scale(ratio, ratio);
  const u = view.k,
    W = track.width * u;
  const lane = new Path2D();
  track.points.forEach((p) => lane.lineTo(view.x(p), view.y(p)));
  lane.closePath();
  c.lineJoin = 'round';
  const cuts = (track.forks ?? []).map((fork) => {
    const path = new Path2D();
    for (const p of fork.points) path.lineTo(view.x(p), view.y(p));
    return { path, width: fork.width * u };
  });
  c.lineCap = 'round';
  const band = (width: number, ink: string) => {
    c.lineWidth = width;
    c.strokeStyle = ink;
    c.stroke(lane);
    for (const cut of cuts) {
      c.lineWidth = (cut.width * width) / W;
      c.stroke(cut.path);
    }
  };
  // Sunk below the grass: the bank on the sunny side throws its shade across the edge.
  band(W, darker(theme.rut, 0.25));
  c.globalCompositeOperation = 'source-atop';
  for (const [t, alpha] of [[0.1, 0.35], [0.2, 0.5], [0.32, 0.65], [0.44, 1]]) {
    c.save();
    c.translate(u * 1.9 * t, u * 2.3 * t);
    band(W, fade(theme.dirt, alpha));
    c.restore();
  }
  for (let i = 0; i < 5; i++) band(W * (0.8 - i * 0.14), fade(theme.crown, 0.13));

  // Every lap anybody ever drove here: long combed lines, thickest on the way into the bends.
  const next = sow(track.points.length * 77 + Math.round(track.length));
  const n = track.points.length;
  const line = track.points.map((p, i) => {
    const q = track.points[(i + 1) % n],
      o = track.points[(i + n - 1) % n];
    const angle = Math.atan2(q.y - o.y, q.x - o.x);
    const far = track.points[(i + 6) % n],
      back = track.points[(i + n - 6) % n];
    const bend = Math.atan2(far.y - p.y, far.x - p.x) - Math.atan2(p.y - back.y, p.x - back.x);
    return { p, angle, bend: Math.atan2(Math.sin(bend), Math.cos(bend)) };
  });
  c.lineCap = 'round';
  const comb = (count: number, spread: number, pull: number, ink: () => string, width: () => number) => {
    for (let k = 0; k < count; k++) {
      const start = Math.floor(next() * n),
        length = 8 + Math.floor(next() * 34);
      const across = (next() * 2 - 1) * spread,
        wave = next() * TAU,
        sway = 0.02 + next() * 0.05;
      c.strokeStyle = ink();
      c.lineWidth = width() * u;
      c.beginPath();
      for (let i = 0; i <= length; i++) {
        const { p, angle, bend } = line[(start + i) % n];
        const d = (Math.max(-0.92, Math.min(0.92, across + Math.sin(wave + i * 0.16) * sway + bend * pull)) * track.width) / 2;
        const at = { x: p.x - Math.sin(angle) * d, y: p.y + Math.cos(angle) * d };
        c.lineTo(view.x(at), view.y(at));
      }
      c.stroke();
    }
  };
  comb(90, 0.95, 0.1, () => fade(next() < 0.5 ? theme.rut : lighter(theme.crown, 0.35), 0.07 + next() * 0.09), () => 0.18 + next() * 0.4);
  comb(46, 0.3, 0.34, () => fade(theme.rut, 0.1 + next() * 0.1), () => 0.4 + next() * 0.35);
  comb(34, 0.32, 0.34, () => fade(lighter(theme.crown, 0.5), 0.12 + next() * 0.1), () => 0.12 + next() * 0.14);

  // Soft shoulders of loose earth, clods and stones.
  for (let k = 0; k < track.length * 2.4; k++) {
    const { p, angle } = line[Math.floor(next() * n)];
    const edge = next() < 0.72,
      side = next() < 0.5 ? -1 : 1;
    const d = (edge ? side * (0.8 + next() * 0.18) : next() * 1.6 - 0.8) * (track.width / 2),
      along = next() * 2;
    const at = { x: p.x - Math.sin(angle) * d + Math.cos(angle) * along, y: p.y + Math.cos(angle) * d + Math.sin(angle) * along };
    const x = view.x(at),
      y = view.y(at),
      r = u * (edge ? 0.14 + next() * 0.3 : 0.08 + next() * 0.14);
    oval(c, x + r * 0.5, y + r * 0.6, r * 1.1, r * 0.8, fade(theme.rut, 0.45));
    oval(c, x, y, r, r * 0.75, next() < 0.55 ? mix(theme.dirt, theme.rut, 0.35) : theme.crown);
  }
  paint(c, track, view, theme);
  slicks(c, track, view);
  weave(c, 'cloud', u * 0.24, 0.42, view.w, view.h);
  weave(c, 'grit', Math.max(0.5, u * 0.085), 0.62, view.w, view.h);
  for (const [i, patch] of track.patches.entries()) puddle(c, view.x(patch), view.y(patch), patch.r * u, patch.kind === 'mud' ? theme.mud : theme.water, patch.kind === 'mud', theme, i);
  // Everything off the lanes is cut away: drawn first as one shape, so the lanes add up.
  const [mask, m] = sheet(view.w * ratio, view.h * ratio);
  m.scale(ratio, ratio);
  m.lineJoin = m.lineCap = 'round';
  m.lineWidth = W;
  m.strokeStyle = '#000';
  m.stroke(lane);
  for (const cut of cuts) {
    m.lineWidth = cut.width;
    m.stroke(cut.path);
  }
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(mask, 0, 0, view.w, view.h);
  mask.width = mask.height = 0;
  return canvas;
}

/** Flat things painted on the lane: black oil and the boost chevrons. */
function slicks(c: Brush, track: Track & { hazards?: Hazard[] }, view: View) {
  const u = view.k;
  for (const [n, h] of (track.hazards ?? []).entries()) {
    const x = view.x(h),
      y = view.y(h);
    if (h.kind === 'oil') {
      const r = h.r * u * 1.15;
      pond(c, x, y, r * 1.14, r * 0.96, 0.4, n + 3, '#0d0a10');
      pond(c, x, y, r, r * 0.82, 0.4, n + 3, '#2a2233');
      c.lineWidth = Math.max(1, r * 0.12);
      for (const [q, ink] of [[0.66, '#b46be0'], [0.46, '#5fd0c0'], [0.27, '#f0d36a']] as const) {
        c.strokeStyle = fade(ink, 0.85);
        c.beginPath();
        c.ellipse(x - r * 0.08, y, r * q, r * q * 0.7, -0.4, 2.9, 5.6);
        c.stroke();
      }
    } else if (h.kind === 'pad') {
      c.save();
      c.translate(x, y);
      c.rotate(view.shown(h.angle));
      c.scale(u, u);
      c.fillStyle = key;
      c.beginPath();
      c.roundRect(-3, -2.2, 6, 4.4, 0.8);
      c.fill();
      for (const [i, ink] of ['#ffd02e', '#ff9a2e', '#ffd02e'].entries()) {
        const at = -2.4 + i * 1.7;
        c.fillStyle = ink;
        shape(c, [at, -1.7, at + 0.8, -1.7, at + 1.8, 0, at + 0.8, 1.7, at, 1.7, at + 1, 0]);
      }
      c.restore();
    }
  }
  // An arrow at the mouth of each short cut says it is worth a look.
  for (const fork of track.forks ?? []) {
    const [a, b] = [fork.points[0], fork.points[1]];
    c.save();
    c.translate(view.x({ x: a.x + (b.x - a.x) * 0.75, y: a.y + (b.y - a.y) * 0.75 }), view.y({ x: a.x + (b.x - a.x) * 0.75, y: a.y + (b.y - a.y) * 0.75 }));
    c.rotate(view.shown(Math.atan2(b.y - a.y, b.x - a.x)));
    c.scale(u, u);
    c.fillStyle = 'rgba(255,246,220,.85)';
    shape(c, [-1.4, -0.7, 0.2, -0.7, 0.2, -1.8, 2.4, 0, 0.2, 1.8, 0.2, 0.7, -1.4, 0.7]);
    c.restore();
  }
}

/** Whitewash on the dirt: the chequered line, the grid and the arrows that say which way round. */
function paint(c: Brush, track: Track, view: View, theme: Theme) {
  const u = view.k,
    chalk = lighter(theme.crown, 0.75);
  const on = (s: number, draw: () => void) => {
    const p = pointAt(track, s);
    c.save();
    c.translate(view.x(p), view.y(p));
    c.rotate(view.shown(p.angle));
    c.scale(u, u);
    draw();
    c.restore();
  };
  const cells = 10,
    size = track.width / cells;
  on(0, () => {
    c.fillStyle = fade(chalk, 0.95);
    c.fillRect(-size, -track.width / 2, size * 2, track.width);
    c.fillStyle = fade(key, 0.88);
    for (let i = 0; i < cells * 2; i++) if ((i + Math.floor(i / cells)) % 2) c.fillRect(i < cells ? -size : 0, (i % cells) * size - track.width / 2, size, size);
  });
  for (const [back, side] of [[4, -1], [4, 1], [9, -1], [9, 1]])
    on(track.length - back, () => {
      c.strokeStyle = fade(chalk, 0.6);
      c.lineWidth = 0.3;
      const y = side * track.width * 0.2;
      c.beginPath();
      c.moveTo(1.6, y - 2.2);
      c.lineTo(3.3, y - 2.2);
      c.lineTo(3.3, y + 2.2);
      c.lineTo(1.6, y + 2.2);
      c.stroke();
    });
  const arrow = (s: number) =>
    on(s, () => {
      c.fillStyle = fade(chalk, 0.5);
      for (const x of [-2.2, 0, 2.2]) shape(c, [x, -2.1, x + 0.9, -2.1, x + 2.3, 0, x + 0.9, 2.1, x, 2.1, x + 1.4, 0]);
    });
  for (const s of [0.09, 0.45, 0.78]) {
    const at = s * track.length;
    // Never on a ramp or under a puddle.
    const spot = [0, 6, -6, 12, -12, 18].map((d) => at + d).find((d) => {
      const p = pointAt(track, d);
      return [...track.ramps, ...track.patches, ...((track as Track & { hazards?: Hazard[] }).hazards ?? [])].every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 9);
    });
    if (spot !== undefined) arrow(spot);
  }
}

function puddle(c: Brush, x: number, y: number, r: number, [deep, lit]: [string, string], thick: boolean, theme: Theme, seed: number) {
  const slack = 0.26; // close to the circle that counts
  pond(c, x, y, r * 1.2, r * 1.12, slack, seed + 5, fade(theme.rut, 0.3));
  pond(c, x, y, r * 1.08, r * 1.02, slack, seed + 5, fade(theme.rut, 0.65));
  pond(c, x, y, r, r * 0.94, slack, seed + 5, darker(deep, 0.2));
  pond(c, x + r * 0.05, y + r * 0.08, r * 0.92, r * 0.84, slack, seed + 5, deep);
  const next = sow(seed * 91 + 7);
  if (thick) {
    for (let i = 0; i < 9; i++) {
      const a = next() * TAU,
        d = Math.sqrt(next()) * r * 0.68,
        s = r * (0.1 + next() * 0.2);
      oval(c, x + Math.cos(a) * d, y + Math.sin(a) * d, s * 1.5, s * 0.7, fade(lit, 0.35), next() - 0.5);
      oval(c, x + Math.cos(a) * d + s * 0.1, y + Math.sin(a) * d + s * 0.16, s * 1.4, s * 0.55, fade(deep, 0.9), next() - 0.5);
    }
    for (let i = 0; i < 6; i++) oval(c, x + (next() - 0.62) * r * 1.1, y + (next() - 0.68) * r * 1.1, r * (0.05 + next() * 0.08), r * 0.03, fade('#ffe6c4', 0.7), -0.4);
  } else {
    pond(c, x - r * 0.04, y - r * 0.02, r * 0.78, r * 0.66, slack, seed + 5, fade(lit, 0.24));
    pond(c, x - r * 0.1, y - r * 0.1, r * 0.5, r * 0.4, slack, seed + 6, fade(lit, 0.3));
    c.strokeStyle = fade('#ffffff', 0.55);
    c.lineWidth = Math.max(0.7, r * 0.045);
    for (const [q, from] of [[0.76, 3.5], [0.5, 3.9]]) {
      c.beginPath();
      c.ellipse(x, y, r * q, r * q * 0.9, 0, from, from + 1);
      c.stroke();
    }
  }
}

/** A timber-lipped earth ramp. The surface climbs the screen as the trucks do. */
export function ramp(c: Brush, r: Ramp, view: View, theme: Theme) {
  const u = view.k,
    up = r.height * LIFT * u;
  const at = (along: number, side: number) => {
    const p = { x: r.x + Math.cos(r.angle) * along - Math.sin(r.angle) * side, y: r.y + Math.sin(r.angle) * along + Math.cos(r.angle) * side };
    return [view.x(p), view.y(p)] as const;
  };
  const half = r.width / 2 - 0.25;
  const [fl, fr, ll, lr] = [at(0, -half), at(0, half), at(r.length, -half), at(r.length, half)];
  const [sl, sr] = [at(r.length + 3.2, -half), at(r.length + 3.2, half)];
  // The drop on the far side, in shadow.
  const g = c.createLinearGradient((ll[0] + lr[0]) / 2, (ll[1] + lr[1]) / 2, (sl[0] + sr[0]) / 2, (sl[1] + sr[1]) / 2);
  g.addColorStop(0, 'rgba(34,14,12,.62)');
  g.addColorStop(1, 'rgba(34,14,12,0)');
  c.fillStyle = g;
  shape(c, [...ll, ...lr, ...sr, ...sl]);
  const wall = darker(theme.rut, 0.15);
  shape(c, [...fl, ...ll, ll[0], ll[1] - up], wall);
  shape(c, [...fr, ...lr, lr[0], lr[1] - up], darker(wall, 0.2));
  shape(c, [...ll, ...lr, lr[0], lr[1] - up, ll[0], ll[1] - up], darker(theme.rut, 0.4));
  const face = c.createLinearGradient((fl[0] + fr[0]) / 2, (fl[1] + fr[1]) / 2, (ll[0] + lr[0]) / 2, (ll[1] + lr[1]) / 2 - up);
  face.addColorStop(0, fade(theme.dirt, 0));
  face.addColorStop(0.18, mix(theme.dirt, theme.rut, 0.32));
  face.addColorStop(0.55, theme.crown);
  face.addColorStop(1, lighter(theme.crown, 0.45));
  c.fillStyle = face;
  shape(c, [...fl, ...fr, lr[0], lr[1] - up, ll[0], ll[1] - up]);
  const on = (along: number, side: number) => {
    const [x, y] = at(along, side * half);
    return [x, y - (up * along) / r.length] as const;
  };
  c.fillStyle = fade(theme.paint[1], 0.85);
  for (const side of [-0.52, 0.02, 0.56]) {
    const wide = 0.13;
    for (const start of [0.24, 0.5])
      shape(c, [
        ...on(r.length * start, side - wide), ...on(r.length * (start + 0.13), side - wide), ...on(r.length * (start + 0.36), side),
        ...on(r.length * (start + 0.13), side + wide), ...on(r.length * start, side + wide), ...on(r.length * (start + 0.22), side),
      ]);
  }
  // Striped lip: the last thing to line up on.
  const teeth = 12;
  for (let i = 0; i < teeth; i++) {
    const a = -1 + (2 * i) / teeth,
      b = a + 2 / teeth;
    shape(c, [...on(r.length * 0.89, a), ...on(r.length * 0.89, b), ...on(r.length, b), ...on(r.length, a)], i % 2 ? key : '#fff1cf');
  }
}

/** One length of barrier. North banks are painted under the trucks and south banks over them. */
export function barrier(c: Brush, p: Post, u: number, theme: Theme) {
  const ink = theme.paint[Math.floor(p.n / (theme.fence === 'tyre' ? 3 : 1)) % 2];
  if (theme.fence === 'tyre') {
    const r = 0.92 * u,
      up = 0.72 * u;
    oval(c, p.x + u * 0.55, p.y + u * 0.6, r * 1.12, r * 0.95, 'rgba(30,14,12,.3)');
    disc(c, p.x, p.y, r, '#1f1613');
    c.fillRect(p.x - r, p.y - up, r * 2, up);
    disc(c, p.x, p.y - up * 0.5, r * 0.98, darker(ink, 0.42));
    disc(c, p.x, p.y - up, r, key);
    disc(c, p.x, p.y - up, r * 0.88, ink);
    disc(c, p.x, p.y - up, r * 0.46, darker(ink, 0.35));
    disc(c, p.x + r * 0.04, p.y - up + r * 0.08, r * 0.36, '#241712');
    c.strokeStyle = fade('#ffffff', 0.5);
    c.lineWidth = Math.max(0.5, r * 0.13);
    c.beginPath();
    c.arc(p.x, p.y - up, r * 0.7, 3.3, 4.9);
    c.stroke();
    return;
  }
  const [long, deep, tall] = theme.fence === 'log' ? [3.3, 1.05, 0.9] : theme.fence === 'brick' ? [2.1, 1.25, 1] : [2.3, 1.5, 0.8];
  const up = tall * u;
  const box = (dx: number, dy: number, w: number, h: number, fill: string, round: number) => {
    c.save();
    c.translate(p.x + dx, p.y + dy);
    c.rotate(p.angle);
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect((-w * u) / 2, (-h * u) / 2, w * u, h * u, round * u);
    c.fill();
    c.restore();
  };
  if (theme.fence === 'snow') {
    // Heaped snow with a painted slat standing in it.
    box(u * 0.45, u * 0.55, 2.7, 1.9, 'rgba(44,66,92,.24)', 0.9);
    for (const [t, shade] of [[0, '#a9c3d2'], [0.5, '#cbdde5'], [1, '#f9fcfa']] as const) box(0, -up * t * 0.8, 2.6 - t * 0.35, 1.75 - t * 0.5, shade, 0.8 - t * 0.15);
    box(0, -up * 1.1, 1.75, 0.62, key, 0.16);
    box(0, -up * 1.3, 1.65, 0.52, ink, 0.14);
    return;
  }
  const round = theme.fence === 'log' ? 0.5 : 0.1;
  box(u * 0.5, u * 0.55, long + 0.1, deep, 'rgba(30,14,12,.32)', round);
  box(0, 0, long, deep, key, round);
  for (let t = 0.2; t < 1; t += 0.2) box(0, -up * t, long, deep, darker(ink, 0.5 - t * 0.15), round);
  box(0, -up, long, deep, key, round);
  box(0, -up, long - 0.18, deep - 0.18, ink, round * 0.85);
  box(0, -up - deep * u * 0.16, long - 0.5, deep * 0.24, lighter(ink, 0.45), 0.1);
  if (theme.fence === 'log') {
    for (const end of [-1, 1]) {
      const x = p.x + Math.cos(p.angle) * end * long * 0.46 * u,
        y = p.y + Math.sin(p.angle) * end * long * 0.46 * u - up;
      disc(c, x, y, 0.5 * u, key);
      disc(c, x, y, 0.38 * u, '#eacb94');
      disc(c, x, y, 0.16 * u, '#a7763f');
    }
  }
}
