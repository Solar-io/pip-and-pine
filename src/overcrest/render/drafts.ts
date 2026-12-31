// The first eight cars with shapes of their own. Each is sold in the garage (cars.ts) and built when wanted (models.ts).
import type { Body } from './bodies';
import { AMBER, BLACK, block, BOTH, cabin, CARBON, CHROME, DARK, disc, ends, foil, GLASS, Hull, LAMP, lay, line, matt, mirrored, PAINT, plate, RUBBER, SHADE, sheet, spin, STEEL, still, TAIL, trace, TRIM, tube, wheel, type Coat, type P2, type Spot } from './coach';
import { badge, door, exhaust, from, glaze, guard, mirrors, panel, round, run, SEAM, slats, wheels, type Draft } from './fittings';
import { mix, norm, type V3 } from './math';
import { Mesh } from './mesh';
import { faced, FORMULA_PAINT, racingArt, STOCK_PAINT, wrap } from './sponsors';

// ---- 1. Redtail: long bonnet, cabin pushed back, one sweep from roof to tail ----
function redtail(): Body {
  const m = new Mesh();
  const b = new Hull({
    tail: 2.38, nose: -2.5,
    w: line([2.38, 0.9], [2, 0.945], [1.35, 0.965], [0.4, 0.925], [-0.5, 0.92], [-1.55, 0.95], [-2.15, 0.925], [-2.5, 0.87]),
    sill: line([2.38, 0.42], [2, 0.3], [1, 0.22], [-1, 0.2], [-2.1, 0.22], [-2.5, 0.3]), waist: still(0.6),
    hip: line([2.38, 0.98], [1.9, 1.0], [1.35, 1.01], [0.7, 0.935], [0, 0.9], [-1, 0.895], [-1.6, 0.9], [-2.2, 0.86], [-2.5, 0.8]),
    deck: line([2.38, 1.05], [2.1, 1.045], [1.8, 1.02], [0, 0.97], [-0.8, 0.965], [-1.7, 0.94], [-2.3, 0.885], [-2.5, 0.84]),
    tuck: still(0.09), lean: line([2.4, 0.08], [1.35, 0.12], [0, 0.07], [-2.5, 0.07]), edge: line([2.4, 0.05], [1.35, 0.1], [0, 0.06], [-2.5, 0.06]),
    arches: [{ z: 1.38, y: 0.365, r: 0.435, flare: 0.05 }, { z: -1.6, y: 0.355, r: 0.425, flare: 0.035 }],
    soft: [0.03, 0.04], warp: ends(0.95, [-1.9, -2.5, 0.13, line([0.25, 0.17], [0.5, 0.08], [0.72, 0.03], [0.85, 0])], [1.9, 2.38, 0.07, line([0.35, -0.12], [0.7, -0.04], [1.0, 0.05])]),
  });
  b.skin(m);
  b.lips(m, PAINT, 0.04, 0.012);
  const c = cabin({
    tail: 2.02, nose: -0.36, sill: line([2.02, 0.98], [1.35, 0.95], [0.5, 0.88], [-0.4, 0.86]),
    w: line([2.02, 0.6], [1.4, 0.72], [0.8, 0.8], [0.2, 0.82], [-0.36, 0.8]),
    roof: line([2.02, 1.03], [1.6, 1.17], [1.1, 1.31], [0.65, 1.385], [0.35, 1.385], [0.16, 1.35], [-0.36, 0.95]),
    lean: 0.25, tall: 0.46, edge: line([2, 0.04], [0.6, 0.07], [-0.3, 0.035]), step: 0.12, marks: [0.16, 0.06],
    warp: ends(0.8, [0.5, -0.36, 0.16]),
  });
  c.skin(m, undefined, { caps: false, floor: false });
  glaze(m, c, { front: [0.13, -0.3], rear: [1.02, 1.72], u: 0.86, sides: [{ low: [[-0.2, 0.16], [0.3, 0.14], [0.86, 0.16]], high: [[0.1, 0.92], [0.4, 0.97], [0.86, 0.97]] }, { low: [[0.94, 0.17], [1.36, 0.34]], high: [[0.94, 0.96], [1.2, 0.9]] }] });
  // Slats over the back window.
  slats(m, 6, (_, t) => {
    const z = mix(1.06, 1.66, t), s = c.top(z, 0), w = c.top(z, 0.8).p[0];
    m.at(0, s.p[1] + 0.02, s.p[2], () => block(m, 0, 0, 0, w * 2, 0.014, 0.12, BLACK, 0.004), 0, 1, 0.12);
  });
  door(m, b, 0.94, -0.28, 0.32, 0.84);
  trace(m, b.top, [[-0.44, -0.94], [-2.3, -0.92]], 0.01, SEAM, { fine: 10 });
  trace(m, b.top, [[-0.44, 0.94], [-2.3, 0.92]], 0.01, SEAM, { fine: 10 });
  trace(m, b.side, [[0.95, 0.27], [-1.1, 0.25]], 0.05, CHROME, { rise: 0.012, sides: BOTH, fine: 6 });
  // Gills behind the front wheel.
  for (const z of [-0.74, -0.83, -0.92]) lay(m, b.side, run([z, 0.62], [z - 0.045, 0.62]), run([z + 0.05, 0.8], [z + 0.005, 0.8]), DARK, { sides: BOTH, lift: 0.006 });
  // Nose: one dark mouth, lamps set at its ends.
  const nose = b.end(-1), tail = b.end(1);
  panel(m, nose, -0.76, 0.76, 0.47, 0.73, DARK, 0.005, 10);
  slats(m, 3, (_, t) => trace(m, nose, [[-0.44, mix(0.53, 0.67, t)], [0.44, mix(0.53, 0.67, t)]], 0.014, STEEL, { rise: 0.014, fine: 6 }));
  trace(m, nose, [[-0.78, 0.46], [0.78, 0.46], [0.8, 0.6], [0.76, 0.745], [-0.76, 0.745], [-0.8, 0.6]], 0.022, CHROME, { rise: 0.016, closed: true, fine: 5 });
  round(m, nose, 0.6, 0.6, 0.095, LAMP);
  panel(m, nose, -0.6, 0.6, 0.34, 0.41, DARK, 0.005, 6, 1);
  for (const s of BOTH) panel(m, nose, s * 0.72 - 0.08, s * 0.72 + 0.08, 0.35, 0.41, AMBER, 0.01, 2, 1);
  // Tail: a lip, a dark panel and two deep bars each side.
  b.warpLip(m, 2.36, 1.03, 0.8);
  panel(m, tail, -0.8, 0.8, 0.66, 0.9, DARK, 0.005, 10);
  for (const s of BOTH) for (const y of [0.7, 0.8]) panel(m, tail, s * 0.5 - 0.25, s * 0.5 + 0.25, y, y + 0.068, TAIL, 0.018, 5, 1);
  trace(m, tail, [[-0.82, 0.645], [0.82, 0.645], [0.82, 0.915], [-0.82, 0.915]], 0.016, CHROME, { rise: 0.014, closed: true, fine: 6 });
  badge(m, tail, 0.55);
  panel(m, tail, -0.52, 0.52, 0.46, 0.475, DARK, 0.006, 4, 1);
  for (const s of BOTH) for (const x of [0.5, 0.64]) exhaust(m, s * x, 0.375, 2.32, 0.05);
  mirrors(m, 0.86, 0.97, -0.06);
  return from(m, {
    livery: 1, kinds: wheels(['five', { wide: 0.42 }], ['five', { wide: 0.34 }]),
    wheels: [{ x: 0.8, z: 1.38, r: 0.365, kind: 0 }, { x: 0.815, z: -1.6, r: 0.355, steer: true, kind: 1 }],
    pipes: [[-0.57, 0.36, 2.46], [0.57, 0.36, 2.46]], tail: [[-0.5, 0.78, 2.42], [0.5, 0.78, 2.42]],
  });
}

