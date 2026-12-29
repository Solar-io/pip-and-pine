import { courses, sample, type Feature, type Sample } from '../circuit';
import { drivers, type Item } from '../grid';
import { bramble, clap, owlFall, owlLock } from '../drive/items';
import { type Paint } from './orchard';
import { near, tau, type View } from './view';

function boulder(v: View, p: Sample, x: number) {
  v.shadow(p, x, 2.3, 1.78);
  // Irregular granite prism; the front carries an enamel warning triangle.
  const at = (a: number, y: number, z: number) =>
    v.at(
      { ...p, x: p.x + Math.sin(p.heading) * z, z: p.z + Math.cos(p.heading) * z },
      x + a,
      y + z * p.grade,
    );
  const a = at(-1.95, 0.01, -0.45),
    b = at(-1.23, 1.58, -0.55),
    d = at(-0.62, 2.12, 0.6),
    e = at(0.85, 1.92, 0.87);
  const f = at(1.61, 1.18, 0.32),
    g = at(1.96, 0, 0.1),
    h = at(0.78, 0, -1.35),
    i = at(0.91, 1.47, -0.9),
    j = at(-0.98, 0, -1.29);
  v.face('#383049', [a, b, d, e, f, g, h, j], true);
  v.face('#967e87', [b, d, e, i], true);
  v.face('#c1a191', [b, d, e], true);
  v.face('#594556', [i, e, f, g, h], true);
  v.face('#70596a', [a, b, i, j], true);
  v.face('#433848', [h, j, i], true);
  const mark = (x: number, y: number) => at(x, y, -1.39 + y * 0.32);
  v.face('#ff4f27', [mark(-0.96, 0.09), mark(0, 1.7), mark(0.96, 0.09)]);
  v.face('#ffd84d', [mark(-0.73, 0.21), mark(0, 1.48), mark(0.73, 0.21)]);
  v.face('#3c2941', [mark(-0.12, 1.14), mark(0.12, 1.14), mark(0.08, 0.62), mark(-0.08, 0.62)]);
  v.face('#3c2941', [mark(-0.1, 0.51), mark(0.1, 0.51), mark(0.1, 0.31), mark(-0.1, 0.31)]);
}

