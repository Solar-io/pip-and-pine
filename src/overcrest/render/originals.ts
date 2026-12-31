// The five cars the game began with, rebuilt with the coachbuilder's tools. Same shapes, colours and names as ever.
import type { CarDef } from '../contract';
import type { Body } from './bodies';
import { AMBER, BLACK, block, BOTH, cabin, CARBON, CHROME, DARK, disc, ends, foil, GLASS, Hull, LAMP, lay, line, matt, mirrored, PAINT, plate, RUBBER, SHADE, sheet, spin, STEEL, still, TAIL, trace, TRIM, tube, type P2, type Spot } from './coach';
import { badge, door, exhaust, fins, from, glaze, mirrors, panel, round, run, SEAM, slats, splitter, wheels } from './fittings';
import { mix, norm, type V3 } from './math';
import { Mesh } from './mesh';

const ORANGE = matt('#ec5a2c');

// ---- Sparrow: small, round-eyed and ready to go ----
function coupe(): Body {
  const m = new Mesh();
  const b = new Hull({
    tail: 2.02, nose: -2.04,
    w: line([2.02, 0.78], [1.75, 0.875], [1.26, 0.945], [0.6, 0.905], [0, 0.89], [-0.6, 0.9], [-1.26, 0.94], [-1.7, 0.88], [-2.04, 0.74]),
    sill: line([2.02, 0.44], [1.75, 0.33], [1, 0.23], [-1, 0.21], [-1.75, 0.25], [-2.04, 0.32]), waist: still(0.6),
    hip: line([2.02, 0.935], [1.84, 0.93], [1.6, 0.965], [1.26, 0.985], [0.6, 0.915], [0, 0.885], [-0.7, 0.875], [-1.26, 0.89], [-1.7, 0.82], [-2.04, 0.7]),
    deck: line([2.02, 1.01], [1.84, 0.955], [1.55, 0.975], [1.2, 1.0], [0, 0.95], [-0.9, 0.93], [-1.35, 0.89], [-1.75, 0.8], [-2.04, 0.71]),
    tuck: still(0.1), lean: line([2.02, 0.09], [1.26, 0.15], [0, 0.08], [-1.26, 0.13], [-2.04, 0.08]), edge: line([2.02, 0.1], [1.26, 0.14], [0, 0.09], [-1.26, 0.12], [-2.04, 0.1]),
    brow: line([0.4, 0], [-0.6, 0], [-1.35, 0.03], [-1.9, 0.012]), round: 4,
    arches: [{ z: 1.26, y: 0.365, r: 0.43, flare: 0.05 }, { z: -1.26, y: 0.36, r: 0.42, flare: 0.045 }],
    soft: [0.035, 0.09], warp: ends(0.9, [-1.5, -2.04, 0.2, line([0.3, 0.12], [0.5, 0.02], [0.72, 0.02])], [1.6, 2.02, 0.1, line([0.4, -0.1], [0.8, 0], [1.0, 0.07])]),
  });
  b.skin(m);
  b.lips(m, PAINT, 0.035, 0.01);
  const c = cabin({
    tail: 1.44, nose: -0.92, sill: line([1.44, 0.95], [0.6, 0.9], [-0.92, 0.87]), w: line([1.44, 0.58], [0.9, 0.73], [0.4, 0.785], [-0.2, 0.8], [-0.92, 0.75]),
    roof: line([1.44, 1.0], [1.1, 1.14], [0.72, 1.3], [0.36, 1.385], [0, 1.4], [-0.2, 1.385], [-0.34, 1.34], [-0.92, 0.92]),
    lean: 0.23, tall: 0.48, edge: line([1.4, 0.05], [0.3, 0.09], [-0.9, 0.045]), crown: 0.04, step: 0.11, round: 4, marks: [-0.34], warp: ends(0.78, [0.1, -0.92, 0.17]),
  });
  c.skin(m, undefined, { caps: false, floor: false });
  glaze(m, c, { front: [-0.36, -0.86], rear: [0.68, 1.26], u: 0.87, sides: [{ low: [[-0.74, 0.16], [-0.1, 0.13], [0.42, 0.14]], high: [[-0.36, 0.9], [-0.1, 0.94], [0.42, 0.95]] }, { low: [[0.51, 0.15], [0.78, 0.22], [0.96, 0.42]], high: [[0.51, 0.95], [0.7, 0.92], [0.92, 0.74]] }] });
  // Heated-screen wires, wipers, gills in the pillar.
  slats(m, 5, (_, t) => trace(m, c.top, [[mix(0.76, 1.18, t), -0.74], [mix(0.76, 1.18, t), 0.74]], 0.007, STEEL, { lift: 0.013, fine: 5 }));
  for (const u of [-0.42, 0.3]) trace(m, c.top, [[-0.86, u], [-0.72, u + 0.44]], 0.016, BLACK, { lift: 0.016, fine: 4 });
  door(m, b, 0.52, -0.72, 0.3, 0.84);
  trace(m, b.side, [[0.78, 0.255], [-0.82, 0.24]], 0.04, CHROME, { rise: 0.013, sides: BOTH, fine: 7 });
  trace(m, b.top, [[-0.94, -0.9], [-1.86, -0.62]], 0.009, SEAM, { fine: 8 });
  trace(m, b.top, [[-0.94, 0.9], [-1.86, 0.62]], 0.009, SEAM, { fine: 8 });
  trace(m, b.top, [[1.46, -0.7], [1.86, -0.72]], 0.009, SEAM, { fine: 4 });
  trace(m, b.top, [[1.46, 0.7], [1.86, 0.72]], 0.009, SEAM, { fine: 4 });
  // Air for the heater: one long black slot across the bonnet, as she has always had.
  lay(m, b.top, run([-1.08, -0.44], [-1.08, 0.44]), run([-1.0, -0.46], [-1.0, 0.46]), DARK, { rows: 1, fine: 6, lift: 0.006 });
  slats(m, 2, (_, t) => trace(m, b.top, [[mix(-1.065, -1.02, t), -0.44], [mix(-1.065, -1.02, t), 0.44]], 0.014, BLACK, { rise: 0.016, fine: 5 }));
  const nose = b.end(-1), tail = b.end(1);
  // Big round lamps, each in a short tube that grows out of the wing.
  for (const s of BOTH) {
    const at: V3 = [s * 0.6, 0.625, -1.985], out: V3 = [s * 0.12, 0.05, -1];
    spin(m, at, out, [[0.168, -0.34], [0.162, -0.02], [0.15, 0.012]], PAINT, 20);
    spin(m, at, out, [[0.118, 0.006], [0.128, 0.034], [0.146, 0.03], [0.153, 0.004]], CHROME, 20);
    spin(m, at, out, [[0, 0.052], [0.06, 0.045], [0.12, 0.014]], LAMP, 20);
    // Two little driving lamps on a bar: this one goes places.
    spin(m, [s * 0.25, 0.59, -2.13], [0, 0.04, -1], [[0, -0.1], [0.05, -0.085], [0.083, -0.03], [0.086, 0.012], [0.086, 0.012], [0.072, 0.02]], CHROME, 18);
    spin(m, [s * 0.25, 0.59, -2.13], [0, 0.04, -1], [[0, 0.034], [0.04, 0.028], [0.074, 0.012]], AMBER, 18);
    tube(m, [[s * 0.25, 0.42, -2.09], [s * 0.25, 0.52, -2.09]], 0.013, CHROME, 6);
  }
  panel(m, nose, -0.42, 0.42, 0.475, 0.6, DARK, 0.006, 8, 1);
  slats(m, 3, (_, t) => trace(m, nose, [[-0.4, mix(0.5, 0.575, t)], [0.4, mix(0.5, 0.575, t)]], 0.011, STEEL, { rise: 0.012, fine: 6 }));
  trace(m, nose, [[-0.44, 0.465], [0.44, 0.465], [0.44, 0.61], [-0.44, 0.61]], 0.016, CHROME, { rise: 0.014, closed: true, fine: 5 });
  // Slim bumpers with rubber buffers, wrapped round the corners.
  const bar = (dir: 1 | -1, z: number, half: number, y: number) => {
    tube(m, [[-half, y, z - dir * 0.34], [-half + 0.03, y, z - dir * 0.16], [-half + 0.15, y, z - dir * 0.045], [-0.34, y, z], [0, y, z + dir * 0.012], [0.34, y, z], [half - 0.15, y, z - dir * 0.045], [half - 0.03, y, z - dir * 0.16], [half, y, z - dir * 0.34]], 0.036, CHROME, 8);
    for (const s of BOTH) block(m, s * 0.44, y - 0.07, z + dir * 0.02, 0.055, 0.15, 0.07, RUBBER, 0.02);
  };
  bar(-1, -2.1, 0.86, 0.43);
  bar(1, 2.08, 0.87, 0.5);
  panel(m, nose, -0.5, 0.5, 0.34, 0.385, DARK, 0.006, 6, 1);
  // Tail: a kicked-up edge over a dark panel, red and amber rounds in it.
  panel(m, tail, -0.73, 0.73, 0.585, 0.815, DARK, 0.006, 8);
  trace(m, tail, [[-0.75, 0.57], [0.75, 0.57], [0.75, 0.83], [-0.75, 0.83]], 0.016, CHROME, { rise: 0.014, closed: true, fine: 5 });
  round(m, tail, 0.6, 0.7, 0.083, TAIL);
  round(m, tail, 0.385, 0.7, 0.062, AMBER);
  badge(m, tail, 0.7);
  for (const x of [0.36, 0.5]) exhaust(m, x, 0.345, 2.06, 0.048, 0.26);
  mirrors(m, 0.85, 0.965, -0.6);
  spin(m, b.side(1.36, 0.86).p, b.side(1.36, 0.86).n, [[0, 0.012], [0.05, 0.01], [0.06, 0]], CHROME, 12);
  return from(m, {
    livery: 4, kinds: wheels(['steel', { wide: 0.38 }]),
    wheels: [{ x: 0.8, z: 1.26, r: 0.365, kind: 0 }, { x: 0.8, z: -1.26, r: 0.36, steer: true, kind: 0 }],
    pipes: [[0.36, 0.345, 2.1], [0.5, 0.345, 2.1]], tail: [[-0.6, 0.72, 2.06], [0.6, 0.72, 2.06]],
  });
}

