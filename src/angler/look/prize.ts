// A catch being admired: what it was, what it weighed, and a proper fuss over a record.
import { admired, pounds, species, whopper } from '../model';
import { WATER, type Angler, type Species } from '../types';
import { cuts, fish, lantern } from './fish';
import { cutout } from './gauges';
import { at, clamp, coal, cream, glow, gold, poly, tau, veil, type Brush } from './ink';

/** How large a fish of this weight is drawn. Heavy ones are drawn heavier than life, to be spotted. */
export function girth(kind: Species, weight: number) {
  const m = weight / (species[kind].heft * 1.15);
  return m ** (m < 1 ? 0.25 : cuts[kind].mouth > 40 ? 0.3 : 0.45);
}
export function star(c: Brush, x: number, y: number, r: number, ink = gold) {
  for (const [col, size] of [[coal, r + 2.6], [ink, r]] as const) {
    const points: number[] = [];
    for (let i = 0; i < 10; i++) {
      const a = -tau / 4 + (i * tau) / 10,
        d = i % 2 ? size * 0.5 : size;
      points.push(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    poly(c, col, ...points);
  }
}
/**
 * Hung just under the boat, where the water is still too stirred up for a bite. A plain catch
 * gets one line; a whopper is shown off, and a record gets the sunburst.
 */
export function admire(c: Brush, s: Angler, u: number, t: number, still: boolean) {
  const p = s.prize!,
    { name } = species[p.kind],
    record = p.weight > p.was,
    grand = record || whopper(p.kind, p.weight),
    age = admired(p) - p.t,
    fade = clamp(p.t / 0.35);
  c.save();
  c.globalAlpha = fade;
  c.textBaseline = 'alphabetic';
  if (!grand) {
    const half = Math.min(70 * u, s.w / 2);
    cutout(c, `${name}, ${pounds(p.weight)}`, clamp(s.quietX, half, s.w - half), WATER + 36 * Math.min(u, 1.5), 14.5 * u, cream, 'center');
    c.restore();
    return;
  }
  const cut = cuts[p.kind],
    [l, top, r, b] = cut.box,
    wide = s.w / u > 480,
    reach = (wide ? 96 : 74) * u,
    // The biggest still have to fit a narrow screen.
    size = Math.min((p.kind === 'oldtom' ? 1 : 1.25) * girth(p.kind, p.weight) * Math.min(u, 1.35), (wide ? 210 * u : s.w * 0.62) / (r - l)),
    pop = still ? 1 : 0.55 + 0.45 * (1 - (1 - clamp(age / 0.24)) ** 3),
    long = (r - l) * size,
    // Side by side where there is room; one above the other on a phone held upright.
    span = wide ? long + 150 * u : Math.max(long, 150 * u),
    x = clamp(s.quietX, span / 2 + 8, Math.max(s.w - span / 2 - 8, s.w / 2)),
    fx = wide ? x - span / 2 + long / 2 : x,
    fy = WATER + (wide ? 58 : 62) * Math.min(u, 1.7) + (p.kind === 'oldtom' ? 14 : 0),
    title = record ? (p.was ? 'New record!' : `First ${name}!`) : 'Whopper!';
  c.save();
  c.beginPath();
  c.rect(0, WATER + 9, s.w, 600);
  c.clip();
  glow(c, fx, fy, reach * 1.25, '#03121c' + veil(0.55));
  if (record) {
    const turn = still ? 0 : t * 0.22;
    for (let i = 0; i < 14; i++) {
      const a = (i * tau) / 14 + turn,
        far = reach * (i % 2 ? 1 : 1.28) * pop;
      poly(c, (i % 2 ? '#ffe9a8' : gold) + veil(0.62), fx, fy, fx + Math.cos(a - 0.11) * far, fy + Math.sin(a - 0.11) * far, fx + Math.cos(a + 0.11) * far, fy + Math.sin(a + 0.11) * far);
    }
    glow(c, fx, fy, reach * 0.8, '#ffd25a' + veil(0.5));
  }
  c.restore();
  const wag = still ? 0 : Math.sin(t * 9) * 0.05;
  at(c, fx, fy, -0.08 + wag, size * pop, () => {
    c.translate(-(l + r) / 2, -(top + b) / 2);
    fish(c, p.kind, t * cut.beat * 1.4);
    if (p.kind === 'lanternfish') lantern(c, 34, -24, t);
  });
  const tx = wide ? fx + long / 2 + 12 * u : x,
    ty = wide ? fy - 2 * u : fy + Math.max(38 * u, ((b - top) / 2) * size + 20 * u),
    side = wide ? 'left' : 'center';
  cutout(c, title, tx, ty, 23 * u * (0.8 + 0.2 * pop), '#ffe07a', side);
  cutout(c, pounds(p.weight), tx, ty + 24 * u, 19 * u, cream, side);
  if (record && p.was) cutout(c, `was ${pounds(p.was)}`, tx, ty + 42 * u, 13.5 * u, '#c9e4d6', side);
  c.restore();
}