// ---- 2. Mastiff: a brick with a scoop on it ----
function mastiff(): Body {
  const m = new Mesh();
  const b = new Hull({
    tail: 2.32, nose: -2.5,
    w: line([2.32, 0.93], [1.5, 0.95], [0.4, 0.94], [-1.6, 0.945], [-2.5, 0.91]),
    sill: line([2.32, 0.4], [1.9, 0.3], [1, 0.22], [-1.1, 0.22], [-2.1, 0.24], [-2.5, 0.3]), waist: still(0.7),
    hip: line([2.32, 0.96], [1.5, 0.98], [0.9, 0.955], [0, 0.93], [-1.6, 0.93], [-2.5, 0.9]),
    deck: line([2.32, 1.0], [1.4, 1.02], [0, 0.985], [-1.6, 0.975], [-2.5, 0.935]),
    tuck: still(0.06), lean: still(0.045), edge: still(0.03), round: 2,
    arches: [{ z: 1.52, y: 0.4, r: 0.47, flare: 0.045 }, { z: -1.66, y: 0.345, r: 0.415, flare: 0.02 }],
    soft: [0.02, 0.025], warp: ends(0.95, [-2.2, -2.5, 0.05, line([0.3, 0.13], [0.5, 0.05], [0.9, 0])], [2.0, 2.32, 0.03, line([0.4, -0.08], [0.95, 0.02])]),
  });
  b.skin(m);
  b.lips(m, BLACK, 0.035, 0.014);
  const c = cabin({
    tail: 1.5, nose: -0.56, sill: line([1.5, 0.96], [0.6, 0.92], [-0.56, 0.9]), w: line([1.5, 0.76], [0.6, 0.83], [-0.56, 0.83]),
    roof: line([1.5, 1.0], [1.42, 1.03], [1.0, 1.29], [0.9, 1.325], [0.4, 1.345], [0.05, 1.33], [-0.05, 1.29], [-0.5, 0.99], [-0.56, 0.97]),
    lean: 0.18, tall: 0.42, edge: still(0.035), crown: 0.025, step: 0.14, marks: [1.0, -0.05], warp: ends(0.83, [0.2, -0.56, 0.09]),
  });
  c.skin(m, (zone, z) => (zone !== 'side' && z > -0.02 && z < 1.0 ? BLACK : PAINT), { caps: false, floor: false });
  glaze(m, c, { front: [-0.07, -0.44], rear: [1.04, 1.38], u: 0.88, sides: [{ low: [[-0.4, 0.15], [0.62, 0.13]], high: [[-0.08, 0.93], [0.62, 0.96]] }, { low: [[0.655, 0.13], [0.9, 0.16]], high: [[0.655, 0.96], [0.76, 0.95]] }] });
  // Black bonnet with the scoop standing through it.
  lay(m, b.top, run([-0.62, -0.72], [-0.62, 0.72]), run([-2.42, -0.72], [-2.42, 0.72]), BLACK, { rows: 12, fine: 6, lift: 0.004 });
  const scoop = new Hull({
    tail: -0.72, nose: -1.78, w: line([-0.72, 0.3], [-1.78, 0.36]), sill: still(0.94), waist: still(0.98), hip: line([-0.72, 0.985], [-1.15, 1.08], [-1.78, 1.13]), deck: line([-0.72, 0.99], [-1.15, 1.1], [-1.78, 1.16]),
    tuck: still(-0.05), lean: still(0.03), edge: still(0.04), soft: [0.02, 0.02], side: 2, round: 2, across: 3, step: 0.2, warp: ends(0.33, [-1.6, -1.78, 0.03, line([0.95, 0.09], [1.2, 0])]),
  });
  scoop.skin(m, () => BLACK, { floor: false });
  const mouth = scoop.end(-1);
  panel(m, mouth, -0.31, 0.31, 0.99, 1.105, SHADE, 0.006, 2);
  for (const x of [-0.105, 0.105]) trace(m, mouth, [[x, 0.99], [x, 1.105]], 0.018, STEEL, { rise: 0.02 });
  trace(m, mouth, [[-0.33, 0.975], [0.33, 0.975], [0.33, 1.12], [-0.33, 1.12]], 0.022, STEEL, { rise: 0.014, closed: true });
  door(m, b, 0.72, -0.42, 0.3, 0.88);
  // A side stripe that breaks behind the door.
  lay(m, b.side, run([1.02, 0.79], [-1.2, 0.79]), run([1.0, 0.86], [-1.2, 0.86]), BLACK, { sides: BOTH, fine: 10, rows: 1, lift: 0.005 });
  lay(m, b.side, run([2.26, 0.89], [1.9, 0.89]), run([2.28, 0.93], [1.8, 0.93]), BLACK, { sides: BOTH, fine: 3, rows: 1, lift: 0.005 });
  for (const s of BOTH) block(m, s * 0.93, 0.2, -0.08, 0.05, 0.07, 1.9, BLACK, 0.02);
  const nose = b.end(-1), tail = b.end(1);
  // Full-width mouth, four square-set round lamps, a bar across the middle.
  panel(m, nose, -0.84, 0.84, 0.56, 0.84, DARK, 0.005, 8);
  slats(m, 11, (_, t) => trace(m, nose, [[mix(-0.4, 0.4, t), 0.58], [mix(-0.4, 0.4, t), 0.82]], 0.014, STEEL, { rise: 0.012 }));
  trace(m, nose, [[-0.86, 0.545], [0.86, 0.545], [0.86, 0.855], [-0.86, 0.855]], 0.024, CHROME, { rise: 0.018, closed: true, fine: 4 });
  round(m, nose, 0.7, 0.7, 0.088, LAMP);
  round(m, nose, 0.5, 0.7, 0.088, LAMP);
  trace(m, nose, [[-0.9, 0.475], [0.9, 0.475]], 0.09, CHROME, { rise: 0.05, fine: 8 });
  panel(m, nose, -0.7, 0.7, 0.33, 0.41, DARK, 0.006, 6, 1);
  block(m, 0, 0.25, -2.24, 1.64, 0.06, 0.26, BLACK, 0.015);
  // Tail: one lamp from side to side, cut into bars.
  panel(m, tail, -0.86, 0.86, 0.64, 0.86, DARK, 0.005, 8);
  for (const s of BOTH) for (let i = 0; i < 4; i++) panel(m, tail, s * (0.32 + i * 0.13) - 0.052, s * (0.32 + i * 0.13) + 0.052, 0.67, 0.83, TAIL, 0.018, 1, 1);
  trace(m, tail, [[-0.88, 0.625], [0.88, 0.625], [0.88, 0.875], [-0.88, 0.875]], 0.018, CHROME, { rise: 0.014, closed: true, fine: 5 });
  badge(m, tail, 0.75);
  trace(m, tail, [[-0.92, 0.525], [0.92, 0.525]], 0.09, CHROME, { rise: 0.05, fine: 8 });
  // Boot spoiler on two feet, and the braking parachute a strip car carries.
  for (const s of BOTH) block(m, s * 0.7, 0.98, 2.14, 0.07, 0.075, 0.2, BLACK, 0.015);
  foil(m, { half: 0.88, y: 1.07, z: 2.18, chord: 0.3, tilt: 0.2, thick: 0.1, sag: 0.02 }, BLACK);
  block(m, 0, 0.3, 2.33, 0.3, 0.17, 0.2, matt('#c8332b'), 0.05);
  trace(m, (x, y) => ({ p: [x, y, 2.433], n: [0, 0, 1] }), [[0, 0.32], [0, 0.45]], 0.04, matt('#fff3da'));
  for (const s of BOTH) exhaust(m, s * 0.6, 0.33, 2.3, 0.062, 0.24);
  mirrors(m, 0.88, 0.98, -0.3, BLACK);
  return from(m, {
    livery: 0, kinds: wheels(['dish', { wide: 0.58 }], ['dish', { wide: 0.36 }]), rim: '#c9cecd',
    wheels: [{ x: 0.755, z: 1.52, r: 0.4, kind: 0 }, { x: 0.82, z: -1.66, r: 0.345, steer: true, kind: 1 }],
    pipes: [[-0.6, 0.33, 2.34], [0.6, 0.33, 2.34]], tail: [[-0.52, 0.75, 2.36], [0.52, 0.75, 2.36]],
  });
}

