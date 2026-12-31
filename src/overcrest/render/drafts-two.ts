// The second set of cars with shapes of their own: five more, brought in the same way as the first (see drafts.ts).
import type { Body } from './bodies';
import { AMBER, bent, BLACK, block, BOTH, cabin, CARBON, CHROME, DARK, disc, ends, foil, GLASS, GOLD, Hull, LAMP, lay, line, matt, mirrored, PAINT, plate, RUBBER, SATIN, SHADE, sheet, spin, STEEL, still, TAIL, trace, TRIM, tube, type Coat, type Line, type Map2, type P2, type Spot } from './coach';
import { exhaust, fins, from, mirrors, panel, round, run, SEAM, slats, splitter, wheels, badge, door, type Draft } from './fittings';
import { clamp, mix, norm, type V3 } from './math';
import { Mesh } from './mesh';
import { faced, NIGHT_PAINT, racingArt, wrap } from './sponsors';

/** A panel on a folded side: it bends exactly where the side does, so the fold never shows through it. */
function folded(m: Mesh, map: Map2, crease: Line, low: P2[], high: P2[], c: Coat, lift = 0.018, fine = 5) {
  const more = (row: P2[]) => row.flatMap((p, i): P2[] => (i + 1 < row.length ? Array.from({ length: fine }, (_, k): P2 => [mix(p[0], row[i + 1][0], k / fine), mix(p[1], row[i + 1][1], k / fine)]) : [p]));
  const top = more(high);
  sheet(m, more(low).map((p, i) => {
    const q = top[i];
    let t = 0.5;
    for (let k = 0; k < 8; k++) t = clamp((crease(mix(p[0], q[0], t)) - p[1]) / Math.max(0.001, q[1] - p[1]));
    return [0, t / 2, t, (1 + t) / 2, 1].map((v): Spot => {
      const s = map(mix(p[0], q[0], v), mix(p[1], q[1], v));
      return { p: s.p.map((e, n) => e + s.n[n] * lift) as V3, n: s.n };
    });
  }), c);
}

// ---- 9. Nightjar: a closed cockpit between two tall wings, built to run until morning ----
function nightjar(): Body {
  const m = new Mesh(), flank = { 1: wrap('nightR'), [-1]: wrap('nightL') } as Record<number, Coat>, top = wrap('nightTop');
  const b = new Hull({
    tail: 2.3, nose: -2.5,
    w: line([2.3, 0.94], [1.42, 1.0], [0.5, 0.96], [-0.6, 0.93], [-1.62, 0.985], [-2.2, 0.94], [-2.5, 0.84]),
    sill: line([2.3, 0.34], [1.9, 0.22], [1, 0.13], [-2, 0.13], [-2.5, 0.18]), waist: line([2.3, 0.5], [0, 0.34], [-1.6, 0.46], [-2.5, 0.27]),
    hip: line([2.3, 0.68], [1.9, 0.79], [1.42, 0.83], [0.8, 0.68], [0.1, 0.55], [-0.6, 0.56], [-1.1, 0.72], [-1.62, 0.8], [-2.05, 0.65], [-2.5, 0.36]),
    deck: line([2.3, 0.6], [1.4, 0.7], [0.4, 0.66], [-0.7, 0.56], [-1.5, 0.42], [-2.2, 0.31], [-2.5, 0.27]),
    tuck: still(0.05), lean: line([2.3, 0.05], [1.42, 0.1], [0, 0.06], [-1.62, 0.1], [-2.5, 0.05]), edge: line([2.3, 0.06], [1.42, 0.07], [0, 0.08], [-1.62, 0.055], [-2.5, 0.04]), across: 10, round: 3, crest: line([-0.7, 0], [-1.3, 1], [-2.1, 1], [-2.5, 0.4]), deep: 0.37,
    arches: [{ z: 1.42, y: 0.355, r: 0.4, flare: 0.02 }, { z: -1.62, y: 0.355, r: 0.395, flare: 0.02 }],
    soft: [0.03, 0.04], warp: ends(0.95, [-1.9, -2.5, 0.24]),
  });
  b.skin(m, (zone, _z, _y, side) => (zone === 'nose' || zone === 'tail' ? BLACK : zone === 'top' ? top : flank[side]));
  // The cockpit: a teardrop with one dark visor round the front.
  const c = cabin({
    tail: 1.7, nose: -1.08, sill: still(0.5), w: line([1.7, 0.16], [1.0, 0.36], [0.3, 0.49], [-0.3, 0.5], [-1.08, 0.4]),
    roof: line([1.7, 0.74], [1.1, 0.95], [0.6, 1.05], [0.1, 1.085], [-0.2, 1.06], [-1.08, 0.53]), lean: 0.15, tall: 0.55, edge: line([1.7, 0.08], [0.2, 0.16], [-1.08, 0.07]), crown: 0.04, round: 4, step: 0.12, marks: [-0.24], warp: ends(0.48, [0, -1.08, 0.26]),
  });
  c.skin(m, (zone, _z, _y, side) => (zone === 'top' ? top : flank[side]), { caps: false, floor: false });
  lay(m, c.top, run([-1.075, -0.99], [-1.075, 0.99]), run([-0.99, -0.99], [-0.99, 0.99]), BLACK, { rows: 2, fine: 8, lift: 0.008 });
  lay(m, c.top, run([-0.99, -0.99], [-0.99, 0.99]), run([-0.24, -0.99], [-0.24, 0.99]), GLASS, { rows: 6, fine: 8, lift: 0.008 });
  lay(m, c.flank, [[-0.94, 0.42], [-0.3, 0.44], [0.2, 0.5]], [[-0.94, 1.0], [-0.3, 1.0], [0.34, 0.97]], GLASS, { rows: 4, fine: 4, lift: 0.009, sides: BOTH });
  for (const s of BOTH) trace(m, mirrored(c.flank, s), [[-0.36, 0.44], [-0.2, 1.0]], 0.03, BLACK, { lift: 0.014, fine: 4 });
  trace(m, c.top, [[-0.27, 0], [-0.8, 0.02]], 0.016, BLACK, { lift: 0.016, fine: 5 });
  // Roof intake, camera, fin.
  const scoop = new Hull({ tail: 0.95, nose: 0.02, w: line([0.95, 0.04], [0.02, 0.13]), sill: line([0.95, 0.96], [0.02, 1.02]), waist: line([0.95, 0.965], [0.02, 1.04]), hip: line([0.95, 0.98], [0.3, 1.15], [0.02, 1.16]), deck: line([0.95, 0.985], [0.3, 1.17], [0.02, 1.18]), edge: still(0.03), soft: [0.01, 0.01], side: 2, round: 2, across: 2, step: 0.2 });
  scoop.skin(m, () => BLACK, { floor: false });
  panel(m, scoop.end(-1), -0.1, 0.1, 1.05, 1.145, SHADE, 0.006, 1, 1);
  plate(m, [[0.7, 1.0], [1.6, 0.68], [2.36, 0.62], [2.5, 0.7], [2.42, 1.02], [2.2, 1.1], [1.9, 1.13], [0.9, 1.11]], 0, 0.018, faced((n) => (n[0] > 0 ? 'finR' : 'finL')), BLACK);
  // Rear wing between two swept plates that grow out of the wings.
  for (const s of BOTH) {
    plate(m, [[1.62, 0.8], [2.1, 0.62], [2.52, 0.5], [2.66, 0.66], [2.78, 1.2], [2.5, 1.22], [2.24, 0.98]], s * 0.93, 0.022, matt('#14213d'));
    plate(m, [[2.62, 0.7], [2.69, 0.72], [2.8, 1.2], [2.73, 1.21]], s * 0.945, 0.012, matt('#ff5a45'));
  }
  foil(m, { half: 0.92, y: 1.05, z: 2.46, chord: 0.36, tilt: 0.12, thick: 0.09, sag: 0.07, steps: 4 }, CARBON);
  foil(m, { half: 0.92, y: 1.12, z: 2.68, chord: 0.2, tilt: 0.95, thick: 0.08, sag: 0.04, steps: 4 }, faced((n) => (n[2] > 0 ? 'flap' : 'flapFront')));
  // Nose: a wide black mouth, a tray, and lamps standing on edge in the wings.
  const nose = b.end(-1), tail = b.end(1);
  splitter(m, 0.98, 0.105, -2.68, 0.3, 0.6, matt('#ff5a45'));
  panel(m, nose, -0.5, 0.5, 0.19, 0.27, DARK, 0.008, 8, 1);
  for (const s of BOTH) {
    const wing = mirrored(b.top, s);
    lay(m, wing, [[-2.46, 0.62], [-2.3, 0.6], [-2.02, 0.68]], [[-2.44, 0.995], [-2.3, 0.995], [-1.93, 0.99]], BLACK, { fine: 5, rows: 6, lift: 0.009 });
    lay(m, b.side, [[-2.47, 0.24], [-2.2, 0.36], [-2.02, 0.5]], [[-2.47, 0.32], [-2.2, 0.53], [-2.02, 0.61]], BLACK, { fine: 3, rows: 2, lift: 0.007, sides: [s] });
    trace(m, wing, [[-2.41, 0.7], [-2.41, 0.93], [-2.08, 0.93]], 0.05, LAMP, { rise: 0.018, fine: 5 });
    for (const [z, u] of [[-2.27, 0.8], [-2.13, 0.8]]) spin(m, wing(z, u).p, wing(z, u).n, [[0, 0.032], [0.036, 0.027], [0.052, 0.008]], LAMP, 14);
    // Slots over the front wheel let the air out.
    for (let i = 0; i < 4; i++) lay(m, wing, run([-1.4 + i * 0.085, 0.68], [-1.4 + i * 0.085, 0.93]), run([-1.36 + i * 0.085, 0.68], [-1.36 + i * 0.085, 0.93]), DARK, { fine: 3, rows: 1, lift: 0.007 });
    // Behind the front wheel the side is cut away.
    lay(m, b.side, [[-1.21, 0.18], [-0.95, 0.17], [-0.62, 0.2]], [[-1.21, 0.52], [-1.0, 0.5], [-0.62, 0.3]], DARK, { fine: 3, rows: 3, lift: 0.007, sides: [s] });
    block(m, s * 0.95, 0.08, -0.02, 0.16, 0.05, 2.1, BLACK, 0.015);
    // Mirrors on the wing tops.
    tube(m, [[s * 0.72, 0.74, -1.14], [s * 0.74, 0.86, -1.12]], 0.014, BLACK, 5, false);
    block(m, s * 0.74, 0.85, -1.12, 0.19, 0.085, 0.1, matt('#ff5a45'), 0.025);
    block(m, s * 0.74, 0.865, -1.074, 0.15, 0.055, 0.012, CHROME, 0.004);
    // Tail lamps: a tall bar on each edge.
    panel(m, tail, s * 0.85 - 0.028, s * 0.85 + 0.028, 0.42, 0.66, TAIL, 0.02, 1, 3);
    panel(m, tail, s * 0.72 - 0.09, s * 0.72 + 0.06, 0.62, 0.65, TAIL, 0.02, 2, 1);
  }
  panel(m, tail, -0.6, 0.6, 0.5, 0.63, wrap('nightTail'), 0.012, 4, 1);
  panel(m, tail, -0.62, 0.62, 0.38, 0.48, DARK, 0.008, 4, 1);
  block(m, 0, 0.3, 2.34, 0.1, 0.16, 0.05, TAIL, 0.012);
  for (const s of BOTH) exhaust(m, s * 0.3, 0.43, 2.32, 0.05, 0.12, STEEL);
  sheet(m, [[1.95, 0.1], [2.3, 0.2], [2.56, 0.34]].map(([z, y]) => [-0.86, 0.86].map((x): Spot => ({ p: [x, y, z], n: norm([0, 1, -0.5]) }))), CARBON);
  fins(m, [-0.86, -0.5, -0.17, 0.17, 0.5, 0.86], [[2.05, 0.09], [2.5, 0.13], [2.56, 0.34], [2.25, 0.2]]);
  return from(m, {
    livery: 0, kinds: wheels(['slick', { wide: 0.47, band: '#fff6e2' }], ['slick', { wide: 0.42, band: '#fff6e2' }]), rim: '#ff5a45', art: racingArt,
    wheels: [{ x: 0.83, z: 1.42, r: 0.355, kind: 0 }, { x: 0.835, z: -1.62, r: 0.35, steer: true, kind: 1 }],
    pipes: [[-0.3, 0.43, 2.36], [0.3, 0.43, 2.36]], tail: [[-0.85, 0.55, 2.34], [0.85, 0.55, 2.34]],
  });
}

