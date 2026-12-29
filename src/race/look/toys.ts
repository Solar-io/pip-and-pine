import type { Mesh, Point } from '../grid';

// Enamel, fur, ear tips, scarf, ear cut. The map pins use the enamel too.
export const teams = [
  ['#ff621c', '#ee702a', '#492833', '#009e9b', 'fox'],
  ['#178dd7', '#f5eee1', '#c8867a', '#ec3846', 'hare'],
  ['#ef3859', '#935336', '#552e2e', '#ffb92b', 'bear'],
  ['#14b78a', '#c69056', '#59342c', '#cc293f', 'fawn'],
  ['#a076df', '#887b91', '#423f5a', '#f88555', 'mouse'],
  ['#ffbf14', '#48505c', '#242636', '#ce3341', 'badger'],
  ['#1963cc', '#d58b40', '#743b26', '#82ce48', 'lynx'],
  ['#8bcf27', '#ac4634', '#4b2833', '#295baf', 'panda'],
  ['#92ecf6', '#daf9fb', '#418bb0', '#3988ba', 'fox'],
] as const;

const ink = '#182333',
  ivory = '#fff4d4',
  steel = '#8194a2';
const p = (x: number, y: number, z: number): Point => ({ x, y, z });
const sides = [-1, 1];

// Baked light, from high on the left. Never shade or rebuild geometry per frame.
function tone(color: string, light: number) {
  const channel = (i: number) => {
    const v = parseInt(color.slice(i, i + 2), 16);
    return Math.round(v + (light > 0 ? 255 - v : v) * light)
      .toString(16)
      .padStart(2, '0');
  };
  return '#' + channel(1) + channel(3) + channel(5);
}

// A section perpendicular to the road, starting with the top edge.
function hoop(x: number, y: number, z: number, w: number, h: number, n = 8) {
  const r = 1 / Math.cos(Math.PI / n);
  return Array.from({ length: n }, (_, i) => {
    const a = ((2 * i - 1) * Math.PI) / n;
    return p(x + w * r * Math.sin(a), y + h * r * Math.cos(a), z);
  });
}