// ---- 3. Peregrine: everything forward, engine behind the seats ----
function peregrine(): Body {
  const m = new Mesh();
  const b = new Hull({
    tail: 2.16, nose: -2.4,
    w: line([2.16, 0.96], [1.4, 1.0], [0.6, 0.975], [0, 0.94], [-0.7, 0.94], [-1.42, 0.975], [-2, 0.93], [-2.4, 0.8]),
    sill: line([2.16, 0.38], [1.7, 0.26], [0.9, 0.17], [-1.8, 0.16], [-2.4, 0.2]), waist: line([2.16, 0.62], [0, 0.5], [-1.4, 0.48], [-2.4, 0.3]),
    hip: line([2.16, 0.9], [1.4, 0.935], [0.85, 0.89], [0.2, 0.8], [-0.5, 0.755], [-1.05, 0.765], [-1.42, 0.775], [-1.85, 0.68], [-2.25, 0.49], [-2.4, 0.4]),
    deck: line([2.16, 0.9], [1.4, 0.93], [0.6, 0.9], [-1.2, 0.72], [-1.8, 0.58], [-2.4, 0.4]),
    tuck: line([2.2, 0.1], [0, 0.13], [-2.4, 0.06]), lean: line([2.16, 0.1], [1.4, 0.13], [0, 0.09], [-1.4, 0.13], [-2.4, 0.06]), edge: line([2.16, 0.03], [1.4, 0.06], [0, 0.03], [-2.4, 0.03]),
    arches: [{ z: 1.36, y: 0.365, r: 0.435, flare: 0.05 }, { z: -1.42, y: 0.335, r: 0.4, flare: 0.045 }],
    soft: [0.02, 0.02], warp: ends(0.95, [-1.6, -2.4, 0.3], [1.8, 2.16, 0.09, line([0.4, -0.1], [0.9, 0.04])]),
  });
  b.skin(m);
  b.lips(m, PAINT, 0.03, 0.01);
  const c = cabin({
    tail: 1.16, nose: -1.3, sill: line([1.16, 0.88], [0.5, 0.82], [-0.4, 0.73], [-1.3, 0.69]), w: line([1.16, 0.6], [0.4, 0.76], [-0.3, 0.8], [-1.3, 0.72]),
    roof: line([1.16, 0.96], [0.8, 1.03], [0.45, 1.095], [0.1, 1.12], [-0.1, 1.115], [-0.3, 1.08], [-1.3, 0.72]),
    lean: 0.28, tall: 0.36, edge: line([1.1, 0.03], [0, 0.05], [-1.3, 0.03]), step: 0.13, marks: [-0.3], warp: ends(0.75, [-0.1, -1.3, 0.3]),
  });
  c.skin(m, (zone, z) => (zone !== 'side' && z > -0.4 && z < 0.4 ? BLACK : PAINT), { caps: false, floor: false });
  glaze(m, c, { front: [-0.34, -1.22], u: 0.88, sides: [{ low: [[-0.98, 0.2], [-0.4, 0.14], [0.3, 0.16]], high: [[-0.4, 0.9], [-0.1, 0.95], [0.22, 0.94]] }] });
  // Louvres down the engine lid.
  lay(m, c.top, run([0.46, -0.78], [0.46, 0.78]), run([1.12, -0.66], [1.12, 0.66]), DARK, { rows: 5, fine: 5, lift: 0.004 });
  slats(m, 6, (_, t) => {
    const z = mix(0.52, 1.06, t), s = c.top(z, 0), w = mix(0.37, 0.3, t);
    m.at(0, s.p[1] + 0.012, s.p[2], () => block(m, 0, 0, 0, w * 2, 0.014, 0.095, PAINT, 0.004), 0, 1, -0.16);
  });
  door(m, b, 0.34, -0.66, 0.24, 0.72, 0.1);
  // Side intakes: a deep dark scoop with a blade standing off it.
  lay(m, b.side, [[0.88, 0.36], [0.62, 0.38], [0.42, 0.46]], [[0.88, 0.77], [0.62, 0.75], [0.42, 0.7]], DARK, { sides: BOTH, fine: 3, rows: 3, lift: 0.006 });
  trace(m, b.side, [[0.4, 0.44], [0.4, 0.72], [0.62, 0.775], [0.9, 0.79]], 0.035, PAINT, { rise: 0.022, sides: BOTH, fine: 4 });
  for (const y of [0.48, 0.58, 0.68]) trace(m, b.side, [[0.86, y], [0.52, y + 0.005]], 0.016, CARBON, { rise: 0.012, sides: BOTH, fine: 3 });
  // Dark lower body and a blade along the sill.
  for (const s of BOTH) block(m, s * 0.9, 0.125, -0.03, 0.14, 0.05, 1.92, BLACK, 0.015);
  trace(m, b.side, [[0.3, 0.3], [-0.95, 0.27]], 0.09, BLACK, { sides: BOTH, fine: 6 });
  // Nose: a low splitter, slit lamps drawn back over the wings.
  const nose = b.end(-1), tail = b.end(1);
  lay(m, b.top, [[-2.2, 0.52], [-2.0, 0.6], [-1.78, 0.74]], [[-2.17, 0.92], [-1.98, 0.93], [-1.74, 0.94]], BLACK, { fine: 5, rows: 6, lift: 0.009, sides: BOTH });
  lay(m, b.top, [[-2.15, 0.6], [-2.0, 0.66], [-1.82, 0.78]], [[-2.12, 0.88], [-1.98, 0.89], [-1.8, 0.91]], LAMP, { fine: 5, rows: 5, lift: 0.015, sides: BOTH });
  lay(m, b.top, run([-1.92, -0.36], [-1.92, 0.36]), run([-1.72, -0.42], [-1.72, 0.42]), DARK, { fine: 4, rows: 2, lift: 0.005 });
  for (const s of BOTH) lay(m, nose, run([s * 0.2, 0.235], [s * 0.72, 0.235]), run([s * 0.28, 0.335], [s * 0.68, 0.335]), DARK, { rows: 1, fine: 4, lift: 0.006 });
  panel(m, nose, -0.17, 0.17, 0.235, 0.27, DARK, 0.006, 3, 1);
  sheet(m, Array.from({ length: 13 }, (_, i) => {
    const x = mix(-0.92, 0.92, i / 12), z = -2.5 + 0.3 * (x / 0.95) ** 2;
    return [0, 1].map((k): Spot => ({ p: [x, 0.155, z + k * 0.34], n: [0, 1, 0] }));
  }), CARBON);
  // Tail: dark mesh, one thin lamp right across, pipes high in the middle.
  panel(m, tail, -0.88, 0.88, 0.5, 0.86, DARK, 0.005, 8, 3);
  slats(m, 4, (_, t) => trace(m, tail, [[-0.86, mix(0.54, 0.7, t)], [0.86, mix(0.54, 0.7, t)]], 0.012, CARBON, { rise: 0.01, fine: 4 }));
  panel(m, tail, -0.87, 0.87, 0.785, 0.83, TAIL, 0.02, 8, 1);
  for (const s of BOTH) panel(m, tail, s * 0.72 - 0.13, s * 0.72 + 0.13, 0.72, 0.75, AMBER, 0.02, 2, 1);
  for (const s of BOTH) exhaust(m, s * 0.1, 0.64, 2.24, 0.066, 0.16);
  badge(m, tail, 0.49);
  for (const x of [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6]) plate(m, [[1.8, 0.16], [2.2, 0.2], [2.2, 0.36], [1.9, 0.34]], x, 0.018, CARBON);
  m.at(0, 0.24, 2.0, () => block(m, 0, 0, 0, 1.7, 0.03, 0.42, BLACK, 0.01), 0, 1, -0.25);
  // The wing.
  for (const s of BOTH) {
    plate(m, [[1.72, 0.9], [1.98, 0.9], [2.16, 1.105], [1.97, 1.11]], s * 0.62, 0.03, BLACK);
    plate(m, [[1.86, 1.06], [2.3, 1.1], [2.3, 1.22], [1.88, 1.17]], s * 0.955, 0.022, PAINT);
  }
  foil(m, { half: 0.945, y: 1.14, z: 2.08, chord: 0.34, tilt: 0.14, thick: 0.1, sag: 0.05 }, PAINT);
  mirrors(m, 0.86, 0.85, -0.76);
  return from(m, {
    livery: 0, kinds: wheels(['blade', { wide: 0.56 }], ['blade', { wide: 0.44 }]), rim: '#d8dcda',
    wheels: [{ x: 0.79, z: 1.36, r: 0.365, kind: 0 }, { x: 0.82, z: -1.42, r: 0.335, steer: true, kind: 1 }],
    pipes: [[-0.1, 0.64, 2.28], [0.1, 0.64, 2.28]], tail: [[-0.7, 0.8, 2.2], [0.7, 0.8, 2.2]],
  });
}

// ---- 4. Heron: all curves, engine in front, a long way to look ----
function heron(): Body {
  const m = new Mesh();
  const b = new Hull({
    tail: 2.34, nose: -2.46,
    w: line([2.34, 0.56], [2.15, 0.7], [1.8, 0.84], [1.32, 0.925], [0.75, 0.885], [0.1, 0.85], [-0.6, 0.86], [-1.38, 0.91], [-1.9, 0.84], [-2.25, 0.68], [-2.46, 0.46]),
    sill: line([2.34, 0.5], [2, 0.36], [1.2, 0.22], [-1.2, 0.2], [-2.1, 0.26], [-2.46, 0.34]), waist: line([2.34, 0.64], [1.3, 0.58], [-1.4, 0.56], [-2.46, 0.52]),
    hip: line([2.34, 0.78], [2.0, 0.89], [1.36, 0.99], [0.8, 0.91], [0.1, 0.84], [-0.7, 0.85], [-1.38, 0.885], [-1.95, 0.81], [-2.46, 0.62]),
    deck: line([2.34, 0.82], [1.9, 0.95], [1.3, 0.97], [-0.2, 0.93], [-1.2, 0.9], [-1.9, 0.8], [-2.46, 0.63]),
    tuck: line([2.34, 0.06], [0, 0.12], [-2.46, 0.08]), lean: line([2.34, 0.08], [1.32, 0.2], [0, 0.1], [-1.4, 0.17], [-2.46, 0.08]), edge: line([2.34, 0.12], [1.32, 0.2], [0, 0.12], [-1.4, 0.13], [-2.46, 0.1]),
    brow: line([2.3, 0], [1.4, 0.01], [0.6, 0], [-0.5, 0.0], [-1.4, 0.035], [-2.46, 0.0]), round: 5,
    arches: [{ z: 1.32, y: 0.35, r: 0.415, flare: 0.045 }, { z: -1.38, y: 0.35, r: 0.388, flare: 0.045 }],
    soft: [0.12, 0.115], warp: ends(0.9, [-1.7, -2.46, 0.24, line([0.3, 0.1], [0.55, 0], [0.7, 0.03])], [1.8, 2.34, 0.16, line([0.45, -0.1], [0.8, 0.03])]),
  });
  b.skin(m);
  b.lips(m, PAINT, 0.035, 0.008);
  const c = cabin({
    tail: 1.86, nose: -0.22, sill: line([1.86, 0.9], [1.32, 0.9], [0.6, 0.83], [-0.22, 0.81]), w: line([1.86, 0.42], [1.4, 0.58], [0.9, 0.7], [0.3, 0.745], [-0.22, 0.72]),
    roof: line([1.86, 0.955], [1.5, 1.05], [1.1, 1.165], [0.72, 1.245], [0.46, 1.258], [0.28, 1.235], [0.16, 1.195], [-0.22, 0.915]),
    lean: 0.27, tall: 0.42, edge: line([1.8, 0.06], [0.6, 0.12], [-0.2, 0.05]), crown: 0.05, round: 4, step: 0.11, marks: [0.22], warp: ends(0.72, [0.4, -0.22, 0.17]),
  });
  c.skin(m, undefined, { caps: false, floor: false });
  glaze(m, c, { front: [0.19, -0.16], rear: [0.98, 1.56], u: 0.84, trim: CHROME, sides: [{ low: [[-0.06, 0.18], [0.4, 0.15], [0.82, 0.17]], high: [[0.17, 0.88], [0.45, 0.94], [0.82, 0.95]] }, { low: [[0.88, 0.17], [1.1, 0.24], [1.34, 0.46]], high: [[0.88, 0.95], [1.04, 0.94], [1.3, 0.72]] }] });
  door(m, b, 0.8, -0.24, 0.3, 0.77);
  // Bright line under the doors, and a vent behind the front wheel.
  trace(m, b.side, [[0.86, 0.26], [-0.94, 0.24]], 0.035, CHROME, { rise: 0.012, sides: BOTH, fine: 7 });
  lay(m, b.side, run([-0.5, 0.5], [-0.8, 0.5]), run([-0.56, 0.68], [-0.8, 0.7]), DARK, { sides: BOTH, fine: 2, lift: 0.005 });
  for (const y of [0.545, 0.6, 0.655]) trace(m, b.side, [[-0.53, y], [-0.8, y]], 0.014, CHROME, { rise: 0.012, sides: BOTH, fine: 2 });
  // Bonnet blister and shut lines.
  const hump = new Hull({ tail: -0.34, nose: -2.0, w: line([-0.34, 0.2], [-1.2, 0.24], [-2.0, 0.14]), sill: (z) => b.height(z) - 0.03, waist: (z) => b.height(z) - 0.03, hip: (z) => b.height(z) - 0.015 + line([-0.34, 0], [-0.9, 0.022], [-1.4, 0.02], [-2.0, -0.012])(z), deck: (z) => b.height(z) + line([-0.34, 0], [-0.9, 0.05], [-1.4, 0.045], [-2.0, -0.01])(z), edge: still(0.02), lean: still(0.05), side: 1, round: 2, across: 5, step: 0.14, warp: (x, y, z) => b.l.warp!(x, y, z) });
  hump.skin(m, undefined, { caps: false, floor: false });
  for (const s of BOTH) trace(m, b.top, [[-0.34, s * 0.72], [-1.2, s * 0.66], [-1.95, s * 0.56]], 0.009, SEAM, { fine: 6 });
  const nose = b.end(-1), tail = b.end(1);
  // An oval mouth with fine bars, faired lamps, bumper blades at the corners.
  const oval = (x0: number, h: number, y: number, k = 13): [P2[], P2[]] => {
    const xs = Array.from({ length: k }, (_, i) => -Math.cos((i / (k - 1)) * Math.PI));
    return [xs.map((t): P2 => [t * x0, y - h * Math.sqrt(1 - Math.abs(t) ** 2.6)]), xs.map((t): P2 => [t * x0, y + h * Math.sqrt(1 - Math.abs(t) ** 2.6)])];
  };
  lay(m, nose, ...oval(0.34, 0.08, 0.5), DARK, { rows: 2, lift: 0.006 });
  trace(m, nose, [...oval(0.35, 0.085, 0.5)[0], ...oval(0.35, 0.085, 0.5)[1].reverse().slice(1, -1)], 0.024, CHROME, { rise: 0.02, closed: true });
  slats(m, 2, (_, t) => trace(m, nose, [[-0.31, mix(0.475, 0.525, t)], [0.31, mix(0.475, 0.525, t)]], 0.01, STEEL, { rise: 0.012, fine: 4 }));
  for (const s of BOTH) {
    // Lamps faired in under long drops of glass.
    const drop = (k: number, slip = 0) => Array.from({ length: 18 }, (_, i): P2 => {
      const t = (i / 18) * Math.PI * 2, long = Math.cos(t);
      return [-2.0 - slip - long * 0.21 * k, 0.72 + Math.sin(t) * 0.155 * k * (1 + long * 0.28)];
    });
    const halves = (k: number, slip: number): [P2[], P2[]] => {
      const d = drop(k, slip);
      return [d.slice(0, 10), [d[0], ...d.slice(9).reverse().slice(0, 9)]];
    };
    const wing = mirrored(b.top, s);
    lay(m, wing, ...halves(1, 0), STEEL, { rows: 2, lift: 0.006 });
    lay(m, wing, ...halves(0.72, 0.035), LAMP, { rows: 2, lift: 0.012 });
    trace(m, wing, drop(1.05), 0.022, CHROME, { rise: 0.02, closed: true });
    tube(m, [[s * 0.4, 0.4, -2.44], [s * 0.6, 0.41, -2.34], [s * 0.76, 0.42, -2.12], [s * 0.82, 0.43, -1.95]], 0.024, CHROME, 8);
    tube(m, [[s * 0.3, 0.55, 2.35], [s * 0.52, 0.55, 2.28], [s * 0.7, 0.55, 2.1], [s * 0.8, 0.55, 1.92]], 0.024, CHROME, 8);
    round(m, tail, s * 0.42, 0.68, 0.058, TAIL, { sides: [1] });
    round(m, tail, s * 0.27, 0.68, 0.045, AMBER, { sides: [1] });
    exhaust(m, s * 0.09, 0.42, 2.27, 0.042, 0.2);
  }
  badge(m, tail, 0.67);
  spin(m, b.top(1.98, 0.62).p, b.top(1.98, 0.62).n, [[0, 0.012], [0.05, 0.01], [0.06, 0]], CHROME, 12);
  for (const s of BOTH) {
    tube(m, [[s * 0.74, 0.86, 0], [s * 0.85, 0.93, -0.02]], 0.012, CHROME, 5, false);
    spin(m, [s * 0.88, 0.95, 0.02], [0, 0, -1], [[0, 0], [0.066, 0], [0.066, 0], [0.056, 0.05], [0.03, 0.085], [0, 0.095]], CHROME, 12);
  }
  return from(m, {
    livery: 0, kinds: wheels(['wire', { wide: 0.36 }]), rim: '#dfe3e2',
    wheels: [{ x: 0.8, z: 1.32, r: 0.35, kind: 0 }, { x: 0.8, z: -1.38, r: 0.35, steer: true, kind: 0 }],
    pipes: [[-0.09, 0.45, 2.3], [0.09, 0.45, 2.3]], tail: [[-0.42, 0.7, 2.36], [0.42, 0.7, 2.36]],
  });
}