// ---- 10. Starling: roof off, gold feet ----
function starling(): Body {
  const m = new Mesh();
  const b = new Hull({
    tail: 2.2, nose: -2.38,
    w: line([2.2, 0.9], [1.36, 0.99], [0.75, 0.96], [-0.2, 0.89], [-0.8, 0.91], [-1.4, 0.965], [-1.95, 0.9], [-2.38, 0.72]),
    sill: line([2.2, 0.42], [1.75, 0.26], [0.9, 0.16], [-1.8, 0.15], [-2.38, 0.2]), waist: line([2.2, 0.62], [0.5, 0.52], [-1.4, 0.48], [-2.38, 0.3]),
    hip: line([2.2, 0.84], [1.8, 0.92], [1.36, 0.945], [0.8, 0.86], [0.1, 0.765], [-0.6, 0.755], [-1.05, 0.8], [-1.4, 0.815], [-1.85, 0.68], [-2.38, 0.4]),
    deck: line([2.2, 0.86], [1.4, 0.9], [0.6, 0.88], [-0.4, 0.8], [-1.3, 0.655], [-1.9, 0.5], [-2.38, 0.38]),
    tuck: line([2.2, 0.08], [0, 0.14], [-2.38, 0.06]), lean: line([2.2, 0.08], [1.36, 0.15], [0, 0.08], [-1.4, 0.13], [-2.38, 0.06]), edge: line([2.2, 0.05], [1.36, 0.09], [0, 0.05], [-1.4, 0.06], [-2.38, 0.04]), brow: line([0.6, 0], [-0.8, 0], [-1.4, 0.03], [-2.2, 0]),
    across: 6, round: 4, marks: [-0.42, 0.6],
    arches: [{ z: 1.36, y: 0.365, r: 0.42, flare: 0.045 }, { z: -1.4, y: 0.35, r: 0.4, flare: 0.045 }],
    soft: [0.03, 0.03], warp: ends(0.95, [-1.5, -2.38, 0.3, line([0.2, 0.12], [0.4, 0])], [1.7, 2.2, 0.1, line([0.4, -0.12], [0.9, 0.04])]),
  });
  const open = (z: number, x: number) => z > -0.42 && z < 0.6 && Math.abs(x) < 0.66;
  b.skin(m, (zone, z, _y, _side, x) => (zone === 'top' && open(z, x) ? null : PAINT));
  b.lips(m, PAINT, 0.03, 0.01);
  // Inside: a dark tub, two pale seats, a wheel.
  const HIDE = matt('#d9c9a8'), at = (z: number): V3 => b.top(z, 0.64).p, rim = [-0.42, -0.16, 0.1, 0.35, 0.6];
  for (const s of BOTH) {
    sheet(m, rim.map((z) => [0, 1].map((k): Spot => ({ p: [s * (k ? 0.62 : at(z)[0] + 0.03), k ? 0.3 : at(z)[1] - 0.002, z], n: [-s, 0.1, 0] }))), DARK);
    trace(m, mirrored(b.top, s), rim.map((z): P2 => [z, 0.7]), 0.05, BLACK, { rise: 0.02, fine: 2 });
    m.at(s * 0.31, 0, 0, () => {
      block(m, 0, 0.32, 0.02, 0.44, 0.14, 0.5, HIDE, 0.04);
      m.at(0, 0.4, 0.3, () => {
        block(m, 0, 0, 0, 0.42, 0.44, 0.13, HIDE, 0.045, 0.86);
        block(m, 0, 0.46, 0.0, 0.24, 0.16, 0.1, HIDE, 0.035);
        for (const e of BOTH) block(m, e * 0.2, 0.02, -0.05, 0.07, 0.38, 0.12, BLACK, 0.025);
      }, 0, 1, 0.24);
    });
  }
  for (const z of [-0.42, 0.6]) sheet(m, [-0.62, 0.62].map((x) => [0.3, 0.9].map((y): Spot => ({ p: [x, y, z], n: [0, 0, z < 0 ? 1 : -1] }))), DARK);
  sheet(m, [-0.62, 0.62].map((x) => [-0.42, 0.6].map((z): Spot => ({ p: [x, 0.31, z], n: [0, 1, 0] }))), SHADE);
  block(m, 0, 0.3, 0.05, 0.14, 0.2, 0.9, BLACK, 0.03);
  block(m, 0, 0.6, -0.4, 1.2, 0.2, 0.24, BLACK, 0.05);
  tube(m, Array.from({ length: 13 }, (_, i): V3 => [-0.31 + Math.cos((i / 12) * 6.283) * 0.15, 0.71 + Math.sin((i / 12) * 6.283) * 0.14, -0.16 - Math.sin((i / 12) * 6.283) * 0.05]), 0.016, GOLD, 6, false);
  tube(m, [[-0.31, 0.71, -0.16], [-0.31, 0.66, -0.34]], 0.03, BLACK, 6);
  // The screen: a curved pane in a thin painted frame, open behind.
  const c = cabin({
    tail: 0.0, nose: -1.24, sill: line([0, 0.74], [-0.5, 0.74], [-1.24, 0.6]), w: line([0, 0.76], [-0.4, 0.78], [-1.24, 0.66]), roof: line([0, 1.12], [-0.24, 1.115], [-0.36, 1.08], [-1.24, 0.66]),
    lean: 0.2, tall: 0.38, edge: still(0.045), crown: 0.035, step: 0.12, marks: [-0.27, -0.34], warp: ends(0.75, [0, -1.24, 0.3]),
  });
  c.skin(m, (zone, z) => (zone === 'round' && z < -0.27 ? PAINT : zone === 'side' && z < -0.86 ? PAINT : null), { caps: false, floor: false });
  lay(m, c.top, run([-1.18, -1], [-1.18, 1]), run([-0.3, -1], [-0.3, 1]), GLASS, { rows: 7, fine: 8, lift: 0.001 });
  trace(m, c.top, [[-0.29, -1], [-0.29, 1]], 0.06, PAINT, { rise: 0.02, fine: 10 });
  for (const s of BOTH) lay(m, mirrored(c.flank, s), [[-0.86, 0.1], [-0.34, 0.06]], [[-0.84, 0.7], [-0.32, 0.92]], GLASS, { rows: 2, fine: 4, lift: 0 });
  // Two fairings run back from the headrests, over a slatted lid.
  for (const s of BOTH)
    m.at(s * 0.33, 0, 0, () => {
      const hump = new Hull({ tail: 1.98, nose: 0.56, w: line([1.98, 0.06], [1.4, 0.17], [0.56, 0.25]), sill: still(0.8), waist: still(0.82), hip: line([1.98, 0.87], [1.4, 0.95], [0.56, 1.03]), deck: line([1.98, 0.88], [1.4, 0.99], [0.8, 1.09], [0.56, 1.1]), lean: line([1.98, 0.02], [0.56, 0.09]), edge: line([1.98, 0.02], [0.56, 0.08]), side: 3, round: 3, across: 3, step: 0.16, soft: [0.01, 0.06] });
      hump.skin(m, (zone) => (zone === 'nose' ? BLACK : PAINT), { floor: false });
      tube(m, [[-0.2, 0.86, 0.55], [-0.17, 1.08, 0.56], [-0.08, 1.14, 0.57], [0.08, 1.14, 0.57], [0.17, 1.08, 0.56], [0.2, 0.86, 0.55]], 0.022, CHROME, 7);
    });
  lay(m, b.top, run([0.72, -0.12], [0.72, 0.12]), run([1.9, -0.22], [1.9, 0.22]), DARK, { rows: 6, fine: 2, lift: 0.005 });
  slats(m, 7, (_, t) => trace(m, b.top, [[mix(0.8, 1.82, t), -mix(0.12, 0.2, t)], [mix(0.8, 1.82, t), mix(0.12, 0.2, t)]], 0.06, PAINT, { rise: 0.016, fine: 2 }));
  // Bonnet: a dark spear with a gold line each side.
  lay(m, b.top, [[-2.3, -0.18], [-2.3, 0], [-2.3, 0.18]], [[-1.12, -0.34], [-1.12, 0], [-1.12, 0.34]], BLACK, { rows: 9, fine: 3, lift: 0.005 });
  for (const s of BOTH) {
    trace(m, b.top, [[-2.3, s * 0.12], [-1.14, s * 0.24]], 0.018, GOLD, { lift: 0.009, fine: 8 });
    lay(m, b.top, run([-1.5, s * 0.44], [-1.5, s * 0.6]), run([-1.2, s * 0.4], [-1.24, s * 0.58]), DARK, { rows: 3, fine: 2, lift: 0.007 });
  }
  door(m, b, 0.5, -0.62, 0.26, 0.7, 0);
  // Flank: a deep intake behind the door with a gold blade standing in it, gold along the sill.
  lay(m, b.side, [[0.9, 0.38], [0.72, 0.36], [0.4, 0.5]], [[0.9, 0.76], [0.66, 0.74], [0.4, 0.56]], DARK, { sides: BOTH, fine: 4, rows: 4, lift: 0.007 });
  for (const s of BOTH) {
    lay(m, mirrored(b.side, s), [[0.92, 0.36], [0.8, 0.35]], [[0.92, 0.8], [0.7, 0.78]], GOLD, { rows: 4, lift: 0.03 });
    block(m, s * 0.9, 0.12, -0.05, 0.1, 0.045, 1.96, BLACK, 0.012);
  }
  trace(m, b.side, [[0.88, 0.25], [0.4, 0.215], [-0.96, 0.2]], 0.045, GOLD, { rise: 0.014, sides: BOTH, fine: 5 });
  // Nose.
  const nose = b.end(-1), tail = b.end(1);
  panel(m, nose, -0.46, 0.46, 0.215, 0.335, DARK, 0.008, 10, 1);
  for (const s of BOTH) {
    lay(m, nose, run([s * 0.5, 0.215], [s * 0.7, 0.23]), run([s * 0.53, 0.335], [s * 0.69, 0.35]), DARK, { rows: 1, fine: 3, lift: 0.008 });
    trace(m, nose, [[s * 0.2, 0.21], [s * 0.2, 0.34]], 0.022, STEEL, { rise: 0.05 });
    const wing = mirrored(b.top, s);
    lay(m, wing, [[-2.2, 0.62], [-2.0, 0.7], [-1.66, 0.86]], [[-2.16, 0.84], [-1.96, 0.92], [-1.64, 0.95]], BLACK, { fine: 5, rows: 4, lift: 0.009 });
    lay(m, wing, [[-2.15, 0.66], [-1.98, 0.735], [-1.74, 0.85]], [[-2.13, 0.74], [-1.96, 0.8], [-1.73, 0.885]], LAMP, { fine: 5, rows: 3, lift: 0.015 });
    spin(m, wing(-2.06, 0.835).p, wing(-2.06, 0.835).n, [[0, 0.03], [0.035, 0.026], [0.045, 0.01]], LAMP, 14);
  }
  splitter(m, 0.92, 0.135, -2.53, 0.38, 0.5, GOLD);
  // Tail: a dark face, a lamp like a folded wing on each side, one wide gold pipe.
  panel(m, tail, -0.8, 0.8, 0.52, 0.8, DARK, 0.006, 8, 3);
  for (const s of BOTH) for (const [y, x0, x1] of [[0.745, 0.26, 0.78], [0.685, 0.38, 0.77], [0.625, 0.5, 0.76]]) lay(m, tail, run([s * x0, y], [s * x1, y - 0.012]), run([s * (x0 + 0.03), y + 0.02], [s * x1, y + 0.026]), TAIL, { rows: 1, fine: 4, lift: 0.02 });
  m.at(0, 0.64, 2.2, () => {
    spin(m, [0, 0, 0], [0, 0, 1], [[0.085, -0.1], [0.085, 0.03], [0.085, 0.03], [0.105, 0.03], [0.105, 0.03], [0.11, -0.1]], GOLD, 20);
    disc(m, [0, 0, -0.02], [0, 0, 1], 0.085, SHADE, 18);
  }, 0, [1.6, 0.85, 1]);
  badge(m, tail, 0.45);
  m.at(0, 0.23, 2.02, () => block(m, 0, 0, 0, 1.6, 0.03, 0.4, BLACK, 0.01), 0, 1, -0.25);
  fins(m, [-0.5, 0, 0.5], [[1.85, 0.16], [2.2, 0.18], [2.22, 0.36], [1.95, 0.32]]);
  foil(m, { half: 0.82, y: 0.965, z: 2.08, chord: 0.24, tilt: 0.16, thick: 0.09, sag: 0.03 }, PAINT);
  for (const s of BOTH) block(m, s * 0.6, 0.86, 2.06, 0.04, 0.1, 0.12, BLACK, 0.01);
  mirrors(m, 0.87, 0.86, -0.7);
  return from(m, {
    livery: 0, kinds: wheels(['mesh', { wide: 0.5, face: GOLD }], ['mesh', { wide: 0.42, face: GOLD }]),
    wheels: [{ x: 0.79, z: 1.36, r: 0.365, kind: 0 }, { x: 0.81, z: -1.4, r: 0.345, steer: true, kind: 1 }],
    pipes: [[0, 0.6, 2.24]], tail: [[-0.6, 0.74, 2.24], [0.6, 0.74, 2.24]],
  });
}

