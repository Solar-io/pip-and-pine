import { tau, type View } from './view';

// Printed layers: a distant cut-paper panorama turns with the eye, while the
// orchard itself is planted at fixed world coordinates (see orchard.ts).
const seasons = [
  {
    sky: ['#249dea', '#76defb', '#fff7cb'],
    hills: ['#92cadd', '#5594ac', '#438e8c'],
    meadow: '#9bce53',
    grass: '#76bd44',
    shade: '#519a44',
    leaf: ['#246c53', '#4b9a41', '#96cf3b'],
    dirt: ['#dda065', '#e9ad6e', '#e6a96a'],
    rail: '#197e7a',
  },
  {
    sky: ['#2385de', '#66eaff', '#fffed3'],
    hills: ['#a0dfe8', '#62bac7', '#309aac'],
    // The verge strips double as surf along the raised sand causeway.
    meadow: '#86eddf',
    grass: '#23bcca',
    shade: '#fffbd5',
    leaf: ['#087273', '#18a779', '#9bdc39'],
    dirt: ['#f4c887', '#ffda9e', '#ffd298'],
    rail: '#08799f',
  },
  {
    sky: ['#5c89d8', '#ffa788', '#ffdda4'],
    hills: ['#e79e82', '#c47368', '#904e5b'],
    meadow: '#ffb953',
    grass: '#ef8c3d',
    shade: '#b85438',
    leaf: ['#a32a37', '#e24b23', '#ffb325'],
    dirt: ['#b27556', '#cb875a', '#c48258'],
    rail: '#9f3c47',
  },
  {
    sky: ['#14164e', '#204182', '#36acaa'],
    hills: ['#5284ae', '#445d94', '#294674'],
    meadow: '#f4ffff',
    grass: '#b2daed',
    shade: '#7aa9d1',
    leaf: ['#123763', '#11577a', '#3097a9'],
    dirt: ['#545080', '#625a91', '#5d568d'],
    rail: '#5452ae',
  },
];
export type Palette = (typeof seasons)[number];
export const season = (course: number) => seasons[course] ?? seasons[0];
export function noise(n: number) {
  const f = Math.sin(n * 237.1 + 3.12) * 43758.545;
  return f - Math.floor(f);
}

function balloon(v: View, x: number, y: number, r: number, col: string) {
  const { c } = v;
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  v.poly('#613446', [-0.42, 0.7, -0.22, 1.62, 0.22, 1.62, 0.42, 0.7]);
  v.poly('#ffbf48', [-0.32, 1.45, 0.32, 1.45, 0.25, 1.86, -0.25, 1.86]);
  v.oval(col, 0, 0, 1, 1.09);
  v.poly(col, [-0.87, 0.53, 0.87, 0.53, 0.34, 1.28, -0.34, 1.28]);
  v.oval('#fff5ca', 0, 0, 0.54, 1.09);
  v.oval(col, 0, 0, 0.27, 1.09);
  v.poly('#ffc94e', [-0.94, 0.36, 0.94, 0.36, 0.83, 0.6, -0.83, 0.6]);
  v.oval('#fff9e7', -0.41, -0.65, 0.12, 0.18);
  c.restore();
}

type Azimuth = (i: number, count: number) => number;