// ---- Badger: heavy shoulders ----
function muscle(): Body {
  const m = new Mesh();
  const b = new Hull({
    tail: 2.3, nose: -2.4,
    w: line([2.3, 0.92], [1.95, 0.975], [1.4, 1.03], [0.75, 0.965], [0, 0.94], [-0.75, 0.95], [-1.48, 1.015], [-2.05, 0.98], [-2.4, 0.93]),
    sill: line([2.3, 0.44], [1.95, 0.32], [1, 0.235], [-1, 0.23], [-2.05, 0.25], [-2.4, 0.33]), waist: still(0.66),
    hip: line([2.3, 1.06], [2.05, 1.045], [1.8, 1.05], [1.4, 1.075], [0.75, 0.985], [0.1, 0.945], [-0.75, 0.945], [-1.48, 1.0], [-2.05, 0.955], [-2.4, 0.885]),
    deck: line([2.3, 1.125], [2.0, 1.04], [1.7, 1.045], [0.6, 1.02], [-0.7, 1.0], [-1.5, 0.995], [-2.1, 0.95], [-2.4, 0.9]),
    tuck: line([2.3, 0.09], [0, 0.12], [-2.4, 0.08]), lean: line([2.3, 0.07], [1.4, 0.15], [0, 0.06], [-1.48, 0.13], [-2.4, 0.05]), edge: line([2.3, 0.05], [1.4, 0.11], [0, 0.06], [-1.48, 0.1], [-2.4, 0.05]),
    brow: line([2.2, 0], [1.4, 0.03], [0.6, 0], [-0.7, 0.004], [-1.48, 0.035], [-2.3, 0]), round: 4, across: 5,
    arches: [{ z: 1.4, y: 0.4, r: 0.475, flare: 0.065 }, { z: -1.48, y: 0.385, r: 0.455, flare: 0.05 }],
    soft: [0.03, 0.035], warp: ends(0.95, [-2.0, -2.4, 0.1, line([0.3, 0.14], [0.5, 0.05], [0.7, 0.02], [0.88, -0.05])], [2.0, 2.3, 0.07, line([0.4, -0.1], [0.7, -0.03], [0.92, 0.0], [1.1, 0.12])]),
  });
  b.skin(m);
  b.lips(m, PAINT, 0.045, 0.014);
  const c = cabin({
    tail: 1.66, nose: -0.68, sill: line([1.66, 0.99], [0.6, 0.94], [-0.68, 0.92]), w: line([1.66, 0.7], [1.1, 0.79], [0.6, 0.83], [-0.68, 0.815]),
    roof: line([1.66, 1.03], [1.4, 1.12], [1.0, 1.29], [0.72, 1.365], [0.4, 1.385], [0.05, 1.375], [-0.1, 1.33], [-0.68, 0.965]),
    lean: 0.19, tall: 0.42, edge: line([1.6, 0.04], [0.4, 0.06], [-0.6, 0.035]), crown: 0.03, step: 0.12, marks: [-0.1], warp: ends(0.82, [0.2, -0.68, 0.12]),
  });
  c.skin(m, undefined, { caps: false, floor: false });
  glaze(m, c, { front: [-0.12, -0.62], rear: [0.98, 1.46], u: 0.86, sides: [{ low: [[-0.5, 0.15], [0.56, 0.13]], high: [[-0.14, 0.92], [0.56, 0.95]] }, { low: [[0.65, 0.14], [0.98, 0.26]], high: [[0.65, 0.95], [0.86, 0.9]] }] });
  slats(m, 5, (_, t) => trace(m, c.top, [[mix(1.05, 1.39, t), -0.74], [mix(1.05, 1.39, t), 0.74]], 0.007, STEEL, { lift: 0.013, fine: 5 }));
  for (const u of [-0.5, 0.2]) trace(m, c.top, [[-0.63, u], [-0.5, u + 0.46]], 0.016, BLACK, { lift: 0.016, fine: 4 });
  door(m, b, 0.7, -0.5, 0.31, 0.89);
  for (const u of [-0.88, 0.88]) {
    trace(m, b.top, [[-0.74, u], [-2.25, u * 0.98]], 0.01, SEAM, { fine: 10 });
    trace(m, b.top, [[1.7, u * 0.94], [2.2, u * 0.94]], 0.01, SEAM, { fine: 4 });
  }
  // The scoop stands through the bonnet, with a pair of flaps in its mouth and a vent each side.
  const top = (z: number) => b.height(z);
  const scoop = new Hull({
    tail: -0.84, nose: -1.74, w: line([-0.84, 0.26], [-1.3, 0.3], [-1.74, 0.31]), sill: (z) => top(z) - 0.04, waist: (z) => top(z), hip: line([-0.84, 1.01], [-1.2, 1.115], [-1.74, 1.15]), deck: line([-0.84, 1.02], [-1.2, 1.14], [-1.74, 1.18]),
    tuck: still(-0.05), lean: still(0.035), edge: still(0.045), soft: [0.02, 0.03], side: 2, round: 2, across: 3, step: 0.18, warp: ends(0.32, [-1.5, -1.74, 0.04, line([0.98, 0.07], [1.2, 0])]),
  });
  scoop.skin(m, () => TRIM, { floor: false });
  const mouth = scoop.end(-1);
  panel(m, mouth, -0.25, 0.25, 1.01, 1.135, SHADE, 0.006, 3);
  for (const x of [-0.125, 0.125]) panel(m, mouth, x - 0.105, x + 0.105, 1.03, 1.115, STEEL, 0.012, 1, 1);
  for (const s of BOTH) {
    lay(m, b.top, run([-1.46, s * 0.5], [-1.46, s * 0.74]), run([-0.98, s * 0.46], [-0.98, s * 0.7]), DARK, { rows: 6, fine: 2, lift: 0.006 });
    slats(m, 5, (_, t) => trace(m, b.top, [[mix(-1.4, -1.03, t), s * mix(0.505, 0.47, t)], [mix(-1.4, -1.03, t), s * mix(0.735, 0.705, t)]], 0.05, PAINT, { rise: 0.016, fine: 2 }));
    // Pipes down the side, in slotted shields.
    tube(m, [[s * 0.78, 0.26, -1.0], [s * 0.96, 0.225, -0.88], [s * 1.0, 0.215, -0.72], [s * 1.0, 0.215, 0.72], [s * 0.97, 0.21, 0.86], [s * 0.86, 0.21, 0.98]], 0.058, CHROME, 10);
    slats(m, 9, (_, t) => block(m, s * 1.052, 0.2, mix(-0.62, 0.62, t), 0.014, 0.03, 0.085, DARK, 0.004));
  }
  // Face: a deep black grille, four round lamps, a broad bumper with rubber buffers to lean on people with.
  const nose = b.end(-1), tail = b.end(1);
  panel(m, nose, -0.86, 0.86, 0.565, 0.835, DARK, 0.005, 10);
  slats(m, 4, (_, t) => trace(m, nose, [[-0.36, mix(0.605, 0.795, t)], [0.36, mix(0.605, 0.795, t)]], 0.013, STEEL, { rise: 0.014, fine: 5 }));
  trace(m, nose, [[-0.88, 0.55], [0.88, 0.55], [0.88, 0.85], [-0.88, 0.85]], 0.024, CHROME, { rise: 0.02, closed: true, fine: 6 });
  round(m, nose, 0.71, 0.7, 0.108, LAMP);
  round(m, nose, 0.475, 0.7, 0.09, LAMP);
  block(m, 0, 0.665, -2.43, 0.16, 0.07, 0.03, TRIM, 0.012);
  const bumper = (dir: 1 | -1, z: number, y: number) => {
    const half: P2[] = [[0.985, 0.42], [0.98, 0.22], [0.945, 0.12], [0.84, 0.06], [0.6, 0.025], [0.3, 0.005]], way: P2[] = [...half.map(([x, d]): P2 => [-x, d]), ...[...half].reverse()];
    const cut: P2[] = [[-0.085, 0], [-0.06, 0.035], [0, 0.05], [0.06, 0.035], [0.085, 0], [0.075, -0.09]], up = [-1, -0.6, 0, 0.6, 1, 1];
    sheet(m, way.map(([x, d], i) => {
      const a = way[Math.max(0, i - 1)], c = way[Math.min(way.length - 1, i + 1)], k = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = (c[1] - a[1]) / k, nz = (c[0] - a[0]) / k;
      return cut.map(([h, out], j): Spot => ({ p: [x + nx * out, y + h, z + dir * (nz * out - d)], n: norm([nx, up[j], dir * nz]) }));
    }), CHROME);
    for (const s of BOTH) block(m, s * 0.36, y - 0.1, z + dir * 0.045, 0.085, 0.21, 0.08, RUBBER, 0.025);
  };
  bumper(-1, -2.44, 0.46);
  bumper(1, 2.3, 0.535);
  for (const s of BOTH) panel(m, nose, s * 0.66 - 0.11, s * 0.66 + 0.11, 0.345, 0.385, AMBER, 0.012, 2, 1);
  block(m, 0, 0.24, -2.2, 1.7, 0.07, 0.3, BLACK, 0.018);
  // Tail: three fat lamps each side in a dark panel, four pipes, and a tail that kicks up.
  panel(m, tail, -0.86, 0.86, 0.655, 0.9, DARK, 0.005, 8);
  for (const s of BOTH) for (const x of [0.33, 0.515, 0.7]) {
    panel(m, tail, s * x - 0.076, s * x + 0.076, 0.685, 0.87, TAIL, 0.02, 1, 1);
    trace(m, tail, [[s * x - 0.076, 0.685], [s * x + 0.076, 0.685], [s * x + 0.076, 0.87], [s * x - 0.076, 0.87]], 0.014, CHROME, { rise: 0.026, closed: true });
  }
  trace(m, tail, [[-0.88, 0.64], [0.88, 0.64], [0.88, 0.915], [-0.88, 0.915]], 0.018, CHROME, { rise: 0.015, closed: true, fine: 6 });
  badge(m, tail, 0.775);
  for (const s of BOTH) {
    for (const x of [0.5, 0.66]) exhaust(m, s * x, 0.36, 2.34, 0.058, 0.3);
  }
  block(m, 0, 0.33, 2.12, 0.86, 0.12, 0.2, BLACK, 0.03);
  mirrors(m, 0.885, 1.02, -0.36);
  return from(m, {
    livery: 1, kinds: wheels(['five', { wide: 0.46 }], ['five', { wide: 0.38 }]),
    wheels: [{ x: 0.835, z: 1.4, r: 0.4, kind: 0 }, { x: 0.86, z: -1.48, r: 0.385, steer: true, kind: 1 }],
    pipes: [[-0.58, 0.36, 2.38], [0.58, 0.36, 2.38]], tail: [[-0.5, 0.79, 2.36], [0.5, 0.79, 2.36]],
  });
}