// ---- 11. Cardinal: high wings, a black helmet of glass, red everywhere else ----
function cardinal(): Body {
  const m = new Mesh();
  const b = new Hull({
    tail: 2.2, nose: -2.42,
    w: line([2.2, 0.86], [1.8, 0.96], [1.34, 1.0], [0.8, 0.965], [0.1, 0.9], [-0.7, 0.915], [-1.38, 0.985], [-1.95, 0.9], [-2.42, 0.62]),
    sill: line([2.2, 0.44], [1.8, 0.28], [0.9, 0.15], [-1.8, 0.14], [-2.42, 0.18]), waist: line([2.2, 0.66], [0.6, 0.5], [-1.4, 0.5], [-2.42, 0.28]),
    hip: line([2.2, 0.86], [1.75, 0.97], [1.34, 0.985], [0.8, 0.88], [0.1, 0.77], [-0.6, 0.765], [-1.05, 0.83], [-1.4, 0.845], [-1.85, 0.72], [-2.42, 0.37]),
    deck: line([2.2, 0.92], [1.8, 0.93], [1.2, 0.9], [0.3, 0.84], [-0.6, 0.72], [-1.3, 0.57], [-1.9, 0.46], [-2.42, 0.36]),
    tuck: line([2.2, 0.1], [0, 0.15], [-2.42, 0.05]), lean: line([2.2, 0.08], [1.34, 0.17], [0, 0.09], [-1.4, 0.16], [-2.42, 0.05]), edge: line([2.2, 0.07], [1.34, 0.12], [0, 0.06], [-1.4, 0.075], [-2.42, 0.03]), brow: line([0.4, 0], [-0.6, 0.01], [-1.4, 0.045], [-2.3, 0]),
    across: 7, round: 4,
    arches: [{ z: 1.34, y: 0.365, r: 0.42, flare: 0.045 }, { z: -1.4, y: 0.35, r: 0.4, flare: 0.05 }],
    soft: [0.05, 0.03], warp: ends(0.92, [-1.4, -2.42, 0.36, line([0.2, 0.1], [0.36, 0])], [1.6, 2.2, 0.16, line([0.4, -0.14], [0.9, 0.05])]),
  });
  b.skin(m);
  b.lips(m, PAINT, 0.03, 0.01);
  const c = cabin({
    tail: 1.72, nose: -1.24, sill: line([1.72, 0.88], [0.5, 0.8], [-0.4, 0.72], [-1.24, 0.58]), w: line([1.72, 0.2], [1.1, 0.46], [0.5, 0.68], [-0.2, 0.755], [-1.24, 0.62]),
    roof: line([1.72, 0.94], [1.2, 1.015], [0.7, 1.09], [0.2, 1.125], [-0.1, 1.11], [-0.3, 1.07], [-1.24, 0.62]),
    lean: 0.27, tall: 0.38, edge: line([1.7, 0.04], [0.2, 0.09], [-1.24, 0.04]), crown: 0.04, step: 0.11, round: 4, marks: [0.42], warp: ends(0.72, [0, -1.24, 0.32]),
  });
  c.skin(m, (zone, z) => (z < 0.42 && zone !== 'side' ? GLASS : PAINT), { caps: false, floor: false });
  lay(m, c.flank, [[-0.98, 0.18], [-0.4, 0.14], [0.36, 0.16]], [[-0.6, 1.0], [-0.1, 1.0], [0.42, 1.0]], GLASS, { rows: 3, fine: 5, lift: 0.006, sides: BOTH });
  lay(m, c.flank, run([0.46, 0.22], [0.92, 0.4]), run([0.5, 0.96], [0.98, 0.7]), GLASS, { rows: 2, fine: 4, lift: 0.007, sides: BOTH });
  for (const s of BOTH) trace(m, mirrored(c.top, s), [[-1.12, 0.985], [-0.34, 0.985], [0.4, 0.97]], 0.04, BLACK, { rise: 0.012, fine: 6 });
  // Engine under glass, ribs across it.
  lay(m, c.top, run([0.62, -0.6], [0.62, 0.6]), run([1.5, -0.5], [1.5, 0.5]), GLASS, { rows: 6, fine: 4, lift: 0.006 });
  slats(m, 3, (_, t) => trace(m, c.top, [[mix(0.82, 1.32, t), -0.58], [mix(0.82, 1.32, t), 0.58]], 0.035, PAINT, { rise: 0.014, fine: 4 }));
  door(m, b, 0.24, -0.66, 0.26, 0.7, 0);
  // Flank: the door is hollowed towards a tall intake under the hip.
  lay(m, b.side, [[0.9, 0.34], [0.66, 0.34], [0.3, 0.52]], [[0.9, 0.7], [0.62, 0.72], [0.3, 0.57]], DARK, { sides: BOTH, fine: 5, rows: 4, lift: 0.007 });
  trace(m, b.side, [[0.92, 0.76], [0.6, 0.765], [0.22, 0.61], [-0.5, 0.56]], 0.05, PAINT, { rise: 0.026, sides: BOTH, fine: 5 });
  trace(m, b.side, [[0.92, 0.3], [0.6, 0.31], [0.24, 0.49], [-0.3, 0.52]], 0.045, PAINT, { rise: 0.02, sides: BOTH, fine: 5 });
  for (const s of BOTH) block(m, s * 0.92, 0.105, -0.02, 0.12, 0.045, 1.98, BLACK, 0.012);
  const nose = b.end(-1), tail = b.end(1);
  // Nose: one wide low smile with a red keel through it, a slit lamp along each wing.
  for (const s of BOTH) {
    lay(m, nose, [[s * 0.05, 0.21], [s * 0.36, 0.2], [s * 0.6, 0.23]], [[s * 0.07, 0.315], [s * 0.36, 0.33], [s * 0.59, 0.34]], DARK, { rows: 1, fine: 4, lift: 0.008 });
    trace(m, nose, [[s * 0.1, 0.262], [s * 0.56, 0.275]], 0.012, STEEL, { rise: 0.016, fine: 5 });
    const wing = mirrored(b.top, s);
    lay(m, wing, [[-2.22, 0.74], [-1.98, 0.83], [-1.56, 0.93]], [[-2.19, 0.93], [-1.96, 0.97], [-1.55, 0.975]], BLACK, { fine: 6, rows: 4, lift: 0.009 });
    for (const [z, u] of [[-2.1, 0.86], [-1.98, 0.895]]) spin(m, wing(z, u).p, wing(z, u).n, [[0, 0.036], [0.034, 0.03], [0.05, 0.008]], LAMP, 14);
    trace(m, wing, [[-1.88, 0.92], [-1.6, 0.955]], 0.024, LAMP, { rise: 0.02, fine: 5 });
  }
  splitter(m, 0.9, 0.125, -2.55, 0.42, 0.5);
  // Tail: two round lamps glowing like afterburners, pipes between them.
  panel(m, tail, -0.76, 0.76, 0.52, 0.76, DARK, 0.006, 8, 3);
  slats(m, 4, (_, t) => trace(m, tail, [[-0.74, mix(0.55, 0.73, t)], [0.74, mix(0.55, 0.73, t)]], 0.01, STEEL, { rise: 0.01, fine: 6 }));
  for (const s of BOTH) {
    const p = tail(s * 0.6, 0.72), k = p.p;
    spin(m, k, p.n, [[0.075, 0.02], [0.082, 0.06], [0.115, 0.06], [0.125, 0.0]], TAIL, 20);
    spin(m, k, p.n, [[0, 0.03], [0.05, 0.03], [0.078, 0.045]], DARK, 18);
    spin(m, k, p.n, [[0.126, -0.03], [0.142, 0.03], [0.124, 0.05]], BLACK, 20);
    exhaust(m, s * 0.13, 0.655, 2.27, 0.066, 0.2);
  }
  badge(m, tail, 0.49);
  b.warpLip(m, 2.16, 0.92, 0.72, 0.045, 0.2);
  m.at(0, 0.24, 1.98, () => block(m, 0, 0, 0, 1.66, 0.03, 0.44, BLACK, 0.01), 0, 1, -0.28);
  fins(m, [-0.54, -0.18, 0.18, 0.54], [[1.8, 0.15], [2.16, 0.18], [2.2, 0.38], [1.92, 0.34]]);
  mirrors(m, 0.87, 0.89, -0.62);
  return from(m, {
    livery: 0, kinds: wheels(['five', { wide: 0.5 }], ['five', { wide: 0.42 }]), rim: '#d8dcda',
    wheels: [{ x: 0.8, z: 1.34, r: 0.365, kind: 0 }, { x: 0.82, z: -1.4, r: 0.345, steer: true, kind: 1 }],
    pipes: [[-0.13, 0.64, 2.2], [0.13, 0.64, 2.2]], tail: [[-0.6, 0.72, 2.2], [0.6, 0.72, 2.2]],
  });
}