// ---- 5. Rooster: chopped, fenders loose, engine out in the air ----
function rooster(): Body {
  const m = new Mesh();
  const b = new Hull({
    tail: 1.98, nose: -0.86,
    w: line([1.98, 0.3], [1.7, 0.42], [1.2, 0.5], [0.6, 0.57], [0, 0.57], [-0.5, 0.52], [-0.86, 0.45]),
    sill: line([1.98, 0.36], [1.5, 0.31], [0.6, 0.27], [-0.86, 0.28]), waist: still(0.52),
    hip: line([1.98, 0.6], [1.7, 0.76], [1.3, 0.86], [0.8, 0.88], [0, 0.87], [-0.86, 0.84]), deck: line([1.98, 0.62], [1.7, 0.8], [1.3, 0.92], [0.8, 0.93], [0, 0.93], [-0.86, 0.91]),
    tuck: still(0.05), lean: still(0.05), edge: line([1.98, 0.08], [0.6, 0.08], [-0.86, 0.07]), round: 4, across: 6, soft: [0.06, 0.02], warp: ends(0.5, undefined, [1.5, 1.98, 0.1, line([0.4, -0.12], [0.6, 0])]),
  });
  b.skin(m);
  const c = cabin({
    tail: 1.36, nose: -0.4, sill: still(0.85), w: line([1.36, 0.36], [1.0, 0.45], [0.4, 0.515], [-0.4, 0.5]),
    roof: line([1.36, 0.93], [1.1, 1.05], [0.8, 1.135], [0.3, 1.17], [-0.1, 1.165], [-0.24, 1.14], [-0.4, 0.93]),
    lean: 0.085, tall: 0.3, edge: still(0.06), crown: 0.035, round: 4, step: 0.12, marks: [-0.24, -0.32], warp: ends(0.5, [0, -0.4, 0.04]),
  });
  c.skin(m, undefined, { caps: false, floor: false });
  glaze(m, c, { front: [-0.27, -0.375], rear: [0.98, 1.14], u: 0.8, sides: [{ low: [[-0.16, 0.26], [0.36, 0.26]], high: [[-0.12, 0.86], [0.36, 0.86]] }, { low: [[0.46, 0.26], [0.74, 0.3]], high: [[0.46, 0.86], [0.68, 0.84]] }], trim: CHROME });
  door(m, b, 0.42, -0.3, 0.34, 0.84, 0.12);
  // Flames from the firewall back.
  for (const [y, tip, wave, fat] of [[0.76, 0.62, 0.03, 0.05], [0.66, 0.95, -0.03, 0.055], [0.55, 0.7, 0.03, 0.05], [0.45, 0.36, -0.02, 0.045]]) {
    const zs = Array.from({ length: 9 }, (_, i) => mix(-0.84, tip, i / 8)), mid = (t: number) => y + Math.sin(t * 5.4) * wave, k = (t: number) => fat * (t < 0.35 ? 1.12 - t * 0.6 : 0.91 * (1 - (t - 0.35) / 0.65) ** 0.8) + 0.001;
    lay(m, b.side, zs.map((z, i): P2 => [z, mid(i / 8) - k(i / 8)]), zs.map((z, i): P2 => [z, mid(i / 8) + k(i / 8)]), TRIM, { sides: BOTH, rows: 1, lift: 0.005 });
  }
  // Frame, front axle, radiator shell.
  for (const s of BOTH) {
    tube(m, [[s * 0.33, 0.32, -0.7], [s * 0.3, 0.32, -1.6], [s * 0.27, 0.36, -2.1]], 0.045, BLACK, 6);
    tube(m, [[s * 0.38, 0.3, -0.9], [s * 0.56, 0.3, -1.86]], 0.018, CHROME, 6);
    tube(m, [[s * 0.3, 0.4, -1.95], [s * 0.4, 0.62, -1.98]], 0.018, CHROME, 6);
    spin(m, [s * 0.41, 0.68, -1.98], [0, 0.03, -1], [[0, -0.15], [0.05, -0.13], [0.085, -0.06], [0.1, 0.02], [0.1, 0.02], [0.088, 0.03]], CHROME, 20);
    spin(m, [s * 0.41, 0.68, -1.98], [0, 0.03, -1], [[0, 0.045], [0.05, 0.038], [0.09, 0.02]], LAMP, 20);
  }
  tube(m, [[-0.66, 0.34, -1.88], [-0.4, 0.29, -1.9], [0, 0.26, -1.91], [0.4, 0.29, -1.9], [0.66, 0.34, -1.88]], 0.03, CHROME, 7);
  const shell = new Hull({ tail: -1.96, nose: -2.12, w: line([-1.96, 0.25], [-2.12, 0.26]), sill: still(0.3), waist: still(0.62), hip: still(0.79), deck: still(0.9), tuck: still(0.05), lean: still(0.02), edge: still(0.15), brow: still(0.01), round: 5, side: 3, across: 4, soft: [0.03, 0.035], step: 0.08, warp: ends(0.26, [-1.96, -2.12, 0.03]) });
  shell.skin(m);
  const grille = shell.end(-1), top = (x: number) => 0.83 - 0.2 * (Math.abs(x) / 0.2) ** 3.2 * 0.6, foot = (x: number) => 0.36 + 0.02 * (Math.abs(x) / 0.2) ** 2, xs = Array.from({ length: 11 }, (_, i) => mix(-0.185, 0.185, i / 10));
  lay(m, grille, xs.map((x): P2 => [x, foot(x)]), xs.map((x): P2 => [x, top(x)]), DARK, { rows: 2, lift: 0.005 });
  xs.forEach((x) => trace(m, grille, [[x, foot(x)], [x, top(x)]], 0.012, CHROME, { rise: 0.014 }));
  trace(m, grille, [...xs.map((x): P2 => [x * 1.07, foot(x) - 0.01]), ...[...xs].reverse().map((x): P2 => [x * 1.07, top(x) + 0.012])], 0.026, CHROME, { rise: 0.02, closed: true });
  // The engine: block, heads, covers, pipes and eight trumpets.
  block(m, 0, 0.32, -1.36, 0.3, 0.3, 0.86, matt('#a33b2c'), 0.03);
  block(m, 0, 0.6, -1.36, 0.24, 0.1, 0.74, STEEL, 0.02);
  spin(m, [0, 0.46, -1.8], [0, 0, -1], [[0, 0.05], [0.09, 0.05], [0.09, 0.05], [0.09, 0]], CHROME, 14);
  spin(m, [0, 0.68, -1.8], [0, 0, -1], [[0, 0.05], [0.05, 0.05], [0.05, 0.05], [0.05, 0]], CHROME, 12);
  spin(m, [0, 0.68, -0.96], [0, 1, 0], [[0.06, 0], [0.06, 0.12], [0.045, 0.15], [0, 0.155]], matt('#c8332b'), 10);
  for (const s of BOTH) {
    m.at(s * 0.215, 0.53, -1.36, () => {
      block(m, 0, 0, 0, 0.17, 0.12, 0.78, STEEL, 0.02);
      block(m, 0, 0.12, 0, 0.145, 0.07, 0.76, CHROME, 0.03);
      for (let i = 0; i < 5; i++) block(m, 0, 0.185, -0.28 + i * 0.14, 0.11, 0.012, 0.03, BLACK, 0.004);
    }, 0, 1, 0, -s * 0.72);
    for (let i = 0; i < 4; i++) {
      const z = -1.67 + i * 0.2;
      spin(m, [s * 0.075, 0.68, z], [s * 0.13, 1, 0], [[0.036, 0], [0.034, 0.2], [0.04, 0.27], [0.056, 0.31], [0.056, 0.31], [0.046, 0.3], [0.03, 0.2]], CHROME, 10);
      tube(m, [[s * 0.28, 0.54, z], [s * 0.38, 0.53, z + 0.02], [s * 0.45, 0.45, z + 0.08], [s * 0.49, 0.36, z + 0.2], [s * 0.51, 0.31, z + 0.36]], 0.03, CHROME, 7, false);
    }
    tube(m, [[s * 0.52, 0.29, -1.4], [s * 0.6, 0.25, -0.8], [s * 0.64, 0.22, -0.3], [s * 0.64, 0.22, 0.62]], 0.052, CHROME, 9);
    exhaust(m, s * 0.64, 0.22, 0.64, 0.052, 0.05);
    // Tail lamp on a stalk, rear bumper irons.
    tube(m, [[s * 0.38, 0.5, 1.84], [s * 0.5, 0.56, 1.98]], 0.016, CHROME, 5);
    spin(m, [s * 0.52, 0.57, 1.98], [0, 0, 1], [[0, -0.09], [0.05, -0.05], [0.062, 0.01], [0.062, 0.01], [0.054, 0.02]], CHROME, 12);
    spin(m, [s * 0.52, 0.57, 1.98], [0, 0, 1], [[0, 0.035], [0.03, 0.03], [0.055, 0.012]], TAIL, 12);
  }
  // Guards: big at the back, slim over the front wheels.
  guard(m, 1.18, 0.42, (k) => 0.47 + 0.02 * k, 0.55, 0.93, 0.18, Math.PI + 0.05, PAINT, 0.07);
  guard(m, -1.88, 0.34, () => 0.385, 0.66, 0.89, 0.62, Math.PI - 0.1, PAINT, 0.03);
  tube(m, [[-0.5, 0.42, 2.06], [0, 0.41, 2.12], [0.5, 0.42, 2.06]], 0.028, CHROME, 7);
  badge(m, (x, y) => ({ p: [x, y, 2.1], n: [0, 0, 1] }), 0.5);
  return from(m, {
    livery: 0, kinds: wheels(['dish', { wide: 0.42 }], ['skinny', { wide: 0.25 }]), rim: '#d4d8d6',
    wheels: [{ x: 0.74, z: 1.18, r: 0.42, kind: 0 }, { x: 0.775, z: -1.88, r: 0.34, steer: true, kind: 1 }],
    pipes: [[-0.64, 0.22, 0.7], [0.64, 0.22, 0.7]], tail: [[-0.52, 0.57, 2.04], [0.52, 0.57, 2.04]],
  });
}