// ---- Kestrel: a tall hatch on box arches, lit for the woods ----
function rally(): Body {
  const m = new Mesh();
  const b = new Hull({
    tail: 1.94, nose: -2.0,
    w: line([1.94, 0.86], [1.7, 0.915], [1.22, 0.95], [0.6, 0.925], [0, 0.915], [-0.6, 0.92], [-1.22, 0.95], [-1.7, 0.9], [-2.0, 0.82]),
    sill: line([1.94, 0.46], [1.7, 0.36], [1, 0.3], [-1, 0.3], [-1.7, 0.31], [-2.0, 0.36]), waist: still(0.68),
    hip: line([1.94, 1.0], [1.5, 1.04], [0.8, 1.02], [0, 0.985], [-0.8, 0.965], [-1.3, 0.955], [-1.75, 0.89], [-2.0, 0.8]),
    deck: line([1.94, 1.04], [1.4, 1.08], [0, 1.03], [-0.9, 1.0], [-1.4, 0.965], [-1.8, 0.89], [-2.0, 0.81]),
    tuck: still(0.08), lean: line([1.94, 0.07], [0, 0.06], [-2.0, 0.07]), edge: line([1.94, 0.06], [0, 0.06], [-2.0, 0.07]),
    arches: [{ z: 1.22, y: 0.4, r: 0.46, flare: 0.105 }, { z: -1.22, y: 0.4, r: 0.46, flare: 0.105 }],
    soft: [0.04, 0.05], warp: ends(0.9, [-1.55, -2.0, 0.13, line([0.35, 0.1], [0.5, 0.02], [0.8, 0.04])], [1.7, 1.94, 0.05, line([0.45, -0.08], [1.0, 0])]),
  });
  b.skin(m);
  b.lips(m, PAINT, 0.06, 0.02);
  const c = cabin({
    tail: 1.9, nose: -0.94, sill: line([1.9, 1.02], [0.6, 0.98], [-0.94, 0.94]), w: line([1.9, 0.74], [1.4, 0.81], [0.6, 0.845], [-0.2, 0.845], [-0.94, 0.8]),
    roof: line([1.9, 1.07], [1.78, 1.18], [1.5, 1.44], [1.36, 1.495], [0.8, 1.53], [0, 1.54], [-0.24, 1.525], [-0.36, 1.48], [-0.94, 0.98]),
    lean: 0.19, tall: 0.5, edge: still(0.055), crown: 0.03, step: 0.14, marks: [1.44, -0.36], warp: ends(0.84, [0.1, -0.94, 0.13]),
  });
  // Black pillars, so the glass reads as one band round the front.
  c.skin(m, (_zone, z) => (z < -0.36 ? BLACK : PAINT), { caps: false, floor: false });
  glaze(m, c, { front: [-0.38, -0.87], rear: [1.5, 1.8], u: 0.88, sides: [{ low: [[-0.76, 0.12], [0.4, 0.1]], high: [[-0.4, 0.92], [0.4, 0.95]] }, { low: [[0.49, 0.1], [1.12, 0.1]], high: [[0.49, 0.95], [1.12, 0.95]] }, { low: [[1.21, 0.1], [1.6, 0.13]], high: [[1.21, 0.95], [1.42, 0.93]] }] });
  for (const u of [-0.42, 0.3]) trace(m, c.top, [[-0.88, u], [-0.74, u + 0.44]], 0.016, BLACK, { lift: 0.016, fine: 4 });
  slats(m, 4, (_, t) => trace(m, c.top, [[mix(1.55, 1.75, t), -0.76], [mix(1.55, 1.75, t), 0.76]], 0.007, STEEL, { lift: 0.013, fine: 5 }));
  door(m, b, 0.47, -0.72, 0.35, 0.93);
  // The back door is cut round the wheel arch.
  trace(m, b.side, [[1.17, 0.93], [0.96, 0.885], [0.8, 0.775], [0.71, 0.62], [0.68, 0.42], [0.62, 0.355], [0.52, 0.35]], 0.012, SEAM, { sides: BOTH, fine: 3, lift: 0.009 });
  for (const s of BOTH) {
    const p = mirrored(b.side, s)(1.02, 0.85).p;
    block(m, p[0], p[1] + 0.02, p[2] - 0.1, 0.035, 0.03, 0.17, CHROME, 0.01);
    block(m, s * 0.9, 0.235, 0, 0.08, 0.075, 1.3, BLACK, 0.02);
  }
  // Roof scoop, aerial, rain gutters.
  const scoop = new Hull({ tail: 0.42, nose: -0.2, w: line([0.42, 0.19], [-0.2, 0.25]), sill: still(1.5), waist: still(1.53), hip: line([0.42, 1.545], [0.1, 1.625], [-0.2, 1.645]), deck: line([0.42, 1.55], [0.1, 1.645], [-0.2, 1.665]), edge: still(0.035), lean: still(0.02), soft: [0.02, 0.02], side: 1, round: 3, across: 3, step: 0.16, warp: ends(0.25, [0, -0.2, 0.03, line([1.5, 0.04], [1.66, 0])]) });
  scoop.skin(m, () => TRIM, { floor: false });
  panel(m, scoop.end(-1), -0.2, 0.2, 1.555, 1.632, SHADE, 0.006, 3, 1);
  trace(m, scoop.end(-1), [[0, 1.555], [0, 1.632]], 0.018, STEEL, { rise: 0.014 });
  tube(m, [[0.5, 1.52, 0.72], [0.505, 1.58, 0.75], [0.525, 1.84, 0.95]], (t) => 0.013 - t * 0.008, BLACK, 5, false);
  for (const s of BOTH) trace(m, c.top, [[-0.3, s * 0.97], [1.42, s * 0.97]], 0.022, BLACK, { rise: 0.016, fine: 8 });
  // Bonnet: shut lines, two hot-air vents, pins.
  for (const s of BOTH) {
    trace(m, b.top, [[-0.98, s * 0.9], [-1.88, s * 0.82]], 0.01, SEAM, { fine: 7 });
    lay(m, b.top, run([-1.5, s * 0.2], [-1.5, s * 0.6]), run([-1.18, s * 0.24], [-1.18, s * 0.66]), DARK, { rows: 4, fine: 3, lift: 0.006 });
    slats(m, 4, (_, t) => trace(m, b.top, [[mix(-1.45, -1.23, t), s * mix(0.21, 0.24, t)], [mix(-1.45, -1.23, t), s * mix(0.605, 0.645, t)]], 0.036, PAINT, { rise: 0.014, fine: 3 }));
  }
  const nose = b.end(-1), tail = b.end(1);
  // Four lamps in a black pod across the front of the bonnet.
  const pod = new Hull({ tail: -1.72, nose: -2.0, w: line([-1.72, 0.55], [-2.0, 0.6]), sill: line([-1.72, 0.84], [-2.0, 0.8]), waist: still(0.9), hip: line([-1.72, 0.93], [-1.85, 1.02], [-2.0, 1.055]), deck: line([-1.72, 0.94], [-1.85, 1.035], [-2.0, 1.07]), tuck: still(0.03), lean: still(0.03), edge: still(0.05), soft: [0.02, 0.03], side: 2, round: 3, across: 3, step: 0.1, warp: ends(0.6, [-1.8, -2.0, 0.05]) });
  pod.skin(m, () => BLACK, { floor: false });
  for (const x of [0.15, 0.445]) round(m, pod.end(-1), x, 0.935, 0.105, LAMP, { bezel: STEEL, deep: 0.035 });
  // Face: a black mouth between round lamps, a tow hook, and a tray under it all.
  panel(m, nose, -0.42, 0.42, 0.555, 0.74, DARK, 0.006, 8);
  slats(m, 4, (_, t) => trace(m, nose, [[-0.41, mix(0.585, 0.71, t)], [0.41, mix(0.585, 0.71, t)]], 0.011, STEEL, { rise: 0.012, fine: 6 }));
  round(m, nose, 0.6, 0.665, 0.112, LAMP, { bezel: STEEL });
  trace(m, nose, [[-0.8, 0.51], [0.8, 0.51]], 0.05, BLACK, { rise: 0.05, fine: 10 });
  panel(m, nose, -0.56, 0.56, 0.38, 0.465, DARK, 0.006, 8, 1);
  for (const s of BOTH) panel(m, nose, s * 0.69 - 0.07, s * 0.69 + 0.07, 0.4, 0.455, AMBER, 0.012, 2, 1);
  m.at(0, 0.27, -1.93, () => block(m, 0, 0, 0, 1.0, 0.03, 0.42, STEEL, 0.01), 0, 1, 0.32);
  splitter(m, 0.9, 0.35, -2.13, 0.2, 0.4, BLACK);
  // Tow rings, front and back.
  for (const [x, y, z] of [[0.34, 0.43, -2.12], [-0.42, 0.5, 2.03]]) tube(m, Array.from({ length: 11 }, (_, i): V3 => [x, y + Math.sin((i / 10) * 6.283) * 0.048, z + Math.cos((i / 10) * 6.283) * 0.048]), 0.015, ORANGE, 6, false);
  // The wing: a cream blade held high between black plates, a painted one under it.
  for (const s of BOTH) {
    plate(m, [[1.36, 1.46], [1.62, 1.4], [1.8, 1.76], [1.62, 1.78]], s * 0.5, 0.03, BLACK);
    plate(m, [[1.5, 1.62], [2.0, 1.66], [2.02, 1.92], [1.56, 1.84]], s * 0.8, 0.024, BLACK);
  }
  foil(m, { half: 0.79, y: 1.795, z: 1.77, chord: 0.42, tilt: -0.02, thick: 0.09, sag: 0.04, steps: 2 }, TRIM);
  foil(m, { half: 0.68, y: 1.535, z: 1.55, chord: 0.3, tilt: 0.06, thick: 0.08, sag: 0.02, steps: 4, lift: -0.03 }, PAINT);
  // Tail: tall lamps at the corners, plate between, one wide pipe.
  panel(m, tail, -0.8, 0.8, 0.7, 0.975, DARK, 0.005, 8);
  for (const s of BOTH) {
    panel(m, tail, s * 0.67 - 0.105, s * 0.67 + 0.105, 0.8, 0.955, TAIL, 0.02, 2, 1);
    panel(m, tail, s * 0.67 - 0.105, s * 0.67 + 0.105, 0.72, 0.785, AMBER, 0.02, 2, 1);
    // Flaps behind every wheel.
    for (const [z, x, y] of [[1.74, 0.86, 0.1], [-0.7, 0.87, 0.12]]) block(m, s * x, y, z, 0.27, 0.36, 0.022, ORANGE, 0.006);
  }
  badge(m, tail, 0.84);
  trace(m, tail, [[-0.88, 0.6], [0.88, 0.6]], 0.075, BLACK, { rise: 0.05, fine: 8 });
  panel(m, tail, -0.6, 0.6, 0.49, 0.555, DARK, 0.006, 5, 1);
  m.at(0, 0.36, 1.84, () => block(m, 0, 0, 0, 0.96, 0.04, 0.34, BLACK, 0.012), 0, 1, -0.35);
  fins(m, [-0.4, -0.13, 0.13], [[1.7, 0.27], [1.98, 0.3], [2.0, 0.44], [1.8, 0.4]]);
  exhaust(m, 0.42, 0.42, 2.06, 0.078, 0.34);
  mirrors(m, 0.89, 1.03, -0.62);
  return from(m, {
    livery: 3, kinds: wheels(['mesh', { wide: 0.38 }]),
    wheels: [{ x: 0.86, z: 1.22, r: 0.395, kind: 0 }, { x: 0.86, z: -1.22, r: 0.395, steer: true, kind: 0 }],
    pipes: [[0.42, 0.42, 2.1]], tail: [[-0.67, 0.88, 1.98], [0.67, 0.88, 1.98]],
  });
}