function sound(v: View, p: Palette, azimuth: Azimuth) {
  const { c, width, horizon } = v;
  // Low, staggered headlands leave open water between the islands.
  for (let i = 0; i < 17; i++) {
    const x = azimuth(i, 17),
      w = 72 + noise(i + 32) * 138;
    if (x < -w || x > width + w) continue;
    const h = 22 + noise(i + 63) * 62,
      y = horizon - h;
    v.poly(p.hills[i % 2], [
      x - w,
      horizon,
      x - w * 0.42,
      y + 9,
      x,
      y,
      x + w * 0.48,
      y + h * 0.66,
      x + w,
      horizon,
    ]);
    v.poly(p.hills[2], [x - w, horizon, x - w * 0.25, y + h * 0.52, x + w * 0.4, horizon]);
    v.poly('#95d970', [
      x - w,
      horizon,
      x - w * 0.25,
      y + h * 0.52,
      x + w * 0.4,
      horizon,
      x - w * 0.25,
      y + h * 0.72,
    ]);
  }
  c.fillStyle = '#138faf';
  c.fillRect(0, horizon, width, v.base - horizon);
  c.fillStyle = p.grass;
  c.fillRect(0, horizon + 29, width, v.base - 29 - horizon);
  for (let i = 0; i < 48; i++) {
    const x = azimuth(i, 48);
    if (x < -110 || x > width + 40) continue;
    const y = horizon + noise(i + 80) * 68;
    v.poly(i % 3 ? '#6ce6e3' : '#ebfff6', [x - 24, y, x + 48, y - 1, x + 86, y + 1, x + 4, y + 2]);
    if (i % 8) continue;
    // Small flocks bank over the headlands.
    for (let j = 0; j < 3; j++) {
      const a = x + j * 39,
        b = horizon - 91 - noise(i + j) * 57,
        r = 11 + 4 * j;
      v.poly('#396987', [
        a - r,
        b - 5,
        a - r * 0.45,
        b - 6,
        a,
        b - 2,
        a + r * 0.53,
        b - 9,
        a + r,
        b - 9,
        a,
        b + 3,
      ]);
    }
  }
}

function gorge(v: View, p: Palette, azimuth: Azimuth) {
  const { width, horizon, c } = v;
  const sun = azimuth(0.42, 8);
  v.oval('#ffdb8966', sun, horizon - 112, 54);
  v.oval('#fff2ad', sun, horizon - 112, 42);
  for (let layer = 0; layer < 3; layer++) {
    const count = layer === 0 ? 17 : 22;
    for (let i = 0; i < count; i++) {
      const x = azimuth(i + layer * 0.34, count);
      if (x < -270 || x > width + 270) continue;
      const w = 30 + noise(i + 21 * layer) * 87;
      const h = (90 + noise(i + layer * 43) * 152) * [1, 0.85, 0.52][layer];
      c.save();
      c.translate(x, horizon + 68);
      c.scale(w, h);
      v.poly(
        p.hills[layer],
        [
          -2.2, 0, -1, -0.34, -0.72, -0.88, -0.45, -1, 0.5, -1, 0.68, -0.9, 0.77, -0.6, 1, -0.56, 1.17, -0.29,
          2.3, 0,
        ],
      );
      v.poly('#ffcf80', [-0.72, -0.88, -0.45, -1, 0.5, -1, 0.67, -0.92, -0.42, -0.95]);
      v.poly(
        '#772b405c',
        [0.27, -0.96, 0.67, -0.92, 0.77, -0.6, 1, -0.56, 1.17, -0.29, 2.3, 0, 0.72, 0, 0.15, -0.53],
      );
      v.poly('#ffb06988', [-0.91, -0.52, 0.17, -0.58, 0.91, -0.53, 0.17, -0.51, -0.94, -0.46]);
      c.restore();
    }
  }
  c.fillStyle = p.meadow;
  c.fillRect(0, horizon + 67, width, v.base - 67 - horizon);
}

// Sample a continuous, periodic curtain. Its lower hem stays bright even on
// climbs; the pleats disappear into the sky instead of ending at the top edge.
function aurora(v: View) {
  const { c, yaw, focal, mid, width } = v;
  for (const band of [0, 1]) {
    const edge: number[] = [];
    for (let x = -48; x <= width + 64; x += 24) {
      const a = yaw + (x - mid) / focal;
      const y = 67 + band * 30 + 35 * Math.sin(5 * a + band * 2) + 12 * Math.cos(13 * a);
      edge.push(x, y);
    }
    const wash = c.createLinearGradient(0, -20, 0, 127);
    wash.addColorStop(0, '#35d6cb00');
    wash.addColorStop(1, band ? '#3af6b9cd' : '#36d1fdab');
    c.fillStyle = wash;
    c.beginPath();
    c.moveTo(-48, 0);
    const hem: number[] = [];
    for (let j = 0; j < edge.length; j += 2) {
      c.lineTo(edge[j], edge[j + 1]);
      hem.unshift(edge[j], edge[j + 1] - 3 - 2 * Math.sin(j));
    }
    c.lineTo(width + 64, 0);
    c.fill();
    v.poly(band ? '#79ffd7' : '#75eff1', edge.concat(hem));
  }
}