// ---- 6. Armadillo: six wheels and nowhere it will not go ----
function armadillo(): Body {
  const m = new Mesh(), R = 0.48;
  const lines = { sill: still(0.66), waist: still(0.95), tuck: still(0.03), lean: still(0.035), edge: still(0.045), round: 2 };
  const b = new Hull({
    ...lines, tail: 0.86, nose: -2.62, w: line([0.86, 0.9], [-1.5, 0.9], [-2.62, 0.86]), hip: line([0.86, 1.3], [-0.8, 1.29], [-1.8, 1.25], [-2.62, 1.18]), deck: line([0.86, 1.33], [-0.9, 1.35], [-1.8, 1.31], [-2.62, 1.22]),
    arches: [{ z: -1.78, y: 0.5, r: 0.58, flare: 0.02 }], soft: [0, 0.05], warp: ends(0.9, [-2.2, -2.62, 0.09, line([0.7, 0.05], [1.2, 0])]),
  });
  b.skin(m);
  const c = cabin({
    tail: 0.84, nose: -0.98, sill: still(1.27), w: line([0.84, 0.86], [-0.98, 0.84]), roof: line([0.84, 1.98], [0.8, 2.03], [0.4, 2.07], [-0.3, 2.06], [-0.46, 2.02], [-0.98, 1.36]),
    lean: 0.15, tall: 0.76, edge: still(0.07), step: 0.16, marks: [-0.46], warp: ends(0.84, [-0.2, -0.98, 0.07]),
  });
  c.skin(m, undefined, { floor: false });
  glaze(m, c, { front: [-0.48, -0.92], u: 0.9, sides: [{ low: [[-0.78, 0.1], [-0.1, 0.08]], high: [[-0.42, 0.88], [-0.1, 0.9]] }, { low: [[-0.02, 0.08], [0.62, 0.08]], high: [[-0.02, 0.9], [0.62, 0.9]] }] });
  const back = c.end(1);
  panel(m, back, -0.56, 0.56, 1.5, 1.86, GLASS, 0.008, 4);
  door(m, b, -0.06, -0.86, 0.72, 1.24);
  door(m, b, 0.72, -0.02, 0.72, 1.24);
  // The bed: walls round an open floor, over two axles.
  const bed = new Hull({ ...lines, tail: 2.82, nose: 0.92, w: still(0.92), hip: still(1.32), deck: still(1.32), lean: still(0.02), arches: [{ z: 1.16 + 0.02, y: 0.5, r: 0.56 }, { z: 2.24, y: 0.5, r: 0.56 }].map((a) => ({ ...a, z: a.z + 0.06 })), soft: [0.03, 0.02], step: 0.2 });
  bed.skin(m, (zone) => (zone === 'top' ? null : PAINT));
  block(m, 0, 0.68, 0.89, 1.66, 0.58, 0.08, BLACK, 0.01); // between cab and bed
  const inside = 0.8, z0 = 0.99, z1 = 2.75, wall = (p: V3[], n: V3) => sheet(m, [[{ p: p[0], n }, { p: p[1], n }], [{ p: p[3], n }, { p: p[2], n }]], CARBON);
  wall([[-inside, 1.12, z0], [inside, 1.12, z0], [inside, 1.12, z1], [-inside, 1.12, z1]], [0, 1, 0]);
  for (const s of BOTH) {
    wall([[s * inside, 1.1, z0], [s * inside, 1.1, z1], [s * inside, 1.34, z1], [s * inside, 1.34, z0]], [-s, 0, 0]);
    wall([[-inside, 1.1, s > 0 ? z1 : z0], [inside, 1.1, s > 0 ? z1 : z0], [inside, 1.34, s > 0 ? z1 : z0], [-inside, 1.34, s > 0 ? z1 : z0]], [0, 0, -s]);
    block(m, s * 0.85, 1.31, 1.87, 0.13, 0.035, 1.9, BLACK, 0.012);
  }
  block(m, 0, 1.31, 2.78, 1.76, 0.035, 0.1, BLACK, 0.012);
  // Flared guards, one pair in front and one long pair behind.
  guard(m, -1.78, 0.5, () => 0.58, 0.82, 1.05, 0.12, Math.PI - 0.1, BLACK, 0.06);
  guard(m, 1.24, 0.5, () => 0.56, 0.84, 1.05, 0.12, Math.PI * 0.5, BLACK, 0.06);
  guard(m, 2.3, 0.5, () => 0.56, 0.84, 1.05, Math.PI * 0.5, Math.PI - 0.1, BLACK, 0.06);
  for (const s of BOTH) {
    block(m, s * 0.945, 1.04, 1.77, 0.21, 0.065, 1.08, BLACK, 0.02);
    // Between the back wheels, and the step under the doors.
    block(m, s * 0.93, 0.52, -0.22, 0.2, 0.06, 1.72, BLACK, 0.02);
    for (const z of [-0.9, 0.4]) tube(m, [[s * 0.7, 0.62, z], [s * 0.9, 0.54, z]], 0.03, BLACK, 5);
    // Tow points, lamps in the guard rail.
    tube(m, [[s * 0.42, 0.62, -2.62], [s * 0.42, 0.62, -2.84], [s * 0.42, 1.2, -2.86], [s * 0.42, 1.26, -2.72]], 0.036, BLACK, 7);
    tube(m, [[s * 0.42, 1.0, -2.87], [s * 0.74, 0.98, -2.8], [s * 0.86, 0.9, -2.62]], 0.03, BLACK, 7);
  }
  tube(m, [[-0.42, 1.2, -2.87], [0.42, 1.2, -2.87]], 0.036, BLACK, 7);
  block(m, 0, 0.6, -2.7, 1.72, 0.18, 0.2, BLACK, 0.04);
  block(m, 0, 0.66, -2.82, 0.4, 0.12, 0.06, STEEL, 0.02);
  m.at(0, 0.46, -2.52, () => block(m, 0, 0, 0, 1.0, 0.03, 0.4, BLACK, 0.01), 0, 1, -0.5);
  const nose = b.end(-1), tail = bed.end(1);
  panel(m, nose, -0.8, 0.8, 0.82, 1.13, DARK, 0.005, 8);
  slats(m, 7, (_, t) => {
    const x = mix(-0.36, 0.36, t);
    panel(m, nose, x - 0.026, x + 0.026, 0.85, 1.1, PAINT, 0.02, 1, 1);
  });
  round(m, nose, 0.64, 0.99, 0.1, LAMP, { bezel: STEEL });
  for (const s of BOTH) panel(m, nose, s * 0.64 - 0.12, s * 0.64 + 0.12, 0.84, 0.875, AMBER, 0.012, 2, 1);
  // Lamps across the roof, with stone guards.
  tube(m, [[-0.62, 2.06, -0.32], [-0.62, 2.13, -0.36], [0.62, 2.13, -0.36], [0.62, 2.06, -0.32]], 0.022, BLACK, 6);
  slats(m, 5, (_, t) => {
    const x = mix(-0.5, 0.5, t);
    spin(m, [x, 2.19, -0.36], [0, 0.05, -1], [[0, -0.1], [0.07, -0.08], [0.105, 0.02], [0.105, 0.02], [0.092, 0.03]], BLACK, 18);
    spin(m, [x, 2.19, -0.36], [0, 0.05, -1], [[0, 0.04], [0.05, 0.036], [0.094, 0.018]], LAMP, 18);
  });
  for (const s of BOTH) trace(m, c.top, [[-0.1, s * 0.86], [0.76, s * 0.86]], 0.05, BLACK, { rise: 0.04, fine: 3 });
  // Air intake up the pillar, aerial.
  tube(m, [[0.94, 1.2, -1.2], [0.98, 1.34, -1.02], [0.9, 1.66, -0.78], [0.84, 2.0, -0.52], [0.84, 2.16, -0.5]], 0.042, BLACK, 7);
  block(m, 0.84, 2.13, -0.53, 0.12, 0.12, 0.17, BLACK, 0.03);
  // Load: a spare wheel lying in the bed, cans, a roll hoop.
  tube(m, [[-0.78, 1.3, 1.06], [-0.76, 1.8, 1.1], [-0.6, 1.94, 1.12], [0.6, 1.94, 1.12], [0.76, 1.8, 1.1], [0.78, 1.3, 1.06]], 0.04, BLACK, 8);
  for (const s of BOTH) tube(m, [[s * 0.62, 1.92, 1.12], [s * 0.76, 1.34, 2.0]], 0.034, BLACK, 7);
  spin(m, [0, 1.25, 1.72], [0, 1, 0], [[0.27, 0.02], [0.27, 0.13], [0.3, 0.16], [0.44, 0.16], [0.48, 0.1], [0.48, -0.1], [0.3, -0.13]], RUBBER, 20);
  spin(m, [0, 1.25, 1.72], [0, 1, 0], [[0, 0.16], [0.1, 0.16], [0.14, 0.15], [0.3, 0.165]], BLACK, 16);
  for (const [x, c1] of [[-0.42, '#8a2f22'], [-0.14, '#5c6b3a'], [0.14, '#5c6b3a']] as const) block(m, x, 1.13, 2.5, 0.24, 0.36, 0.16, matt(c1), 0.03);
  block(m, 0.52, 1.13, 2.46, 0.36, 0.26, 0.3, matt('#3f5a5c'), 0.03);
  // Tail.
  for (const s of BOTH) {
    panel(m, tail, s * 0.76 - 0.08, s * 0.76 + 0.08, 0.82, 1.2, DARK, 0.005, 1, 1);
    panel(m, tail, s * 0.76 - 0.06, s * 0.76 + 0.06, 1.0, 1.18, TAIL, 0.02, 1, 1);
    panel(m, tail, s * 0.76 - 0.06, s * 0.76 + 0.06, 0.92, 0.985, AMBER, 0.02, 1, 1);
    panel(m, tail, s * 0.76 - 0.06, s * 0.76 + 0.06, 0.84, 0.905, matt('#fff3da'), 0.02, 1, 1);
  }
  trace(m, tail, [[-0.62, 0.78], [0.62, 0.78], [0.62, 1.24], [-0.62, 1.24]], 0.014, SEAM, { closed: true });
  trace(m, tail, [[-0.5, 0.98], [0.5, 0.98]], 0.05, PAINT, { rise: 0.02 });
  trace(m, tail, [[-0.5, 1.12], [0.5, 1.12]], 0.05, PAINT, { rise: 0.02 });
  badge(m, tail, 0.87);
  block(m, 0, 0.56, 2.86, 1.76, 0.16, 0.18, BLACK, 0.04);
  exhaust(m, 0.52, 0.5, 2.9, 0.055, 0.4);
  for (const s of BOTH) block(m, s * 0.9, 0.24, 2.9, 0.26, 0.32, 0.02, RUBBER, 0.004);
  for (const z of [-1.78, 1.24, 2.3]) tube(m, [[-0.8, R, z], [0.8, R, z]], 0.07, BLACK, 7);
  tube(m, [[0, 0.5, -1.7], [0, 0.55, 2.3]], 0.05, BLACK, 6);
  block(m, 0, 0.56, 0.1, 1.2, 0.16, 4.6, BLACK, 0.03);
  mirrors(m, 0.9, 1.44, -0.72, BLACK);
  return from(m, {
    livery: 0, kinds: wheels(['knobby', { wide: 0.36 }]), rim: '#2d3436',
    wheels: [{ x: 0.86, z: 2.3, r: R, kind: 0 }, { x: 0.86, z: 1.24, r: R, kind: 0 }, { x: 0.86, z: -1.78, r: R, steer: true, kind: 0 }],
    pipes: [[0.52, 0.5, 2.94]], tail: [[-0.76, 1.1, 2.86], [0.76, 1.1, 2.86]],
  });
}