function carve(id: number, near: boolean): Mesh {
  const [paint, fur, tip, scarf, animal] = teams[id];
  const mesh: Mesh = [];
  const face = (color: string, ...points: Point[]) => mesh.push({ color, points });
  function band(back: Point[], front: Point[], color: string, light = 0) {
    back.forEach((a, i) => {
      const j = (i + 1) % back.length;
      const angle = (i * 2 * Math.PI) / back.length;
      face(tone(color, light + 0.24 * Math.cos(angle) - 0.16 * Math.sin(angle)), a, back[j], front[j], front[i]);
    });
  }
  function shell(color: string, a: Point[], b: Point[]) {
    face(tone(color, -0.12), ...a);
    band(a, b, color);
    face(color, ...b);
  }

  // Soft rubber slicks, with dark grooves cut across the lit shoulder and inset hubs.
  for (const side of sides)
    for (const rear of [true, false]) {
      const z = rear ? -0.97 : 1,
        r = rear ? 0.46 : 0.35;
      const x = rear ? 1.24 : 1.13,
        inside = rear ? 0.71 : 0.735;
      const rim = (at: number, radius: number, n = 10) =>
        hoop(z, r, side * at, radius, radius, n).map((v) => p(v.z, v.y, v.x));
      if (!near) {
        const outer = rim(x, r, 4);
        band(rim(inside, r, 4), outer, ink);
        face(ink, ...outer);
        continue;
      }
      const n = rear ? 12 : 8;
      const inner = rim(inside, r, n),
        outer = rim(x, r, n);
      face(ink, ...inner);
      outer.forEach((a, i) => {
        const j = (i + 1) % n;
        const light = Math.cos((i * 2 * Math.PI) / n);
        face(tone(ink, 0.055 + 0.16 * light), a, outer[j], inner[j], inner[i]);
        if (rear && (i === 0 || i >= n - 2)) {
          for (const at of [0.86, 1.05]) {
            const tread = (v: Point, d: number) => p((at + d) * side, v.y + 0.01, v.z - 0.01);
            face(ink, tread(a, 0), tread(a, 0.05), tread(outer[j], 0.05), tread(outer[j], 0));
          }
        }
      });
      face(ink, ...outer);
      face(steel, ...rim(x + 0.02, r * 0.69));
      face(paint, ...rim(x + 0.04, r * 0.51));
      face(ivory, ...rim(x + 0.055, r * 0.23, 6));
    }

  // Boat tail, upturned nose and a contrasting undertray.
  const stern = hoop(0, 0.58, -1.42, 0.76, 0.34, near ? 8 : 4);
  const bow = hoop(0, 0.48, 1.57, 0.67, 0.26, near ? 8 : 4);
  if (near) {
    const waist = hoop(0, 0.595, -0.49, 0.82, 0.385);
    band(stern, waist, paint);
    band(waist, bow, paint);
    face(paint, ...stern);
    face(paint, ...bow);
    shell(ink, hoop(0, 0.255, -1.53, 0.74, 0.105), hoop(0, 0.245, 1.58, 0.71, 0.085));
    face(steel, ...hoop(0, 0.285, -1.54, 0.65, 0.026));
    for (const side of sides) {
      const lamp = side * 0.49,
        pipe = side * 0.35;
      face(ink, ...hoop(lamp, 0.605, -1.445, 0.208, 0.151));
      face('#d61c39', ...hoop(lamp, 0.61, -1.46, 0.164, 0.116));
      face('#ff5550', ...hoop(lamp, 0.64, -1.48, 0.14, 0.076));
      face('#fff6b0', ...hoop(lamp - 0.035, 0.674, -1.5, 0.075, 0.025));
      face(steel, ...hoop(pipe, 0.22, -1.57, 0.136, 0.128));
      face('#10182a', ...hoop(pipe, 0.22, -1.61, 0.088, 0.085));
      face(ivory, ...hoop(side * 0.45, 0.51, 1.59, 0.128, 0.09));
      // Little standing fins, with ivory keylines along the rear wing.
      const wing = (x: number, y: number, z: number) => p(x * side, y, z);
      face(
        tone(paint, -0.42),
        wing(0.08, 0.915, -1.46),
        wing(0.91, 1.055, -1.46),
        wing(0.84, 0.85, -1.46),
        wing(0.13, 0.78, -1.46),
      );
      face(
        ivory,
        wing(0.08, 0.915, -1.48),
        wing(0.91, 1.055, -1.48),
        wing(0.89, 0.99, -1.48),
        wing(0.09, 0.862, -1.48),
      );
      face(
        tone(paint, 0.32),
        wing(0.08, 0.915, -1.46),
        wing(0.91, 1.055, -1.46),
        wing(0.83, 1.03, -1.12),
        wing(0.08, 0.954, -1.12),
      );
    }
    face(ivory, p(-0.125, 0.98, -0.49), p(0.125, 0.98, -0.49), p(0.125, 0.748, 1.57), p(-0.125, 0.748, 1.57));
    face(ivory, p(-0.125, 0.93, -1.42), p(0.125, 0.93, -1.42), p(0.125, 0.99, -0.49), p(-0.125, 0.99, -0.49));
    // The workshop's peaked pine badge.
    face(
      ivory,
      ...hoop(0, 0.665, -1.495, 0.232, 0.236, 4).map(({ x, y, z }) =>
        p((x + y - 0.665) / 2, 0.665 + (y - 0.665 - x) / 2, z),
      ),
    );
    face(ink, p(0, 0.81, -1.51), p(-0.117, 0.615, -1.51), p(0.117, 0.615, -1.51));
    face(ink, ...hoop(0, 0.59, -1.52, 0.031, 0.046, 4));
  } else {
    shell(paint, stern, bow);
    face(ink, ...hoop(0, 0.253, -1.53, 0.74, 0.092, 4));
    face(
      ivory,
      p(-0.73, 0.94, -1.48),
      p(0, 0.84, -1.48),
      p(0.73, 0.94, -1.48),
      p(0.71, 0.84, -1.48),
      p(0, 0.74, -1.48),
      p(-0.71, 0.84, -1.48),
    );
    face(ivory, p(0, 0.83, -1.5), p(-0.16, 0.63, -1.5), p(0, 0.43, -1.5), p(0.16, 0.63, -1.5));
    for (const side of sides) face('#ffdc91', ...hoop(side * 0.46, 0.62, -1.45, 0.145, 0.09));
  }

  // Racing jacket and the two layers of the streaming, forked neckerchief.
  const cuts = near ? 8 : 4;
  shell(tone(paint, -0.42), hoop(0, 1.116, -0.65, 0.49, 0.32, cuts), hoop(0, 1.1, 0.31, 0.39, 0.34, cuts));
  face(scarf, ...hoop(0, 1.44, -0.695, 0.515, 0.123, cuts));
  face(
    scarf,
    p(-0.28, 1.54, -0.69),
    p(-1.285, 1.39, -1.18),
    p(-1.07, 1.27, -1.11),
    p(-1.24, 1.15, -1.16),
    p(-0.28, 1.32, -0.69),
  );
  if (near) {
    face(
      tone(scarf, 0.38),
      p(-0.35, 1.54, -0.72),
      p(-1.285, 1.39, -1.2),
      p(-1.18, 1.325, -1.19),
      p(-0.36, 1.46, -0.73),
    );
    face(ivory, p(-0.91, 1.435, -1.09), p(-1, 1.423, -1.135), p(-0.95, 1.2, -1.1), p(-0.86, 1.217, -1.056));
    face(tone(scarf, -0.26), ...hoop(-0.36, 1.43, -0.755, 0.142, 0.124));
    face(tone(scarf, 0.23), ...hoop(-0.4, 1.46, -0.765, 0.085, 0.071));
    // The small wrap on the wheel and gauntlets read on a spin or an overtake.
    face(ink, ...hoop(0, 1.17, 0.464, 0.456, 0.278));
    face(tone(paint, -0.23), ...hoop(0, 1.17, 0.48, 0.372, 0.199));
    face(ink, ...hoop(0, 1.17, 0.49, 0.364, 0.047, 4));
    face('#ffc333', ...hoop(0, 1.17, 0.51, 0.091, 0.091));
    for (const side of sides) {
      const q = (x: number, y: number, z: number) => p(side * x, y, z);
      face(paint, q(0.02, 1.095, -0.678), q(0.37, 1.317, -0.678), q(0.43, 1.237, -0.678), q(0.02, 1.014, -0.678));
      face(ivory, q(0.02, 1.095, -0.684), q(0.37, 1.317, -0.684), q(0.39, 1.29, -0.684), q(0.02, 1.056, -0.684));
      face(scarf, q(0.5, 1.49, -0.695), q(0.5, 1.38, -0.695), q(0.45, 1.368, 0.245), q(0.45, 1.53, 0.245));
      face(tone(paint, 0.16), ...hoop(0.5 * side, 1.175, 0.12, 0.175, 0.182));
      face(tip, ...hoop(0.46 * side, 1.14, 0.525, 0.14, 0.136));
      face(tone(tip, 0.23), ...hoop(0.46 * side, 1.205, 0.54, 0.091, 0.049));
    }
  }

  // Each head is lofted from cheek to crown, with a painted blaze wrapping over the cap.
  const n = near ? 12 : 8;
  const back = hoop(0, 1.973, -0.635, near ? 0.47 : 0.68, near ? 0.385 : 0.5, n);
  const brow = hoop(0, 1.967, 0.395, near ? 0.48 : 0.665, near ? 0.392 : 0.5, n);
  const cheek = hoop(0, 1.96, -0.115, 0.706, 0.54, n);
  if (near) {
    band(back, cheek, fur, 0.045);
    band(cheek, brow, fur);
  } else band(back, brow, fur);
  face(fur, ...back);
  face(fur, ...brow);
  const blaze = animal === 'badger' || animal === 'lynx' ? tip : ivory;
  const crown = near ? 2.366 : 2.475;
  face(
    blaze,
    p(-0.105, crown, -0.647),
    p(0.105, crown, -0.647),
    p(0.064, 1.77, -0.65),
    p(0, 1.655, -0.65),
    p(-0.064, 1.77, -0.65),
  );
  if (near) {
    face(blaze, p(-0.105, 2.366, -0.647), p(0.105, 2.366, -0.647), p(0.099, 2.51, -0.115), p(-0.099, 2.51, -0.115));
    face(blaze, p(-0.099, 2.51, -0.115), p(0.099, 2.51, -0.115), p(0.08, 2.373, 0.4), p(-0.08, 2.373, 0.4));
    face(tone(fur, 0.56), ...hoop(-0.289, 2.202, -0.655, 0.088, 0.034));
    face(ivory, ...hoop(0, 1.805, 0.456, 0.32, 0.162));
    face(ink, ...hoop(0, 1.88, 0.53, 0.106, 0.075));
  }
  for (const side of sides) {
    const q = (x: number, y: number, z: number) => p(side * x, y, z);
    if (animal === 'lynx' || animal === 'badger') {
      face(
        animal === 'lynx' ? tip : ivory,
        q(0.17, 2.355, -0.671),
        q(0.334, 2.319, -0.671),
        q(0.245, 1.86, -0.673),
      );
    } else if (animal === 'fawn') {
      face(ivory, ...hoop(0.252 * side, 2.083, -0.678, 0.052, 0.049));
      face(ivory, ...hoop(0.363 * side, 1.991, -0.678, 0.044, 0.041));
    } else if (animal === 'panda') {
      face(tip, q(0.222, 1.6, -0.666), q(0.459, 1.773, -0.666), q(0.45, 2.09, -0.666), q(0.264, 1.93, -0.666));
    }
    if (near) {
      face(ivory, q(0.23, 1.59, -0.646), q(0.48, 1.91, -0.645), q(0.77, 1.92, -0.235), q(0.625, 1.708, -0.26));
      face(ivory, q(0.625, 1.708, -0.26), q(0.77, 1.92, -0.235), q(0.405, 1.94, 0.42), q(0.076, 1.67, 0.46));
      if (animal === 'badger' || animal === 'panda') face(tip, ...hoop(side * 0.255, 2.033, 0.417, 0.17, 0.161));
      face(ink, ...hoop(side * 0.251, 2.04, 0.435, 0.072, 0.105));
      face('#ffffff', ...hoop(side * 0.251 - 0.02, 2.08, 0.45, 0.026, 0.031));
      face('#f59676', ...hoop(side * 0.366, 1.921, 0.444, 0.059, 0.032));
    }
    if (animal === 'fox' || animal === 'lynx' || animal === 'fawn') {
      const a = q(0.175, 2.331, -0.326),
        b = q(0.676, 2.117, -0.29),
        c = q(0.447, 2.29, 0.14);
      const peak =
        animal === 'fawn'
          ? q(0.91, 2.62, -0.1)
          : animal === 'lynx'
            ? q(0.526, 2.96, -0.139)
            : q(0.69, 2.907, -0.15);
      face(tip, a, b, peak);
      face(tone(tip, -0.28), b, c, peak);
      face(tone(fur, 0.2), c, a, peak);
      if (near) {
        face(fur, a, b, q(0.665, 2.57, -0.295), q(0.454, 2.666, -0.308));
        face(ivory, q(0.329, 2.345, -0.341), q(0.604, 2.245, -0.325), q(0.57, 2.567, -0.33));
        face('#ffb49a', q(0.32, 2.37, 0.04), q(0.588, 2.302, 0.044), q(0.598, 2.717, -0.027));
      }
    } else {
      const long = animal === 'hare',
        mouse = animal === 'mouse';
      const ear = (z: number, scale: number) =>
        hoop(
          0,
          0,
          z,
          scale * (long ? 0.153 : mouse ? 0.31 : 0.209),
          scale * (long ? 0.429 : mouse ? 0.31 : 0.22),
          8,
        ).map((v) => q((long ? 0.36 : 0.55) + v.x + (long ? 0.36 * v.y : 0), (long ? 2.61 : 2.377) + v.y, z));
      if (near) {
        shell(fur, ear(-0.245, 1), ear(0.01, 1));
        face(tip, ...ear(-0.265, 0.64));
        face('#ffa499', ...ear(0.027, 0.67));
      } else face(fur, ...ear(-0.24, 1));
    }
  }
  return mesh;
}

const cache: Mesh[] = [];
export function kart(id: number, detail: boolean): Mesh {
  return (cache[id * 2 + Number(detail)] ??= carve(id, detail));
}