// ---- 12. Hawkmoth: folded, not moulded ----
function hawkmoth(): Body {
  const m = new Mesh(), EMBER = TRIM, waist = bent([2.2, 0.64], [1.4, 0.56], [0.5, 0.36], [-1.5, 0.5], [-2.6, 0.235]);
  const point = (x: number, _y: number, z: number) => z + clamp((-1.7 - z) / 0.9) * Math.abs(x) * 0.42 - clamp((z - 1.7) / 0.5) * Math.abs(x) * 0.16;
  const b = new Hull({
    flat: true, arc: 6, step: 0.45, side: 2, round: 1, across: 2, warp: point,
    tail: 2.2, nose: -2.6,
    w: bent([2.2, 0.84], [1.84, 1.02], [0.98, 1.03], [0.5, 0.84], [-0.4, 0.84], [-1.06, 1.0], [-1.94, 1.0], [-2.6, 0.66]),
    sill: bent([2.2, 0.46], [1.84, 0.26], [0.98, 0.12], [-1.94, 0.11], [-2.6, 0.15]), waist,
    hip: bent([2.2, 0.84], [1.42, 0.98], [0.7, 0.86], [0, 0.7], [-0.9, 0.72], [-1.5, 0.85], [-1.98, 0.68], [-2.6, 0.31]),
    deck: bent([2.2, 0.88], [1.3, 0.92], [0.2, 0.8], [-1.2, 0.58], [-2.6, 0.27]),
    tuck: bent([2.2, 0.04], [0.5, 0.12], [-1.5, 0.02], [-2.6, 0.02]), lean: bent([2.2, 0.06], [1.4, 0.16], [0.4, 0.08], [-1.5, 0.12], [-2.6, 0.04]), edge: bent([2.2, 0.05], [1.4, 0.07], [0, 0.05], [-1.5, 0.06], [-2.6, 0.03]),
    arches: [{ z: 1.42, y: 0.37, r: 0.44 }, { z: -1.5, y: 0.35, r: 0.425 }], deep: 0.36, marks: [0.5, 0, -0.4, -0.9],
  });
  b.skin(m, (zone) => (zone === 'nose' || zone === 'tail' ? BLACK : SATIN));
  // One pane from the roof almost to the nose.
  const c = cabin({
    flat: true, step: 0.4, side: 1, round: 1, across: 1, tail: 1.8, nose: -1.9, sill: bent([1.8, 0.84], [0, 0.7], [-1.9, 0.44]), w: bent([1.8, 0.16], [0.9, 0.46], [0.2, 0.68], [-0.7, 0.66], [-1.9, 0.22]),
    roof: bent([1.8, 0.92], [0.9, 1.02], [0.2, 1.08], [-0.1, 1.07], [-1.9, 0.52]), lean: 0.26, tall: 0.4, edge: bent([1.8, 0.02], [0.2, 0.05], [-1.9, 0.02]), crown: 0.03, marks: [0.9, 0.2, -0.1, -0.7],
  });
  c.skin(m, (zone, z) => (zone === 'top' && z < 0.2 ? GLASS : SATIN), { caps: false, floor: false });
  lay(m, c.flank, run([-1.1, 0.24], [0.14, 0.14]), run([-0.5, 0.92], [0.14, 0.94]), GLASS, { rows: 1, fine: 1, lift: 0.008, sides: BOTH });
  lay(m, c.flank, run([0.24, 0.18], [0.72, 0.36]), run([0.24, 0.94], [0.6, 0.84]), GLASS, { rows: 1, fine: 1, lift: 0.008, sides: BOTH });
  // A spine of three-sided vents over the engine.
  slats(m, 4, (_, t) => {
    const z = mix(0.45, 1.35, t), w = mix(0.34, 0.14, t);
    lay(m, c.top, run([z + 0.02, -w], [z + 0.12, 0]), run([z + 0.14, -w * 0.8], [z + 0.2, 0]), DARK, { rows: 1, lift: 0.008 });
    lay(m, c.top, run([z + 0.02, w], [z + 0.12, 0]), run([z + 0.14, w * 0.8], [z + 0.2, 0]), DARK, { rows: 1, lift: 0.008 });
  });
  for (const s of BOTH) {
    const side = mirrored(b.side, s), wing = mirrored(b.top, s);
    // Behind the door the body is open, with one strut across the gap.
    folded(m, side, waist, [[0.94, 0.2], [0.56, 0.18], [0.12, 0.4]], [[0.94, 0.62], [0.66, 0.74], [0.2, 0.58]], DARK);
    folded(m, side, waist, run([0.86, 0.17], [0.7, 0.17]), run([0.46, 0.7], [0.34, 0.66]), SATIN, 0.045, 2);
    folded(m, side, waist, [[-0.62, 0.16], [-0.98, 0.15]], [[-0.36, 0.44], [-0.98, 0.52]], DARK);
    trace(m, side, [[0.96, 0.17], [-0.5, 0.15]], 0.022, EMBER, { rise: 0.03, fine: 6 });
    trace(m, side, [[0.94, 0.66], [0.66, 0.775], [0.18, 0.61]], 0.02, EMBER, { rise: 0.03, fine: 4 });
    plate(m, [[0.94, 0.07], [0.94, 0.12], [-1.05, 0.12], [-1.2, 0.07]], s * 0.96, 0.12, CARBON);
    // Lamps: a bent line of light in a black blade along the front wing.
    lay(m, wing, [[-2.5, 0.5], [-2.16, 0.66]], [[-2.42, 0.98], [-1.86, 0.98]], BLACK, { rows: 6, fine: 6, lift: 0.012 });
    trace(m, wing, [[-2.42, 0.56], [-2.3, 0.74], [-1.98, 0.93]], 0.036, LAMP, { rise: 0.028, fine: 5 });
    trace(m, wing, [[-2.3, 0.74], [-2.36, 0.94]], 0.036, LAMP, { rise: 0.028, fine: 4 });
    // Nose corners: two deep openings with an ember chevron in each.
    const nose = b.end(-1);
    lay(m, nose, run([s * 0.12, 0.16], [s * 0.58, 0.17]), run([s * 0.2, 0.25], [s * 0.6, 0.27]), SHADE, { rows: 1, fine: 2, lift: 0.01 });
    trace(m, nose, [[s * 0.5, 0.245], [s * 0.42, 0.21], [s * 0.5, 0.175]], 0.02, EMBER, { rise: 0.014 });
    plate(m, [[-2.62, 0.08], [-2.0, 0.08], [-2.0, 0.3], [-2.4, 0.26]], s * 0.97, 0.02, CARBON);
    // Tail lamps: the same bend, in red.
    const tail = b.end(1);
    trace(m, tail, [[s * 0.2, 0.74], [s * 0.5, 0.74], [s * 0.8, 0.8]], 0.034, TAIL, { rise: 0.022 });
    trace(m, tail, [[s * 0.5, 0.74], [s * 0.72, 0.6]], 0.034, TAIL, { rise: 0.022 });
    // Two small blades instead of one wing.
    plate(m, [[1.5, 0.92], [2.3, 0.86], [2.44, 1.12], [2.18, 1.1]], s * 0.62, 0.03, SATIN, EMBER);
  }
  m.at(0, 0.98, 2.2, () => block(m, 0, 0, 0, 1.22, 0.025, 0.2, CARBON, 0.008), 0, 1, -0.2);
  sheet(m, [[-0.98, -2.42], [0, -2.78], [0.98, -2.42]].map(([x, z]) => [z, z + 0.5].map((v): Spot => ({ p: [x, 0.075, v], n: [0, 1, 0] }))), CARBON);
  sheet(m, [[-0.98, -2.422], [0, -2.782], [0.98, -2.422]].map(([x, z]) => [0.055, 0.078].map((y): Spot => ({ p: [x, y, z], n: [0, 0, -1] }))), EMBER);
  // Tail: a dark hexagon with three six-sided pipes.
  const tail = b.end(1);
  lay(m, tail, [[-0.3, 0.6], [-0.18, 0.49], [0.18, 0.49], [0.3, 0.6]], [[-0.3, 0.6], [-0.18, 0.69], [0.18, 0.69], [0.3, 0.6]], SHADE, { rows: 1, lift: 0.01 });
  for (const [x, y] of [[-0.12, 0.565], [0.12, 0.565], [0, 0.625]]) {
    spin(m, [x, y, 2.2], [0, 0, 1], [[0.045, -0.1], [0.045, 0.06], [0.045, 0.06], [0.06, 0.06], [0.06, 0.06], [0.06, -0.1]], STEEL, 6);
    disc(m, [x, y, 2.21], [0, 0, 1], 0.045, SHADE, 6);
  }
  sheet(m, [[1.8, 0.1], [2.2, 0.22], [2.42, 0.4]].map(([z, y]) => [-0.84, 0.84].map((x): Spot => ({ p: [x, y, z], n: norm([0, 1, -0.5]) }))), CARBON);
  fins(m, [-0.84, -0.42, 0.42, 0.84], [[1.85, 0.08], [2.34, 0.12], [2.44, 0.42], [2.15, 0.2]]);
  for (const s of BOTH) {
    // Cameras on stalks, not mirrors.
    tube(m, [[s * 0.72, 0.8, -0.62], [s * 0.94, 0.9, -0.58]], 0.012, CARBON, 4, false);
    block(m, s * 0.97, 0.88, -0.56, 0.05, 0.05, 0.15, SATIN, 0.012);
  }
  return from(m, {
    livery: 0, kinds: wheels(['rotor', { wide: 0.5 }], ['rotor', { wide: 0.42 }]),
    wheels: [{ x: 0.83, z: 1.42, r: 0.385, kind: 0 }, { x: 0.84, z: -1.5, r: 0.36, steer: true, kind: 1 }],
    pipes: [[0, 0.6, 2.28]], tail: [[-0.5, 0.74, 2.24], [0.5, 0.74, 2.24]],
  });
}