// ---- Racing art ----
const sided = (name: 'stock' | 'car') => ({ 1: wrap(`${name}R`), [-1]: wrap(`${name}L`) }) as Record<number, Coat>;

// ---- 7. Dragonfly: wings at both ends and nothing over the wheels ----
function dragonfly(): Body {
  const m = new Mesh(), flank = sided('car'), top = wrap('carTop');
  // Nose and tub.
  const tub = new Hull({
    tail: 0.5, nose: -2.86, w: line([0.5, 0.36], [-0.2, 0.36], [-0.8, 0.31], [-1.5, 0.21], [-2.2, 0.14], [-2.86, 0.1]), sill: line([0.5, 0.12], [-0.8, 0.14], [-1.5, 0.24], [-2.2, 0.27], [-2.86, 0.22]),
    waist: line([0.5, 0.4], [-1.2, 0.42], [-2.86, 0.3]), hip: line([0.5, 0.6], [-0.2, 0.62], [-0.8, 0.61], [-1.5, 0.55], [-2.2, 0.45], [-2.86, 0.335]), deck: line([0.5, 0.63], [-0.2, 0.65], [-0.8, 0.65], [-1.5, 0.6], [-2.2, 0.48], [-2.86, 0.35]),
    tuck: line([0.5, 0.06], [-1.5, 0.05], [-2.86, 0.03]), lean: line([0.5, 0.04], [-2.86, 0.02]), edge: line([0.5, 0.05], [-1, 0.06], [-2.86, 0.045]), side: 4, round: 3, across: 3, soft: [0, 0.07], step: 0.2,
  });
  tub.skin(m, (zone, _z, _y, side) => (zone === 'top' ? top : flank[side]));
  // Cockpit, driver, halo.
  lay(m, tub.top, [[-0.62, -0.42], [-0.5, -0.66], [-0.1, -0.74], [0.3, -0.7]], [[-0.62, 0.42], [-0.5, 0.66], [-0.1, 0.74], [0.3, 0.7]], DARK, { rows: 4, fine: 2, lift: 0.005 });
  spin(m, [0, 0.56, -0.02], [0, 1, 0], [[0.15, 0], [0.155, 0.1], [0.15, 0.17], [0.12, 0.235], [0.07, 0.268], [0, 0.28]], matt('#ff5a45'), 16);
  lay(m, (a, y) => ({ p: [Math.sin(a) * 0.158, y, -0.02 - Math.cos(a) * 0.158], n: [Math.sin(a), 0, -Math.cos(a)] }), run([-1.1, 0.665], [1.1, 0.665]), run([-1.1, 0.735], [1.1, 0.735]), GLASS, { fine: 8, rows: 1, lift: 0.004 });
  const hoop: V3[] = [[0.3, 0.66, 0.3], [0.3, 0.78, 0.12], [0.27, 0.81, -0.2], [0.18, 0.815, -0.46], [0, 0.815, -0.56]];
  tube(m, [...hoop, ...hoop.slice(0, -1).reverse().map(([x, y, z]): V3 => [-x, y, z])], 0.021, CARBON, 6);
  tube(m, [[0, 0.81, -0.56], [0, 0.72, -0.66], [0, 0.63, -0.74]], 0.017, CARBON, 6);
  // Engine cover, with an intake over the driver's head and a fin down the back.
  const cover = new Hull({
    tail: 2.36, nose: 0.2, w: line([2.36, 0.09], [1.8, 0.15], [1.2, 0.24], [0.6, 0.31], [0.2, 0.3]), sill: line([2.36, 0.26], [1.6, 0.2], [0.2, 0.3]), waist: line([2.36, 0.28], [1.2, 0.32], [0.2, 0.42]),
    hip: line([2.36, 0.4], [1.8, 0.5], [1.2, 0.66], [0.7, 0.84], [0.4, 0.91], [0.2, 0.92]), deck: line([2.36, 0.42], [1.8, 0.53], [1.2, 0.7], [0.7, 0.88], [0.4, 0.95], [0.2, 0.96]),
    lean: line([2.36, 0.03], [1.8, 0.09], [1.2, 0.17], [0.6, 0.22], [0.2, 0.2]), edge: line([2.36, 0.04], [0.2, 0.05]), bend: 1.1, side: 5, across: 2, step: 0.18, soft: [0.03, 0.02],
  });
  cover.skin(m, (_z0, _z, _y, side) => flank[side], { floor: false });
  const mouth = cover.end(-1);
  lay(m, mouth, [[-0.07, 0.77], [0, 0.755], [0.07, 0.77]], [[-0.07, 0.9], [0, 0.925], [0.07, 0.9]], DARK, { rows: 2, lift: 0.006 });
  plate(m, [[0.7, 0.86], [2.28, 0.4], [2.3, 0.72], [1.5, 0.86]], 0, 0.014, flank[1]);
  // Side pods, cut away underneath.
  for (const s of BOTH) {
    m.at(s * 0.44, 0, 0, () => {
      const pod = new Hull({
        tail: 1.95, nose: -0.42, w: line([1.95, 0.05], [1.5, 0.14], [0.9, 0.25], [0.2, 0.29], [-0.42, 0.27]), sill: line([1.95, 0.16], [1.0, 0.16], [0.3, 0.2], [-0.42, 0.33]), waist: line([1.95, 0.26], [0.9, 0.38], [-0.42, 0.52]),
        hip: line([1.95, 0.3], [1.5, 0.38], [0.9, 0.52], [0.2, 0.61], [-0.42, 0.61]), deck: line([1.95, 0.31], [1.5, 0.4], [0.9, 0.55], [0.2, 0.64], [-0.42, 0.63]), tuck: line([1.95, 0.03], [0.6, 0.12], [-0.42, 0.13]), lean: still(0.03), edge: line([1.95, 0.05], [0.5, 0.1], [-0.42, 0.05]), side: 5, round: 3, across: 3, step: 0.2, soft: [0.02, 0.03],
      });
      pod.skin(m, () => flank[s], { floor: false });
      lay(m, pod.end(-1), run([-0.2, 0.41], [0.2, 0.41]), run([-0.215, 0.575], [0.215, 0.575]), DARK, { rows: 1, lift: 0.006 });
    });
    // Mirrors, floor edge, vanes.
    tube(m, [[s * 0.34, 0.64, -0.5], [s * 0.5, 0.72, -0.5]], 0.01, CARBON, 4, false);
    block(m, s * 0.56, 0.69, -0.5, 0.17, 0.065, 0.06, TRIM, 0.02);
    plate(m, [[-0.92, 0.1], [-0.52, 0.1], [-0.6, 0.27], [-0.86, 0.32]], s * 0.52, 0.014, CARBON);
    plate(m, [[-0.76, 0.1], [-0.4, 0.1], [-0.5, 0.2], [-0.7, 0.23]], s * 0.62, 0.014, CARBON);
  }
  // Floor and diffuser.
  const plan: P2[] = [[-1.0, 0.24], [-0.72, 0.6], [-0.3, 0.72], [1.1, 0.72], [1.32, 0.56], [2.0, 0.54]];
  for (const [y, n] of [[0.1, 1], [0.065, -1]]) sheet(m, plan.map(([z, x]) => [-x, x].map((v): Spot => ({ p: [v, y, z], n: [0, n, 0] }))), CARBON);
  for (const s of BOTH) sheet(m, plan.map(([z, x]) => [0.065, 0.1].map((y): Spot => ({ p: [s * x, y, z], n: [s, 0, 0] }))), TRIM);
  sheet(m, [[1.95, 0.1], [2.25, 0.2], [2.5, 0.33]].map(([z, y]) => [-0.5, 0.5].map((x): Spot => ({ p: [x, y, z], n: norm([0, 1, -0.5]) }))), CARBON);
  for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) plate(m, [[2.0, 0.09], [2.44, 0.15], [2.48, 0.32], [2.2, 0.2]], x, 0.012, CARBON);
  // Front wing: a main blade and two flaps, turned up towards the ends.
  const front = wrap('front');
  foil(m, { half: 0.96, y: 0.13, z: -2.72, chord: 0.36, tilt: 0.1, thick: 0.08, sag: 0.05, sweep: 0.12, lift: 0.03, steps: 8 }, front);
  for (const s of BOTH) {
    foil(m, { from: s * 0.17, half: s * 0.96, y: 0.19, z: -2.53, chord: 0.2, tilt: 0.42, thick: 0.08, sag: 0.08, sweep: 0.12, lift: 0.04, steps: 4 }, TRIM);
    foil(m, { from: s * 0.24, half: s * 0.96, y: 0.255, z: -2.4, chord: 0.17, tilt: 0.62, thick: 0.08, sag: 0.08, sweep: 0.12, lift: 0.04, steps: 4 }, front);
    plate(m, [[-2.8, 0.08], [-2.2, 0.08], [-2.18, 0.35], [-2.42, 0.37], [-2.74, 0.2]], s * 0.965, 0.018, matt('#ff5a45'));
    tube(m, [[s * 0.07, 0.28, -2.7], [s * 0.09, 0.15, -2.72]], 0.02, CARBON, 5);
    // Rear wing ends.
    plate(m, [[2.12, 0.46], [2.6, 0.42], [2.78, 0.62], [2.78, 1.04], [2.16, 0.98]], s * 0.53, 0.02, faced((n) => (n[0] > 0 ? 'plateR' : 'plateL')));
    tube(m, [[s * 0.08, 0.42, 2.2], [s * 0.1, 0.62, 2.28], [s * 0.1, 0.795, 2.38]], 0.02, CARBON, 5);
  }
  foil(m, { half: 0.525, y: 0.83, z: 2.38, chord: 0.38, tilt: 0.16, thick: 0.1, sag: 0.09, steps: 4 }, matt('#2b45dc'));
  foil(m, { half: 0.525, y: 0.912, z: 2.62, chord: 0.29, tilt: 1.0, thick: 0.08, sag: 0.05, steps: 4 }, faced((n) => (n[2] > 0 ? 'wingBack' : 'wingTop')));
  foil(m, { half: 0.525, y: 0.5, z: 2.5, chord: 0.2, tilt: 0.5, thick: 0.1, sag: 0.08 }, CARBON);
  // Rain lamp and pipe.
  block(m, 0, 0.27, 2.5, 0.09, 0.17, 0.05, CARBON, 0.01);
  block(m, 0, 0.285, 2.53, 0.065, 0.14, 0.03, TAIL, 0.006);
  exhaust(m, 0, 0.42, 2.44, 0.055, 0.2, STEEL);
  // Arms to the wheels.
  const arm = (a: V3, b: V3, r = 0.014) => tube(m, [a, b], r, CARBON, 5, false);
  for (const s of BOTH) {
    for (const [y0, y1] of [[0.5, 0.46], [0.3, 0.24]]) for (const z of [-0.26, 0.26]) arm([s * 0.17, y0, -1.72 + z], [s * 0.74, y1, -1.72 + z * 0.12], 0.016);
    arm([s * 0.16, 0.52, -1.7], [s * 0.72, 0.26, -1.72]);
    arm([s * 0.17, 0.4, -1.9], [s * 0.74, 0.35, -1.84]);
    for (const [y0, y1] of [[0.42, 0.48], [0.24, 0.23]]) for (const z of [-0.36, 0.14]) arm([s * 0.1, y0, 1.76 + z], [s * 0.66, y1, 1.76 + z * 0.12], 0.016);
    arm([s * 0.1, 0.34, 1.76], [s * 0.66, 0.35, 1.76], 0.026);
    for (const [z, x] of [[-1.72, 0.66], [1.76, 0.58]]) spin(m, [s * (x - 0.02), 0.35, z], [s, 0, 0], [[0, -0.02], [0.14, -0.02], [0.17, 0], [0.17, 0.08]], CARBON, 12);
  }
  // Camera pod.
  block(m, 0, 0.955, 0.34, 0.2, 0.045, 0.06, matt('#ffc928'), 0.015);
  return from(m, {
    livery: 0, kinds: wheels(['slick', { wide: 0.535, band: '#d9f23a' }], ['slick', { wide: 0.4, band: '#d9f23a' }]), rim: '#ff5a45', art: racingArt,
    wheels: [{ x: 0.785, z: 1.76, r: 0.352, kind: 0 }, { x: 0.825, z: -1.72, r: 0.345, steer: true, kind: 1 }],
    pipes: [[0, 0.42, 2.48]], tail: [[-0.03, 0.36, 2.56], [0.03, 0.36, 2.56]],
  });
}