const enamel = {
  boost: ['#ac3d07', '#ff9814', '#ffea39'],
  shield: ['#0045b7', '#008ef7', '#32edff'],
  sting: ['#782092', '#d630b1', '#ff635c'],
  box: ['#402071', '#8250e8', '#c9b2ff'],
  bramble: ['#1f4a1c', '#4b962b', '#bdea6c'],
  drum: ['#6e2212', '#cf4a28', '#ffb477'],
  kite: ['#09595f', '#10a39c', '#92f2dc'],
  owl: ['#453019', '#946433', '#f2d292'],
};
// Also worn on the back of a kart that is holding the item.
export function medallion(v: View, kind: keyof typeof enamel & (Item | 'boost' | 'box')) {
  const colors = enamel[kind];
  v.oval(colors[0], 0, 0, 1.29);
  v.oval('#fffef1', 0, 0, 1.18);
  v.oval(colors[1], 0, 0, 1.04);
  v.oval(colors[2], 0, -0.14, 0.94, 0.8);
  if (kind === 'boost') {
    v.poly(
      '#bb4124',
      [-0.18, -0.89, 0.63, -0.89, 0.1, -0.2, 0.75, -0.2, -0.46, 0.99, -0.14, 0.22, -0.74, 0.22],
    );
    v.poly(
      '#fff9de',
      [-0.17, -0.81, 0.47, -0.81, -0.05, -0.1, 0.49, -0.1, -0.32, 0.73, -0.03, 0.12, -0.56, 0.12],
    );
  } else if (kind === 'shield') {
    v.poly('#193c8f', [0, -0.88, 0.81, -0.57, 0.68, 0.39, 0, 0.96, -0.68, 0.39, -0.81, -0.57]);
    v.poly('#fffef6', [0, -0.74, 0.66, -0.48, 0.54, 0.32, 0, 0.78, -0.54, 0.32, -0.66, -0.48]);
    v.poly('#1eb4f8', [0, -0.58, 0.48, -0.37, 0.39, 0.24, 0, 0.58]);
  } else if (kind === 'box') {
    // A question mark: the box does not say what is inside.
    v.poly(
      '#fffef6',
      [-0.55, -0.3, -0.5, -0.68, -0.2, -0.86, 0.22, -0.86, 0.52, -0.64, 0.55, -0.26, 0.17, 0.08, 0.15, 0.34,
        -0.17, 0.34, -0.17, -0.04, 0.2, -0.32, 0.17, -0.52, -0.05, -0.58, -0.23, -0.48, -0.25, -0.3],
    );
    v.oval('#fffef6', -0.01, 0.66, 0.19);
  } else if (kind === 'bramble') {
    bur(v, '#20401a', 0, 0, 0.92);
    bur(v, '#d9f59a', 0, 0, 0.56);
    for (const [x, y] of [[-0.18, -0.12], [0.2, 0], [-0.05, 0.22]]) v.oval('#8e2457', x, y, 0.16);
  } else if (kind === 'drum') {
    v.poly('#47160d', [-0.76, -0.38, 0.76, -0.38, 0.62, 0.66, -0.62, 0.66]);
    v.poly('#ffdc32', [-0.64, -0.3, -0.38, -0.3, 0, 0.4, 0.38, -0.3, 0.64, -0.3, 0.14, 0.6, -0.14, 0.6]);
    v.oval('#47160d', 0, -0.4, 0.78, 0.27);
    v.oval('#fff5df', 0, -0.42, 0.66, 0.18);
  } else if (kind === 'kite') {
    v.poly('#063f43', [0, -0.95, 0.66, -0.25, 0, 0.55, -0.66, -0.25]);
    v.poly('#ffdc32', [0, -0.8, 0.52, -0.25, 0, -0.25]);
    v.poly('#ff5d43', [0, -0.25, -0.52, -0.25, 0, -0.8]);
    v.poly('#fffef6', [-0.52, -0.25, 0.52, -0.25, 0, 0.4]);
    for (const y of [0.66, 0.88]) v.poly('#063f43', [-0.2, y - 0.1, 0, y, 0.2, y - 0.1, 0.2, y + 0.1, 0, y, -0.2, y + 0.1]);
  } else if (kind === 'owl') {
    owl(v, 0, 0, 0.9);
  } else {
    for (const k of [-1, 1]) v.oval('#fff3eb', k * 0.41, -0.24, 0.42, 0.48);
    v.poly('#452048', [-0.62, -0.16, 0, -0.55, 0.62, -0.16, 0.57, 0.41, 0, 0.95, -0.57, 0.41]);
    v.poly('#ffdc32', [-0.62, -0.16, 0.62, -0.16, 0.58, 0.14, -0.58, 0.14]);
    v.poly('#ffdc32', [-0.5, 0.36, 0.5, 0.36, 0, 0.78]);
    for (const k of [-1, 1]) v.oval('#412047', k * 0.23, -0.26, 0.088);
  }
}
function bur(v: View, color: string, x: number, y: number, r: number) {
  v.poly(
    color,
    Array.from({ length: 18 }, (_, i) => {
      const a = (tau * i) / 18,
        k = i % 2 ? r * 0.55 : r;
      return [x + Math.cos(a) * k, y + Math.sin(a) * k];
    }).flat(),
  );
}
// Face-on, about two units across at size 1.
function owl(v: View, x: number, y: number, k: number) {
  const shape = (color: string, xy: number[]) => v.poly(color, xy.map((n, i) => (i % 2 ? y : x) + n * k));
  shape('#3a2714', [-0.66, -0.86, -0.26, -0.6, 0.26, -0.6, 0.66, -0.86, 0.66, 0.3, 0.3, 0.86, -0.3, 0.86, -0.66, 0.3]);
  for (const side of [-1, 1]) {
    v.oval('#fff5d6', x + side * 0.29 * k, y - 0.2 * k, 0.29 * k);
    v.oval('#ffb319', x + side * 0.27 * k, y - 0.2 * k, 0.17 * k);
    v.oval('#241708', x + side * 0.26 * k, y - 0.2 * k, 0.08 * k);
  }
  shape('#ff9a1f', [-0.13, 0.02, 0.13, 0.02, 0, 0.3]);
}
function prize(v: View, f: Feature, p: Sample, x: number) {
  if (f.kind === 'rock') return boulder(v, p, x);
  if (f.kind === 'ramp' || f.kind === 'pad') return;
  const { c, s } = v,
    colors = enamel[f.kind],
    phase = s.time * 2.6 + f.at;
  v.shadow(p, x, 1.2, 0.88, colors[0] + '70');
  v.shadow(p, x, 0.82, 0.6, colors[2]);
  const center = v.at(p, x, 1.84 + 0.16 * Math.sin(phase));
  if (center.z < near) return;
  // Slow swivel with a face-on medallion so none of the glyphs ever read edge-on.
  const pt = v.screen(center),
    sn = Math.sin(phase) * 0.61,
    cs = Math.sqrt(1 - sn * sn);
  const corner = (k: number, z: number) => {
    const a = ((k + 0.5) * tau) / 8;
    return v.at(
      p,
      x + 1.39 * Math.cos(a) * cs + z * sn,
      1.39 * Math.sin(a) + 1.84 + 0.16 * Math.sin(phase) + z * 0.28,
    );
  };
  const back = Array.from({ length: 8 }, (_, k) => corner(k, 0.59));
  const front = back.map((_, k) => corner(k, -0.59));
  v.face(colors[0], back, true);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    v.face(colors[i % 3], [back[i], front[i], front[j], back[j]], true);
  }
  v.face('#fffbe6', front, true);
  c.save();
  c.translate(pt.x, pt.y);
  c.scale(pt.scale, pt.scale);
  medallion(v, f.kind);
  for (let i = 0; i < 3; i++) {
    const x = Math.sin(phase + i * 2.2) * 1.69,
      y = Math.cos(phase + i * 2.2) * 1.57;
    v.poly('#fffbed', [
      x - 0.19,
      y,
      x - 0.047,
      y - 0.038,
      x,
      y - 0.28,
      x + 0.047,
      y - 0.038,
      x + 0.19,
      y,
      x + 0.047,
      y + 0.038,
      x,
      y + 0.28,
      x - 0.047,
      y + 0.038,
    ]);
  }
  c.restore();
}
function patch(v: View, p: Sample, x: number, age: number) {
  v.shadow(p, x, 1.75, 1.45, '#1f2b16a0');
  const center = v.at(p, x, 0.5);
  if (center.z < near) return;
  const pt = v.screen(center);
  v.c.save();
  v.c.translate(pt.x, pt.y);
  v.c.scale(pt.scale, pt.scale);
  for (const [dx, dy, r] of [[-0.9, 0.1, 0.72], [0.85, 0.15, 0.66], [0, -0.2, 0.95]]) {
    bur(v, '#1f4a1c', dx, dy, r);
    bur(v, age % 1 > 0.5 ? '#6fb23a' : '#57992f', dx, dy, r * 0.68);
    v.oval('#c22d6a', dx + 0.1, dy - 0.06, 0.15);
  }
  v.c.restore();
}