// ---- 13. Bulwark: plate steel, bolts, and no hurry to move out of the way ----
function bulwark(): Body {
  const m = new Mesh(), R = 0.49, PLATE = SATIN;
  const b = new Hull({
    flat: true, arc: 6, step: 0.5, side: 2, round: 1, across: 1, tail: 2.3, nose: -2.4,
    w: bent([2.3, 1.02], [1.9, 1.06], [-1.9, 1.06], [-2.4, 0.98]), sill: bent([2.3, 0.74], [2.0, 0.64], [-2.1, 0.64], [-2.4, 0.74]), waist: still(0.95),
    hip: bent([2.3, 1.24], [-0.7, 1.24], [-1.0, 1.2], [-2.4, 1.04]), deck: bent([2.3, 1.26], [-0.7, 1.27], [-1.0, 1.24], [-2.4, 1.1]),
    tuck: still(0.05), lean: still(0.05), edge: still(0.045), arches: [{ z: 1.42, y: 0.5, r: 0.6 }, { z: -1.52, y: 0.5, r: 0.6 }], marks: [-0.7, -1.0],
    warp: (x, y, z) => z + clamp((-2.2 - z) / 0.2) * (y - 0.74) * 0.14,
  });
  b.skin(m, () => PLATE);
  const c = cabin({
    flat: true, step: 0.6, side: 1, round: 1, across: 1, tail: 2.28, nose: -0.9, sill: still(1.2), w: bent([2.28, 0.94], [-0.9, 0.96]),
    roof: bent([2.28, 1.36], [2.1, 1.42], [1.2, 1.88], [-0.52, 1.9], [-0.62, 1.87], [-0.9, 1.26]), lean: 0.13, tall: 0.66, edge: still(0.05), crown: 0.03, marks: [2.1, 1.2, -0.52, -0.62],
  });
  c.skin(m, () => PLATE, { floor: false });
  const bolt = (p: V3, n: V3, r = 0.016) => spin(m, p, n, [[0, 0.012], [r * 0.7, 0.012], [r, 0]], STEEL, 6);
  // A split screen, each half in its own frame.
  for (const s of BOTH) {
    const pane = mirrored(c.top, s);
    lay(m, pane, run([-0.87, 0.05], [-0.87, 0.93]), run([-0.64, 0.05], [-0.64, 0.93]), BLACK, { rows: 1, lift: 0.012 });
    lay(m, pane, run([-0.845, 0.1], [-0.845, 0.88]), run([-0.665, 0.1], [-0.665, 0.88]), GLASS, { rows: 1, fine: 2, lift: 0.02 });
    trace(m, pane, [[-0.65, 0.5], [-0.78, 0.36]], 0.02, BLACK, { rise: 0.02 });
    // Doors: seams, hinges, a grab handle, thick little windows and a row of bolts.
    const side = mirrored(b.side, s), wall = mirrored(c.flank, s);
    for (const [z0, z1] of [[-0.56, 0.16], [0.2, 0.86]]) {
      trace(m, side, [[z0, 1.18], [z0, 0.7], [z1, 0.7], [z1, 1.18]], 0.016, SEAM, { lift: 0.008 });
      trace(m, wall, [[z0, 0.04], [z0 + 0.06, 0.94], [z1, 0.94], [z1, 0.04]], 0.016, SEAM, { lift: 0.008 });
      const w0 = z0 + 0.17, w1 = z1 - 0.1;
      lay(m, wall, [[w0 - 0.05, 0.34], [w0 + 0.06, 0.24], [w1 + 0.04, 0.24]], [[w0 - 0.02, 0.8], [w0 + 0.06, 0.86], [w1 + 0.04, 0.86]], BLACK, { rows: 1, lift: 0.026 });
      lay(m, wall, [[w0, 0.38], [w0 + 0.08, 0.32], [w1, 0.32]], [[w0 + 0.02, 0.76], [w0 + 0.08, 0.79], [w1, 0.79]], GLASS, { rows: 1, lift: 0.034 });
      for (const y of [0.8, 1.12]) {
        const q = side(z0 + 0.01, y).p;
        block(m, q[0], y - 0.045, q[2], 0.05, 0.09, 0.15, BLACK, 0.012);
      }
      const h = side(z1 - 0.14, 1.1).p;
      tube(m, [[h[0], 1.1, h[2] - 0.08], [h[0] + s * 0.04, 1.1, h[2] - 0.07], [h[0] + s * 0.04, 1.1, h[2] + 0.07], [h[0], 1.1, h[2] + 0.08]], 0.013, BLACK, 5, false);
      for (let i = 0; i < 4; i++) {
        const q = side(mix(z0 + 0.12, z1 - 0.12, i / 3), 0.755);
        bolt(q.p, q.n);
      }
      for (const y of [0.86, 0.98]) { const q = side(z1 - 0.06, y); bolt(q.p, q.n); }
    }
    // Bolted plates on the front wing and the rear corner.
    for (const [z0, z1, y0, y1] of [[-0.88, -0.62, 0.72, 1.14], [2.02, 2.24, 0.86, 1.16]]) {
      lay(m, side, [[z0, y0 + 0.08], [mix(z0, z1, 0.3), y0], [z1, y0]], [[z0, y1], [mix(z0, z1, 0.7), y1], [z1, y1 - 0.08]], PLATE, { rows: 1, lift: 0.024 });
      for (const [z, y] of [[z0 + 0.03, y1 - 0.04], [z1 - 0.03, y0 + 0.05], [z0 + 0.03, y0 + 0.12], [z1 - 0.03, y1 - 0.12]]) { const q = side(z, y); bolt(q.p.map((v, i) => v + q.n[i] * 0.024) as V3, q.n); }
    }
    // Guards over the tyres, step, mirror, markers.
    for (const z of [1.42, -1.52]) sheet(m, Array.from({ length: 7 }, (_, i) => { const t = (i / 6) * Math.PI, y = Math.max(0.6, 0.5 + Math.sin(t) * 0.592), q = z + Math.cos(t) * 0.592; return [0, 1].map((k): Spot => ({ p: [s * (0.96 + k * 0.21), y, q], n: norm([0.15 * s, Math.sin(t) + 0.2, Math.cos(t)]) })); }), matt('#242b2d'));
    block(m, s * 1.05, 0.56, -0.04, 0.18, 0.06, 1.5, BLACK, 0.015);
    tube(m, [[s * 1.02, 1.3, -0.66], [s * 1.24, 1.34, -0.72], [s * 1.24, 1.62, -0.72], [s * 0.98, 1.66, -0.6]], 0.016, BLACK, 6, false);
    block(m, s * 1.24, 1.34, -0.72, 0.2, 0.27, 0.06, BLACK, 0.02);
    block(m, s * 1.24, 1.37, -0.684, 0.16, 0.21, 0.012, CHROME, 0.004);
    block(m, s * 0.9, 1.115, -2.12, 0.1, 0.07, 0.14, AMBER, 0.02);
    for (const z of [-0.3, 0.45, 1.05]) tube(m, [[s * 0.84, 1.89, z - 0.12], [s * 0.84, 1.95, z - 0.1], [s * 0.84, 1.95, z + 0.1], [s * 0.84, 1.89, z + 0.12]], 0.014, BLACK, 5, false);
  }
  // Bonnet: a raised black vent, two latches.
  m.at(0, 1.185, -1.6, () => block(m, 0, 0, 0, 0.86, 0.07, 0.9, BLACK, 0.03), 0, 1, -0.115);
  slats(m, 5, (_, t) => m.at(0, mix(1.215, 1.28, t), mix(-1.94, -1.3, t), () => block(m, 0, 0, 0, 0.7, 0.022, 0.06, CARBON, 0.006), 0, 1, -0.3));
  for (const s of BOTH) block(m, s * 0.66, mix(1.04, 1.24, 0.5) + 0.03, -1.7, 0.05, 0.03, 0.14, BLACK, 0.008);
  // Face: three slots across, square-set round lamps, bumper, winch and a bull bar with side plates.
  const nose = b.end(-1), tail = b.end(1);
  for (const y of [0.83, 0.9, 0.97]) panel(m, nose, -0.42, 0.42, y, y + 0.045, DARK, 0.008, 1, 1);
  for (const s of BOTH) panel(m, nose, s * 0.7 - 0.17, s * 0.7 + 0.17, 0.79, 1.05, BLACK, 0.012, 1, 1);
  round(m, nose, 0.7, 0.92, 0.105, LAMP, { bezel: STEEL });
  block(m, 0, 0.58, -2.52, 2.0, 0.2, 0.26, PLATE, 0.03);
  block(m, 0, 0.62, -2.68, 0.5, 0.13, 0.12, BLACK, 0.02);
  tube(m, [[-0.17, 0.685, -2.75], [0.17, 0.685, -2.75]], 0.045, STEEL, 10);
  for (const s of BOTH) {
    plate(m, [[-2.6, 0.54], [-2.76, 0.6], [-2.78, 1.1], [-2.62, 1.18], [-2.54, 1.02], [-2.54, 0.6]], s * 0.8, 0.05, BLACK);
    plate(m, [[-2.6, 0.54], [-2.76, 0.6], [-2.78, 1.1], [-2.62, 1.18], [-2.54, 1.02], [-2.54, 0.6]], s * 0.36, 0.04, BLACK);
    tube(m, [[s * 0.8, 1.02, -2.74], [s * 1.0, 0.98, -2.62], [s * 1.02, 0.74, -2.58]], 0.03, BLACK, 7);
    // Shackles.
    tube(m, [[s * 0.56, 0.62, -2.64], [s * 0.56, 0.6, -2.74], [s * 0.64, 0.6, -2.74], [s * 0.64, 0.62, -2.64]], 0.018, matt('#c8332b'), 6);
  }
  for (const y of [0.7, 0.88, 1.08]) tube(m, [[-0.8, y, -2.77], [0.8, y, -2.77]], y > 1 ? 0.038 : 0.03, BLACK, 8);
  // Roof: a round hatch, four lamps, two whips.
  spin(m, [0, 1.905, 0.5], [0, 1, 0], [[0, 0.055], [0.3, 0.055], [0.36, 0.03], [0.36, -0.02]], PLATE, 8);
  for (let i = 0; i < 8; i++) bolt([Math.cos((i + 0.5) * 0.785) * 0.25, 1.96, 0.5 + Math.sin((i + 0.5) * 0.785) * 0.25], [0, 1, 0], 0.02);
  tube(m, [[-0.12, 1.96, 0.72], [-0.12, 2.0, 0.72], [0.12, 2.0, 0.72], [0.12, 1.96, 0.72]], 0.014, BLACK, 5, false);
  block(m, 0, 1.9, -0.46, 1.5, 0.03, 0.08, BLACK, 0.008);
  slats(m, 4, (_, t) => {
    const x = mix(-0.6, 0.6, t);
    block(m, x, 1.93, -0.47, 0.24, 0.13, 0.1, BLACK, 0.02);
    block(m, x, 1.95, -0.525, 0.19, 0.09, 0.02, LAMP, 0.006);
  });
  for (const s of BOTH) tube(m, [[s * 0.86, 1.3, 2.18], [s * 0.86, 1.5, 2.2], [s * 0.87, 2.04, 2.33]], (t) => 0.02 - t * 0.014, BLACK, 5, false);
  // Back: spare on the tailgate, a can, lamps behind bars, hazard stripes along the bumper.
  lay(m, c.top, run([1.36, -0.62], [1.36, 0.62]), run([1.9, -0.62], [1.9, 0.62]), BLACK, { rows: 1, fine: 2, lift: 0.012 });
  lay(m, c.top, run([1.42, -0.54], [1.42, 0.54]), run([1.84, -0.54], [1.84, 0.54]), GLASS, { rows: 1, fine: 2, lift: 0.02 });
  trace(m, tail, [[-0.7, 0.8], [0.7, 0.8], [0.7, 1.2], [-0.7, 1.2]], 0.016, SEAM, { closed: true });
  spin(m, [0.12, 1.12, 2.44], [0, 0, 1], [[0.26, 0.08], [0.4, 0.1], [0.45, 0.04], [0.45, -0.08], [0.3, -0.12]], RUBBER, 22);
  spin(m, [0.12, 1.12, 2.44], [0, 0, 1], [[0, 0.05], [0.1, 0.05], [0.13, 0.0], [0.2, 0.0], [0.25, 0.075], [0.28, 0.08]], CARBON, 18);
  for (let i = 0; i < 6; i++) bolt([0.12 + Math.cos(i * 1.047) * 0.165, 1.12 + Math.sin(i * 1.047) * 0.165, 2.44], [0, 0, 1], 0.026);
  block(m, -0.56, 0.86, 2.4, 0.26, 0.38, 0.17, matt('#5c6b3a'), 0.03);
  block(m, -0.56, 1.24, 2.4, 0.1, 0.05, 0.08, BLACK, 0.012);
  for (const s of BOTH) {
    panel(m, tail, s * 0.88 - 0.1, s * 0.88 + 0.1, 0.8, 1.18, BLACK, 0.01, 1, 1);
    for (const [y, coat] of [[1.09, TAIL], [0.98, AMBER], [0.88, matt('#fff3da')]] as const) spin(m, tail(s * 0.88, y).p, [0, 0, 1], [[0, 0.04], [0.03, 0.035], [0.046, 0.01]], coat, 12);
    block(m, s * 0.94, 0.2, 2.24, 0.34, 0.4, 0.02, RUBBER, 0.004);
  }
  block(m, 0, 0.56, 2.42, 2.04, 0.19, 0.22, BLACK, 0.02);
  slats(m, 9, (_, t) => {
    const x = mix(-0.96, 0.84, t);
    sheet(m, [[x, x + 0.1], [x + 0.06, x + 0.16]].map(([a, d], k) => [a, d].map((v): Spot => ({ p: [Math.min(1, v), k ? 0.735 : 0.575, 2.534], n: [0, 0, 1] }))), matt('#ffc928'));
  });
  for (const z of [-1.52, 1.42]) tube(m, [[-0.86, R, z], [0.86, R, z]], 0.08, BLACK, 7);
  block(m, 0, 0.5, 0, 1.3, 0.2, 4.4, BLACK, 0.03);
  exhaust(m, -0.7, 0.5, 2.4, 0.05, 0.3);
  return from(m, {
    livery: 0, kinds: wheels(['lock', { wide: 0.36 }]),
    wheels: [{ x: 0.93, z: 1.42, r: R, kind: 0 }, { x: 0.93, z: -1.52, r: R, steer: true, kind: 0 }],
    pipes: [[-0.7, 0.5, 2.44]], tail: [[-0.88, 1.09, 2.36], [0.88, 1.09, 2.36]],
  });
}

export const DRAFTS_TWO: Draft[] = [
  { body: 'nightjar', name: 'Nightjar', kind: 'Endurance prototype racer', paint: NIGHT_PAINT, trim: '#ff5a45', build: nightjar },
  { body: 'starling', name: 'Starling', kind: 'Hyper roadster', paint: '#331550', trim: '#e0a83c', build: starling },
  { body: 'cardinal', name: 'Cardinal', kind: 'Mid-engine hypercar', paint: '#c40d0c', trim: '#d8dcda', build: cardinal },
  { body: 'hawkmoth', name: 'Hawkmoth', kind: 'Folded-metal concept', paint: '#4b5257', trim: '#ff6a13', build: hawkmoth },
  { body: 'bulwark', name: 'Bulwark', kind: 'Armoured four-by-four', paint: '#717a7d', trim: '#2d3436', build: bulwark },
];