// ---- 8. Hammerhead: flat nose, slab sides, a number you can read from the stands ----
function hammerhead(): Body {
  const m = new Mesh(), flank = sided('stock'), top = wrap('stockTop'), front = wrap('stockNose'), rear = wrap('stockTail');
  const b = new Hull({
    tail: 2.36, nose: -2.5,
    w: line([2.36, 0.94], [1.3, 0.985], [0, 0.965], [-1.5, 0.985], [-2.2, 0.965], [-2.5, 0.9]),
    sill: line([2.36, 0.3], [1.9, 0.2], [1, 0.16], [-2, 0.15], [-2.5, 0.16]), waist: still(0.6),
    hip: line([2.36, 0.93], [1.3, 0.95], [0.6, 0.91], [-0.5, 0.88], [-1.5, 0.875], [-2.1, 0.8], [-2.5, 0.68]),
    deck: line([2.36, 0.97], [1.3, 1.0], [-0.6, 0.95], [-1.6, 0.92], [-2.2, 0.82], [-2.5, 0.71]),
    tuck: still(0.025), lean: still(0.045), edge: line([2.36, 0.05], [0, 0.06], [-2.5, 0.08]), round: 3,
    arches: [{ z: 1.3, y: 0.36, r: 0.42, flare: 0.012 }, { z: -1.5, y: 0.36, r: 0.42, flare: 0.012 }],
    soft: [0.04, 0.05], warp: ends(0.95, [-1.9, -2.5, 0.2, line([0.2, 0], [0.7, 0.05])], [1.9, 2.36, 0.08, line([0.3, -0.06], [0.95, 0.03])]),
  });
  b.skin(m, (zone, z, _y, side) => (zone === 'nose' ? front : zone === 'tail' ? rear : zone === 'top' ? top : flank[side]));
  const c = cabin({
    tail: 1.72, nose: -0.62, sill: line([1.72, 0.93], [0.6, 0.88], [-0.62, 0.85]), w: line([1.72, 0.66], [1.0, 0.8], [0.4, 0.84], [-0.62, 0.8]),
    roof: line([1.72, 0.99], [1.4, 1.09], [1.0, 1.225], [0.7, 1.275], [0.3, 1.285], [0.02, 1.27], [-0.1, 1.235], [-0.62, 0.945]),
    lean: 0.22, tall: 0.4, edge: line([1.7, 0.05], [0.4, 0.09], [-0.6, 0.05]), step: 0.12, marks: [-0.1], warp: ends(0.8, [0.2, -0.62, 0.17]),
  });
  c.skin(m, (zone, _z, _y, side) => (zone === 'top' ? top : flank[side]), { caps: false, floor: false });
  glaze(m, c, { front: [-0.11, -0.56], rear: [0.98, 1.56], u: 0.88, sides: [{ low: [[0.86, 0.18], [1.3, 0.3]], high: [[0.86, 0.94], [1.16, 0.88]] }] });
  // Driver's window: open, with a net on the left and dark on the right.
  for (const s of BOTH) {
    lay(m, c.flank, [[-0.42, 0.14], [0.2, 0.12], [0.78, 0.14]], [[-0.1, 0.92], [0.2, 0.96], [0.78, 0.96]], DARK, { rows: 3, fine: 3, lift: 0.006, sides: [s] });
    trace(m, c.flank, [[-0.42, 0.14], [0.2, 0.12], [0.78, 0.14], [0.78, 0.96], [0.2, 0.96], [-0.1, 0.92]], 0.022, BLACK, { rise: 0.014, sides: [s], closed: true, fine: 2 });
  }
  for (let i = 0; i < 6; i++) trace(m, c.flank, [[0.16 + i * 0.1, 0.16], [0.16 + i * 0.1, 0.92]], 0.022, matt('#fff3da'), { sides: [-1], lift: 0.012, fine: 2 });
  for (const f of [0.3, 0.54, 0.78]) trace(m, c.flank, [[0.12, f], [0.72, f]], 0.022, matt('#fff3da'), { sides: [-1], lift: 0.014, fine: 2 });
  // Screen braces, roof rails.
  for (const u of [-0.3, 0.3]) trace(m, c.top, [[-0.13, u], [-0.54, u]], 0.02, BLACK, { lift: 0.014, fine: 4 });
  for (const s of BOTH) trace(m, c.top, [[0.0, s * 0.8], [1.55, s * 0.8]], 0.016, BLACK, { rise: 0.03, fine: 8 });
  for (const s of BOTH) trace(m, c.top, [[1.0, s * 0.36], [1.54, s * 0.36]], 0.02, BLACK, { lift: 0.014, fine: 4 });
  // Bonnet pins, shut lines, fuel filler, side pipes.
  trace(m, b.top, [[-0.72, -0.9], [-2.3, -0.88]], 0.009, SEAM, { fine: 8 });
  trace(m, b.top, [[-0.72, 0.9], [-2.3, 0.88]], 0.009, SEAM, { fine: 8 });
  for (const u of [-0.7, 0.7]) disc(m, b.top(-2.18, u).p.map((v, i) => v + (i === 1 ? 0.008 : 0)) as V3, b.top(-2.18, u).n, 0.028, CHROME, 8);
  spin(m, b.side(1.86, 0.82).p.map((v, i) => (i ? v : -v)) as V3, [-1, 0.05, 0], [[0, 0.014], [0.055, 0.012], [0.07, 0]], BLACK, 12);
  for (const s of BOTH) {
    tube(m, [[s * 0.9, 0.165, 0.5], [s * 0.985, 0.165, 0.66], [s * 0.995, 0.165, 0.76]], 0.04, BLACK, 8);
    block(m, s * 0.94, 0.09, -0.1, 0.05, 0.08, 1.9, BLACK, 0.01);
  }
  // Nose: a wide mouth low down, painted-on lamps, and a flat splitter on struts.
  const nose = b.end(-1), tail = b.end(1);
  panel(m, nose, -0.62, 0.62, 0.225, 0.4, DARK, 0.006, 8);
  slats(m, 4, (_, t) => trace(m, nose, [[-0.6, mix(0.255, 0.37, t)], [0.6, mix(0.255, 0.37, t)]], 0.01, STEEL, { rise: 0.02, fine: 4 }));
  slats(m, 9, (_, t) => trace(m, nose, [[mix(-0.56, 0.56, t), 0.23], [mix(-0.56, 0.56, t), 0.395]], 0.01, STEEL, { rise: 0.02 }));
  for (const s of BOTH) {
    lay(m, nose, [[s * 0.5, 0.49], [s * 0.66, 0.48], [s * 0.82, 0.5]], [[s * 0.52, 0.565], [s * 0.66, 0.59], [s * 0.82, 0.6]], BLACK, { rows: 1, fine: 2, lift: 0.005 });
    lay(m, nose, [[s * 0.53, 0.505], [s * 0.66, 0.495], [s * 0.8, 0.51]], [[s * 0.55, 0.552], [s * 0.66, 0.574], [s * 0.8, 0.585]], LAMP, { rows: 1, fine: 2, lift: 0.01 });
    tube(m, [[s * 0.44, 0.33, -2.44], [s * 0.44, 0.13, -2.6]], 0.01, STEEL, 5);
    // Tail lamps, also only paint.
    lay(m, tail, run([s * 0.56, 0.73], [s * 0.84, 0.73]), run([s * 0.52, 0.83], [s * 0.84, 0.83]), DARK, { rows: 1, fine: 3, lift: 0.006 });
    lay(m, tail, run([s * 0.585, 0.745], [s * 0.82, 0.745]), run([s * 0.56, 0.815], [s * 0.82, 0.815]), TAIL, { rows: 1, fine: 3, lift: 0.016 });
  }
  sheet(m, Array.from({ length: 13 }, (_, i) => {
    const x = mix(-0.95, 0.95, i / 12), z = -2.64 + 0.2 * (x / 0.95) ** 2;
    return [0, 1].map((k): Spot => ({ p: [x, 0.115, z + k * 0.5], n: [0, 1, 0] }));
  }), CARBON);
  sheet(m, Array.from({ length: 13 }, (_, i) => {
    const x = mix(-0.95, 0.95, i / 12), z = -2.64 + 0.2 * (x / 0.95) ** 2;
    return [0.085, 0.115].map((y): Spot => ({ p: [x, y, z], n: norm([x * 0.4, 0, -1]) }));
  }), matt('#ffc928'));
  // The blade across the boot, readable from behind.
  const blade = (x: number, y: number): V3 => [x, y, 2.33 + (y - 0.94) * 0.5 - 0.06 * (x / 0.9) ** 2];
  for (const [lift, coat, n] of [[0, wrap('blade'), 1], [-0.014, BLACK, -1]] as const) sheet(m, Array.from({ length: 9 }, (_, i) => [0.94, 1.13].map((y): Spot => ({ p: blade(mix(-0.9, 0.9, i / 8), y).map((v, e) => v + (e === 2 ? lift : 0)) as V3, n: norm([0, -0.45 * n, n]) }))), coat);
  sheet(m, Array.from({ length: 9 }, (_, i) => [0, -0.014].map((d): Spot => ({ p: blade(mix(-0.9, 0.9, i / 8), 1.13).map((v, e) => v + (e === 2 ? d : 0)) as V3, n: [0, 1, 0] }))), BLACK);
  for (const x of [-0.45, 0, 0.45]) tube(m, [[x, 1.1, 2.4], [x, 0.98, 2.16]], 0.009, BLACK, 4, false);
  // Shut lines on the slab sides, just enough to say door.
  door(m, b, 0.72, -0.52, 0.28, 0.84, 0);
  return from(m, {
    livery: 0, kinds: wheels(['steel', { wide: 0.44, band: '#ffc928' }]), rim: '#ef4130', art: racingArt,
    wheels: [{ x: 0.83, z: 1.3, r: 0.36, kind: 0 }, { x: 0.83, z: -1.5, r: 0.36, steer: true, kind: 0 }],
    pipes: [[-0.99, 0.165, 0.8], [0.99, 0.165, 0.8]], tail: [[-0.7, 0.78, 2.4], [0.7, 0.78, 2.4]],
  });
}