// ---- Lynx: one straight line from the nose to the roof ----
function wedge(): Body {
  const m = new Mesh();
  const b = new Hull({
    tail: 2.14, nose: -2.3,
    w: line([2.14, 0.95], [1.7, 1.02], [1.36, 1.035], [0.8, 1.01], [0.1, 0.955], [-0.6, 0.945], [-1.4, 0.975], [-1.9, 0.94], [-2.3, 0.86]),
    sill: line([2.14, 0.42], [1.8, 0.27], [1, 0.165], [-1.8, 0.16], [-2.3, 0.2]), waist: line([2.14, 0.62], [0.6, 0.5], [-1.4, 0.46], [-2.3, 0.3]),
    hip: line([2.14, 0.95], [1.4, 0.955], [0.6, 0.875], [-0.3, 0.805], [-1.0, 0.795], [-1.4, 0.79], [-1.78, 0.645], [-2.3, 0.405]),
    deck: line([2.14, 0.965], [1.4, 0.97], [0.6, 0.93], [-0.6, 0.83], [-1.2, 0.72], [-1.75, 0.6], [-2.3, 0.415]),
    tuck: line([2.14, 0.08], [0, 0.12], [-2.3, 0.05]), lean: line([2.14, 0.06], [1.36, 0.08], [0, 0.07], [-2.3, 0.05]), edge: still(0.022), round: 2, across: 5,
    arches: [{ z: 1.36, y: 0.375, r: 0.435, flare: 0.03 }, { z: -1.4, y: 0.34, r: 0.395, flare: 0.035 }],
    soft: [0.015, 0.015], warp: ends(0.95, [-1.7, -2.3, 0.2], [1.8, 2.14, 0.05, line([0.4, -0.1], [0.95, 0.03])]),
  });
  b.skin(m);
  b.lips(m, PAINT, 0.03, 0.01);
  const c = cabin({
    tail: 1.3, nose: -1.26, sill: line([1.3, 0.93], [0.6, 0.87], [-0.4, 0.8], [-1.26, 0.69]), w: line([1.3, 0.7], [0.5, 0.79], [-0.3, 0.8], [-1.26, 0.74]),
    roof: line([1.3, 0.985], [0.9, 1.07], [0.5, 1.145], [0.3, 1.165], [-0.1, 1.17], [-0.24, 1.155], [-0.37, 1.12], [-1.26, 0.725]),
    lean: 0.24, tall: 0.36, edge: still(0.03), crown: 0.025, step: 0.14, marks: [0.42, -0.37], warp: ends(0.77, [-0.1, -1.26, 0.18]),
  });
  c.skin(m, (zone, z) => (zone !== 'side' && z > -0.37 && z < 0.44 ? BLACK : PAINT), { caps: false, floor: false });
  glaze(m, c, { front: [-0.37, -1.2], u: 0.91, sides: [{ low: [[-1.0, 0.2], [-0.4, 0.14], [0.22, 0.14]], high: [[-0.44, 0.9], [-0.2, 0.94], [0.22, 0.95]] }, { low: [[0.31, 0.14], [0.94, 0.24]], high: [[0.31, 0.95], [0.72, 0.9]] }] });
  trace(m, c.top, [[-1.18, 0.05], [-0.62, -0.4]], 0.018, BLACK, { lift: 0.016, fine: 6 });
  door(m, b, 0.26, -0.66, 0.25, 0.78, 0);
  // Slats over the engine, wide as the back window.
  lay(m, c.top, run([0.48, -0.88], [0.48, 0.88]), run([1.26, -0.86], [1.26, 0.86]), DARK, { rows: 6, fine: 6, lift: 0.004 });
  slats(m, 6, (_, t) => {
    const z = mix(0.56, 1.2, t), p = c.top(z, 0).p, w = c.top(z, 0.88).p[0];
    m.at(0, p[1] + 0.022, p[2], () => block(m, 0, 0, 0, w * 2, 0.016, 0.115, TRIM, 0.005), 0, 1, 0.06);
  });
  // Flank: five blades run back over the door into a deep intake, clear of the painted line.
  lay(m, b.side, [[0.93, 0.545], [0.5, 0.55], [-0.34, 0.605]], [[0.93, 0.805], [0.5, 0.77], [-0.34, 0.665]], DARK, { sides: BOTH, fine: 7, rows: 5, lift: 0.006 });
  slats(m, 5, (_, t) => trace(m, b.side, [[0.95, mix(0.55, 0.8, t)], [0.5, mix(0.555, 0.765, t)], [-0.36, mix(0.607, 0.663, t)]], 0.026, PAINT, { rise: 0.03, sides: BOTH, fine: 7 }));
  for (const s of BOTH) block(m, s * 0.92, 0.12, -0.02, 0.13, 0.05, 1.94, BLACK, 0.012);
  // Pop-up lamps, always up: a pair of ears.
  for (const s of BOTH) {
    const wing = mirrored(b.top, s), foot = wing(-1.5, 0.66).p, head = wing(-1.86, 0.66).p, x = s * 0.6, y = head[1], z = head[2];
    plate(m, [[foot[2], foot[1] - 0.012], [z, y - 0.03], [z, y + 0.135], [z + 0.05, y + 0.15]], x, 0.36, PAINT);
    block(m, x, y + 0.004, z - 0.008, 0.33, 0.118, 0.03, DARK, 0.006);
    for (const k of [-1, 1]) block(m, x + k * 0.078, y + 0.02, z - 0.024, 0.138, 0.086, 0.02, LAMP, 0.008);
    trace(m, wing, [[-1.46, 0.43], [-1.9, 0.41]], 0.01, SEAM, { fine: 4 });
    lay(m, wing, run([-1.36, 0.24], [-1.36, 0.42]), run([-1.27, 0.25], [-1.27, 0.43]), DARK, { rows: 1, fine: 2, lift: 0.006 });
  }
  trace(m, b.top, [[-1.62, -0.36], [-1.62, 0.36]], 0.01, SEAM, { fine: 6 });
  // Nose: a slim black mouth with amber at its ends, a tray under it.
  const nose = b.end(-1), tail = b.end(1);
  panel(m, nose, -0.82, 0.82, 0.285, 0.385, TRIM, 0.005, 12, 1); // the side line, carried round the front
  panel(m, nose, -0.7, 0.7, 0.235, 0.335, DARK, 0.009, 10, 1);
  for (const s of BOTH) {
    panel(m, nose, s * 0.61 - 0.08, s * 0.61 + 0.08, 0.255, 0.315, AMBER, 0.015, 2, 1);
    trace(m, nose, [[s * 0.3, 0.235], [s * 0.3, 0.335]], 0.02, STEEL, { rise: 0.02 });
  }
  splitter(m, 0.94, 0.15, -2.46, 0.26, 0.5);
  // Tail: a thin red line right across, a square lamp under each end, dark ribs between.
  panel(m, tail, -0.9, 0.9, 0.508, 0.6, TRIM, 0.004, 8, 1);
  panel(m, tail, -0.87, 0.87, 0.57, 0.9, DARK, 0.008, 8, 3);
  panel(m, tail, -0.85, 0.85, 0.825, 0.872, TAIL, 0.02, 8, 1);
  slats(m, 4, (_, t) => { for (const s of BOTH) trace(m, tail, [[s * 0.27, mix(0.61, 0.77, t)], [s * 0.55, mix(0.61, 0.77, t)]], 0.024, TRIM, { rise: 0.018, fine: 3 }); });
  for (const s of BOTH) {
    panel(m, tail, s * 0.72 - 0.12, s * 0.72 + 0.12, 0.665, 0.795, TAIL, 0.02, 2, 1);
    panel(m, tail, s * 0.72 - 0.12, s * 0.72 + 0.12, 0.6, 0.645, AMBER, 0.02, 2, 1);
    exhaust(m, s * 0.13, 0.475, 2.2, 0.07, 0.24);
    // A wing that grows out of the hips.
    plate(m, [[1.5, 0.93], [2.1, 0.93], [2.27, 1.02], [2.3, 1.25], [2.02, 1.25], [1.86, 1.1]], s * 0.935, 0.034, PAINT, BLACK);
  }
  foil(m, { half: 0.925, y: 1.205, z: 2.13, chord: 0.33, tilt: 0.08, thick: 0.1, sag: 0.05, steps: 2 }, BLACK);
  badge(m, tail, 0.685);
  m.at(0, 0.27, 1.98, () => block(m, 0, 0, 0, 1.6, 0.035, 0.46, BLACK, 0.012), 0, 1, -0.28);
  fins(m, [-0.6, -0.36, 0.36, 0.6], [[1.78, 0.17], [2.18, 0.2], [2.2, 0.42], [1.9, 0.36]]);
  mirrors(m, 0.86, 0.9, -0.76);
  return from(m, {
    livery: 2, kinds: wheels(['five', { wide: 0.54 }], ['five', { wide: 0.42 }]),
    wheels: [{ x: 0.82, z: 1.36, r: 0.375, kind: 0 }, { x: 0.83, z: -1.4, r: 0.34, steer: true, kind: 1 }],
    pipes: [[-0.13, 0.475, 2.24], [0.13, 0.475, 2.24]], tail: [[-0.75, 0.84, 2.2], [0.75, 0.84, 2.2]],
  });
}