// The patches, the drum ring and the owl: everything an item leaves in the world.
function tricks(v: View, queue: Paint) {
  const s = v.s;
  const place = (distance: number, lane: number, draw: (p: Sample, x: number) => void, reach = 145) => {
    const p = sample(s.course, distance),
      x = lane * p.width,
      foot = v.at(p, x);
    if (foot.z > 2 && foot.z < reach && v.visible(foot, 9)) queue(foot.z, () => draw(p, x));
  };
  for (const [at, lane, left] of s.drops ?? []) place(at, lane, (p, x) => patch(v, p, x, bramble - left));
  if (s.ring) {
    const [at, lane, left] = s.ring,
      r = 2 + 14 * (1 - left / clap);
    place(at, lane, (p, x) => {
      v.c.save();
      v.c.globalAlpha = Math.min(1, left * 3);
      v.shadow(p, x, r, r, '#ffdc3268');
      v.shadow(p, x, r * 0.62, r * 0.62, '#fff8dd70');
      v.c.restore();
    });
  }
  if (s.owl) {
    const [id, left, lane] = s.owl,
      d = drivers(s)[id];
    place(d.distance + 1, lane, (p, x) => {
      const locked = left <= owlLock;
      // The shadow is the warning: it stops following, and you steer out of it.
      v.shadow(p, x, 2.9, 2.4, locked ? '#ff1f3dcc' : '#2b154866');
      const center = v.at(p, x, 2.2 + (7 * left) / owlFall);
      if (center.z < near) return;
      const pt = v.screen(center),
        flap = Math.sin(s.time * 18) * 0.45;
      v.c.save();
      v.c.translate(pt.x, pt.y);
      v.c.scale(pt.scale, pt.scale);
      for (const side of [-1, 1])
        v.poly('#6b4722', [side * 0.5, -0.15, side * 2, -0.5 - flap, side * 1.7, 0.15, side * 1.2, 0.05, side * 0.5, 0.45]);
      owl(v, 0, 0, 0.95);
      v.c.restore();
    });
  }
}

export function prizes(v: View, queue: Paint) {
  tricks(v, queue);
  for (const [index, f] of courses[v.s.course].features.entries()) {
    if (f.kind === 'pad' || f.kind === 'ramp' || v.s.taken?.some(([i]) => i === index)) continue;
    const p = sample(v.s.course, f.at),
      x = f.lane * p.width;
    const foot = v.at(p, x);
    if (foot.z > 2 && foot.z < 145 && v.visible(foot, 3)) queue(foot.z, () => prize(v, f, p, x));
  }
}