export const DRAFTS: Draft[] = [
  { body: 'redtail', name: 'Redtail', kind: 'Long-nosed fastback', paint: '#cf2730', trim: '#fff3d6', build: redtail },
  { body: 'mastiff', name: 'Mastiff', kind: 'Drag-strip coupe', paint: '#96bf2c', trim: '#c9cecd', build: mastiff },
  { body: 'peregrine', name: 'Peregrine', kind: 'Mid-engine wedge', paint: '#ea5d12', trim: '#1c2f33', build: peregrine },
  { body: 'heron', name: 'Heron', kind: 'Grand tourer', paint: '#17503f', trim: '#fff3d6', build: heron },
  { body: 'rooster', name: 'Rooster', kind: 'Chopped hot rod', paint: '#4a2464', trim: '#ee5f14', build: rooster },
  { body: 'armadillo', name: 'Armadillo', kind: 'Six-wheel desert truck', paint: '#c98f48', trim: '#2d3436', build: armadillo },
  { body: 'dragonfly', name: 'Dragonfly', kind: 'Open-wheel formula racer', paint: FORMULA_PAINT, trim: '#fff6e2', build: dragonfly },
  { body: 'hammerhead', name: 'Hammerhead', kind: 'Oval-track stock car', paint: STOCK_PAINT, trim: '#ffc928', build: hammerhead },
];