// ---- Comet: glass at the front, a fin behind it, and one great pipe ----
function hyper(): Body {
  const m = new Mesh();
  const b = new Hull({
    tail: 2.22, nose: -2.42,
    w: line([2.22, 0.92], [1.8, 1.02], [1.42, 1.045], [0.85, 1.0], [0.2, 0.92], [-0.6, 0.92], [-1.42, 0.99], [-1.95, 0.93], [-2.42, 0.72]),
    sill: line([2.22, 0.42], [1.85, 0.28], [1, 0.155], [-1.85, 0.15], [-2.42, 0.2]), waist: line([2.22, 0.68], [0.6, 0.52], [-1.42, 0.48], [-2.42, 0.29]),
    hip: line([2.22, 0.93], [1.85, 0.99], [1.42, 0.985], [0.8, 0.87], [0.1, 0.77], [-0.7, 0.77], [-1.1, 0.815], [-1.42, 0.82], [-1.85, 0.68], [-2.42, 0.4]),
    deck: line([2.22, 0.95], [1.8, 0.96], [1.2, 0.95], [0.3, 0.87], [-0.7, 0.71], [-1.4, 0.55], [-1.95, 0.44], [-2.42, 0.36]),
    tuck: line([2.22, 0.1], [0, 0.15], [-2.42, 0.05]), lean: line([2.22, 0.07], [1.42, 0.14], [0, 0.08], [-1.42, 0.13], [-2.42, 0.05]), edge: line([2.22, 0.05], [1.42, 0.085], [0, 0.05], [-1.42, 0.055], [-2.42, 0.03]),
    crest: line([-0.7, 0], [-1.3, 0.75], [-2.1, 0.75], [-2.42, 0.3]), across: 7, round: 3,
    arches: [{ z: 1.42, y: 0.38, r: 0.44, flare: 0.045 }, { z: -1.42, y: 0.36, r: 0.41, flare: 0.045 }],
    soft: [0.03, 0.03], warp: ends(0.95, [-1.5, -2.42, 0.34, line([0.2, 0.1], [0.4, 0])], [1.7, 2.22, 0.12, line([0.4, -0.14], [0.95, 0.05])]),
  });
  b.skin(m);
  b.lips(m, PAINT, 0.03, 0.01);
  const c = cabin({
    tail: 1.9, nose: -1.5, sill: line([1.9, 0.92], [0.6, 0.82], [-0.5, 0.7], [-1.5, 0.52]), w: line([1.9, 0.12], [1.2, 0.34], [0.5, 0.6], [-0.2, 0.7], [-0.9, 0.67], [-1.5, 0.52]),
    roof: line([1.9, 0.97], [1.2, 1.06], [0.6, 1.15], [0.1, 1.19], [-0.25, 1.185], [-0.5, 1.14], [-1.5, 0.56]),
    lean: 0.26, tall: 0.44, edge: line([1.9, 0.03], [0.2, 0.09], [-1.5, 0.04]), crown: 0.045, step: 0.13, round: 4, marks: [-0.5, 0.34], warp: ends(0.68, [-0.2, -1.5, 0.3]),
  });
  c.skin(m, (zone, z) => (zone !== 'side' && z < 0.34 ? (z < -0.5 ? GLASS : BLACK) : PAINT), { caps: false, floor: false });
  lay(m, c.flank, [[-1.14, 0.2], [-0.5, 0.14], [0.28, 0.18]], [[-0.8, 1.0], [-0.3, 1.0], [0.34, 1.0]], GLASS, { rows: 3, fine: 5, lift: 0.006, sides: BOTH });
  lay(m, c.flank, run([0.4, 0.24], [0.98, 0.44]), run([0.44, 0.96], [0.98, 0.72]), GLASS, { rows: 2, fine: 4, lift: 0.007, sides: BOTH });
  for (const s of BOTH) trace(m, mirrored(c.top, s), [[-1.36, 0.985], [-0.5, 0.985], [0.32, 0.97]], 0.04, BLACK, { rise: 0.012, fine: 7 });
  trace(m, c.top, [[-1.4, 0], [-0.86, 0.03]], 0.018, BLACK, { lift: 0.014, fine: 5 });
  // The fin: from the roof all the way to the wing.
  plate(m, [[0.1, 1.17], [1.9, 0.94], [2.2, 0.94], [2.34, 1.3], [2.02, 1.31], [0.9, 1.25]], 0, 0.028, TRIM);
  // Slots in the engine lid each side of it.
  for (const s of BOTH) slats(m, 4, (_, t) => {
    const z = mix(0.72, 1.36, t);
    lay(m, c.top, run([z, s * 0.16], [z + 0.08, s * 0.8]), run([z + 0.07, s * 0.16], [z + 0.13, s * 0.8]), DARK, { rows: 1, fine: 4, lift: 0.007 });
  });
  door(m, b, 0.24, -0.74, 0.27, 0.7, 0);
  const nose = b.end(-1), tail = b.end(1);
  for (const s of BOTH) {
    const side = mirrored(b.side, s), wing = mirrored(b.top, s);
    // Flank: one deep opening behind the door, under a mint line that rises over it.
    const up = line([-0.36, 0.555], [0.16, 0.61], [0.6, 0.765], [0.96, 0.815]), low = line([0.16, 0.47], [0.5, 0.31], [0.96, 0.3]), zs = Array.from({ length: 10 }, (_, i) => mix(0.18, 0.96, i / 9));
    lay(m, side, zs.map((z): P2 => [z, low(z)]), zs.map((z): P2 => [z, up(z) - 0.03]), DARK, { rows: 5, lift: 0.007 });
    for (const f of [0.3, 0.52, 0.74]) trace(m, side, zs.slice(2).map((z): P2 => [z, mix(low(z), up(z) - 0.03, f)]), 0.018, CARBON, { rise: 0.02 });
    trace(m, side, Array.from({ length: 15 }, (_, i): P2 => { const z = mix(-0.36, 0.96, i / 14); return [z, up(z)]; }), 0.034, TRIM, { rise: 0.026 });
    block(m, s * 0.95, 0.105, -0.02, 0.13, 0.04, 2.02, TRIM, 0.012);
    // Lamps like brackets, front and back: across the edge, then along the wing.
    lay(m, wing, [[-2.3, 0.56], [-2.1, 0.62], [-1.8, 0.7]], [[-2.28, 0.97], [-2.08, 0.985], [-1.76, 0.985]], BLACK, { fine: 5, rows: 6, lift: 0.009 });
    trace(m, wing, [[-2.18, 0.63], [-2.21, 0.92], [-1.84, 0.945]], 0.042, LAMP, { rise: 0.024, fine: 6 });
    trace(m, wing, [[-2.09, 0.7], [-2.1, 0.835], [-1.9, 0.86]], 0.022, LAMP, { rise: 0.02, fine: 5 });
    for (let i = 0; i < 3; i++) lay(m, wing, run([-1.36 + i * 0.09, 0.72], [-1.36 + i * 0.09, 0.93]), run([-1.315 + i * 0.09, 0.72], [-1.315 + i * 0.09, 0.93]), DARK, { fine: 3, rows: 1, lift: 0.007 });
    lay(m, nose, [[s * 0.3, 0.21], [s * 0.66, 0.225]], [[s * 0.36, 0.33], [s * 0.65, 0.34]], DARK, { rows: 1, fine: 4, lift: 0.008 });
    trace(m, tail, [[s * 0.3, 0.865], [s * 0.82, 0.865], [s * 0.82, 0.6], [s * 0.62, 0.6]], 0.042, TAIL, { rise: 0.024, fine: 5 });
    // Wing plates, swept down into the hips.
    plate(m, [[1.62, 0.95], [1.92, 0.95], [2.18, 1.33], [2.0, 1.34]], s * 0.62, 0.03, BLACK);
    plate(m, [[1.88, 1.24], [2.38, 1.24], [2.46, 1.5], [1.98, 1.42]], s * 0.955, 0.024, BLACK, TRIM);
  }
  panel(m, nose, -0.2, 0.2, 0.225, 0.3, DARK, 0.008, 4, 1);
  trace(m, nose, [[-0.62, 0.357], [0.62, 0.357]], 0.05, TRIM, { rise: 0.01, fine: 10 }); // the side lines meet across the nose
  splitter(m, 0.96, 0.13, -2.58, 0.4, 0.55, TRIM);
  // Laid flat, so its colour shows from behind; a black blade works under it.
  foil(m, { half: 0.945, y: 1.42, z: 2.2, chord: 0.42, tilt: -0.01, thick: 0.09, sag: 0.04, steps: 4 }, TRIM);
  foil(m, { half: 0.945, y: 1.32, z: 2.02, chord: 0.2, tilt: 0.24, thick: 0.09, sag: 0.05, steps: 2 }, BLACK);
  // Tail: one great pipe in the middle of a dark panel.
  panel(m, tail, -0.86, 0.86, 0.555, 0.905, DARK, 0.005, 8, 3);
  slats(m, 5, (_, t) => { for (const s of BOTH) trace(m, tail, [[s * 0.24, mix(0.61, 0.81, t)], [s * 0.74, mix(0.61, 0.81, t)]], 0.012, CARBON, { rise: 0.012, fine: 4 }); });
  const pipe: V3 = [0, 0.75, 2.24], out: V3 = [0, 0, 1];
  spin(m, pipe, out, [[0.115, -0.16], [0.115, 0.06], [0.115, 0.06], [0.142, 0.06], [0.142, 0.06], [0.15, -0.14]], CHROME, 24);
  spin(m, pipe, out, [[0.146, 0.02], [0.174, 0.02], [0.174, 0.02], [0.18, -0.14]], TRIM, 24);
  spin(m, pipe, out, [[0.062, -0.09], [0.062, -0.01], [0.062, -0.01], [0.074, -0.01], [0.074, -0.01], [0.08, -0.09]], STEEL, 16);
  disc(m, [0, 0.75, 2.17], out, 0.116, SHADE, 20);
  badge(m, tail, 0.488);
  sheet(m, [[1.82, 0.15], [2.12, 0.27], [2.36, 0.425]].map(([z, y]) => [-0.84, 0.84].map((x): Spot => ({ p: [x, y, z], n: norm([0, 1, -0.5]) }))), CARBON);
  for (const x of [-0.84, -0.5, -0.17, 0.17, 0.5, 0.84]) plate(m, [[1.86, 0.12], [2.36, 0.15], [2.4, 0.44], [2.12, 0.3]], x, 0.026, CARBON, TRIM);
  mirrors(m, 0.88, 0.88, -0.86);
  return from(m, {
    livery: 5, kinds: wheels(['blade', { wide: 0.52 }], ['blade', { wide: 0.43 }]),
    wheels: [{ x: 0.83, z: 1.42, r: 0.385, kind: 0 }, { x: 0.83, z: -1.42, r: 0.355, steer: true, kind: 1 }],
    pipes: [[0, 0.75, 2.32]], tail: [[-0.78, 0.8, 2.26], [0.78, 0.8, 2.26]],
  });
}

const BUILDS: Record<CarDef['body'], () => Body> = { coupe, muscle, rally, wedge, hyper };
export const carBody = (kind: CarDef['body']) => BUILDS[kind]();