export function panorama(v: View, p: Palette) {
  const { c, s, mid, width, horizon, focal } = v,
    night = s.course === 3;
  const sky = c.createLinearGradient(0, -80, 0, horizon + 100);
  p.sky.forEach((col, i) => sky.addColorStop(i * 0.5, col));
  c.fillStyle = sky;
  c.fillRect(0, v.top, width, v.base - v.top);
  // Use wrapped azimuths rather than a scrolling background with a seam.
  function azimuth(i: number, count: number) {
    const a = (i * tau) / count - v.yaw;
    return mid + Math.atan2(Math.sin(a), Math.cos(a)) * focal;
  }
  if (night) aurora(v);
  for (let i = 0; i < 24; i++) {
    const x = azimuth(i, 24),
      y = horizon - 92 - noise(i + 60) * 143;
    if (x < -125 || x > width + 125) continue;
    if (night) {
      if (i === 2) {
        v.oval('#cbffff44', x, 72, 31);
        v.oval('#fff7c4', x, 72, 23);
      }
      for (let j = 0; j < 5; j++) v.oval('#fff9db', x + 26 * j, noise(i * 6 + j) * 134, 1.4);
    } else {
      const r = 12 + noise(i) * 22;
      v.oval('#fffdf0', x, y, r * 2.75, r * 0.42);
      v.oval('#fffdf0', x - r, y - r * 0.4, r * 0.8, r * 0.63);
      v.oval('#fffdf0', x + r * 0.3, y - r * 0.55, r, r * 0.95);
      v.oval('#fffdf0', x + r * 1.4, y - r * 0.3, r * 0.6, r * 0.6);
    }
  }
  if (s.course === 1) return sound(v, p, azimuth);
  if (s.course === 2) return gorge(v, p, azimuth);
  for (let layer = 0; layer < 3; layer++) {
    const count = layer === 2 ? 26 : 16;
    for (let i = 0; i < count; i++) {
      const x = azimuth(i + layer * 0.39, count);
      if (x < -340 || x > width + 340) continue;
      const n = noise(60 * layer + i),
        w = layer === 2 ? 176 : 285;
      const y = horizon - 146 + layer * 62 + n * 82 + v.eye.y * 0.85;
      const base = horizon + 160,
        col = p.hills[layer];
      if (layer === 2) {
        v.oval(col, x, base, w, Math.max(40, base - y));
        continue;
      }
      const a = x - w,
        b = x + w,
        k = y + 42;
      v.poly(col, [a, base, x - w * 0.42, k + 30, x, y, x + w * 0.16, k - 14, b, base]);
      v.poly(night ? '#a0badb' : '#fffbea', [
        x - w * 0.42,
        k + 30,
        x,
        y,
        x + w * 0.16,
        k - 14,
        x + w * 0.27,
        k + 22,
        x + w * 0.09,
        k + 5,
        x + w * 0.04,
        k + 14,
        x - w * 0.12,
        k - 5,
      ]);
      v.poly(night ? '#637eb2' : '#bdddeb', [
        x,
        y,
        x + w * 0.16,
        k - 14,
        x + w * 0.27,
        k + 22,
        x + w * 0.09,
        k + 5,
        x + w * 0.04,
        k + 14,
      ]);
      v.poly('#33297729', [
        x + w * 0.04,
        k + 14,
        x + w * 0.09,
        k + 5,
        x + w * 0.27,
        k + 22,
        b,
        base,
        x + w * 0.38,
        base,
      ]);
    }
  }
  for (let i = 0; !night && i < 5; i++) {
    const x = azimuth(i + 0.088, 5);
    if (x > -50 && x < width + 50)
      balloon(
        v,
        x,
        horizon - 89 - 22 * Math.sin(s.time * 0.5 + i * 2),
        i % 2 ? 15 : 24,
        i % 2 ? '#e23e5c' : '#fc622e',
      );
  }
  c.fillStyle = p.meadow;
  c.fillRect(0, horizon + 90, width, v.base - 90 - horizon);
}
