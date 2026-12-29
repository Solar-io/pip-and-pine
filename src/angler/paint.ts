// Tall Water, drawn. Reads the sea and never changes it; the clock moves everything.
import type { Bleed } from '../contract';
import { baits, hunters, hush, stages, starred, type Mood } from './model';
import { boat, burst, flag, hullside, rod, rodTip, tackle, type Pull } from './look/boat';
import { floor, garden, hinterland, lens, pads, sway, water, type Deep, type Weed } from './look/deep';
import { cuts, fish as stampFish, lantern } from './look/fish';
import { cue, cutout, heat, instruments, mark, patience, strain } from './look/gauges';
import { at, clamp, coal, cream, dice, glow, gold, limb, line, oval, red, tau, veil, wash, type Brush } from './look/ink';
import { SHORE, chimney, clouds, far, landmark, millwheel, near, pond, sails, sky } from './look/land';
import { moods, type Inks } from './look/moods';
import { jelly, peril } from './look/perils';
import { admire, girth, star } from './look/prize';
import { bubble, glints, lightning, motes, rain, shafts, surface, swell } from './look/sea';
import { BED, H, WATER, type Angler, type Fish, type Hazard, type Species } from './types';

// --- The cached scene: everything that stands still, on five sheets that slide apart. ---
interface Sheet {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Scene {
  key: string;
  plot: Deep;
  weeds: Weed[];
  back?: Sheet; // sky and open water
  hills?: Sheet;
  bank?: Sheet; // woods, buildings and their reflections
  ridges?: Sheet; // drowned country
  floor?: Sheet;
  lens?: Sheet;
}
const SLACK = 26; // how far a sheet may slide before its edge would show
let scene: Scene | undefined;

function sheet(x: number, y: number, w: number, h: number, scale: number, draw: (c: Brush) => void): Sheet {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  c.translate(-x, -y);
  draw(c);
  return { canvas, x, y, w: canvas.width / scale, h: canvas.height / scale };
}
function stage(s: Angler, m: Inks, kind: Mood, bleed: Bleed): Scene {
  const top = -Math.ceil(bleed.top),
    foot = H + Math.ceil(bleed.bottom),
    side = Math.ceil(bleed.side) + SLACK,
    key = [kind, s.w, top, foot, side].join();
  if (scene?.key === key) return scene;
  // Give the old sheets back at once: phones are slow to collect big canvases.
  for (const old of [scene?.back, scene?.hills, scene?.bank, scene?.ridges, scene?.floor, scene?.lens]) if (old) old.canvas.width = 0;
  const plot: Deep = { a: -side, b: s.w + side, w: s.w, top, foot };
  scene = { key, plot, weeds: garden(plot, m, kind) };
  if (typeof document === 'undefined') return scene;
  const { a } = plot,
    w = plot.b - a;
  scene.back = sheet(a, top, w, foot - top, 1.5, (c) => {
    sky(c, plot, m);
    water(c, plot, m);
  });
  scene.hills = sheet(a, 20, w, SHORE - 16, 1.5, (c) => far(c, plot, m, kind));
  const mirror = sheet(a, top, w, SHORE + 6 - top, 1.5, (c) => {
    sky(c, plot, m);
    far(c, plot, m, kind);
    near(c, plot, m, kind);
  });
  scene.bank = sheet(a, top, w, WATER + 13 - top, 2, (c) => {
    pond(c, plot, m, mirror.canvas, 1.5);
    near(c, plot, m, kind);
  });
  mirror.canvas.width = 0;
  scene.ridges = sheet(a, WATER + 6, w, foot - WATER - 6, 1.25, (c) => hinterland(c, plot, m, kind));
  scene.floor = sheet(a, BED - 110, w, foot - BED + 110, 2, (c) => floor(c, plot, m, kind));
  scene.lens = sheet(a, 260, w, foot - 260, 1, (c) => lens(c, plot, m, kind));
  return scene;
}
const lay = (c: Brush, p: Sheet | undefined, slide = 0) => p?.canvas.width && c.drawImage(p.canvas, p.x + slide, p.y, p.w, p.h);

// --- Turning round takes a moment. This remembers only what was last drawn. ---
interface Glance {
  clock: number;
  boat: number;
  angle: number;
  heads: Map<number, number>;
}
const glances = new WeakMap<Angler, Glance>();
function glance(s: Angler) {
  let g = glances.get(s);
  if (!g) glances.set(s, (g = { clock: s.clock, boat: s.face, angle: 0, heads: new Map() }));
  const dt = clamp(s.clock - g.clock, 0, 0.1);
  g.clock = s.clock;
  const ease = (from: number, to: number, pace: number) => (Math.abs(to - from) <= pace * dt ? to : from + Math.sign(to - from) * pace * dt);
  g.boat = ease(g.boat, s.face, 9);
  return {
    g,
    dt,
    head(id: number, dir: number) {
      const to = ease(g.heads.get(id) ?? dir, dir, 8);
      g.heads.set(id, to);
      // Never edge-on for long: a paper fish has no thickness.
      return Math.abs(to) < 0.16 ? 0.16 * (dir || 1) : to;
    },
  };
}
// How tall the picture stands on the page. Asked twice a second: asking makes the page lay itself out.
let measured = { of: null as HTMLCanvasElement | null, tall: H, asked: 0 };
function shown(canvas: HTMLCanvasElement) {
  if (measured.of !== canvas || ++measured.asked > 30 || !measured.tall) measured = { of: canvas, tall: canvas?.clientHeight || 0, asked: 0 };
  return measured.tall || (typeof innerHeight === 'number' ? innerHeight : H);
}
const drawnFirst: Record<Species, number> = { oldtom: 0, pike: 1, koi: 2, lanternfish: 3, perch: 4, darter: 5, minnow: 6 };

export function paintAngler(ctx: CanvasRenderingContext2D, s: Angler, bleed: Bleed = { side: 0, top: 0, bottom: 0 }): void {
  const c = ctx,
    kind = stages[s.stage - 1]?.mood ?? 'dawn',
    m = moods[kind],
    calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
    t = calm ? 0 : s.clock,
    { plot: p, weeds, ...sheets } = stage(s, m, kind, bleed),
    { w } = s,
    // CSS pixels per unit, so that lettering keeps its size on every screen.
    px = clamp(shown(c.canvas) / (H + bleed.top + bleed.bottom), 0.42, 1.2),
    u = clamp(1 / px, 0.95, 2),
    slide = clamp(s.boat / w) - 0.5,
    gone = clamp(1 - s.left / Math.max(1, s.day)),
    y = swell(m, t),
    { g, dt, head } = glance(s);
  c.save();
  c.translate(bleed.side, 0);

  // Sky, then whatever hangs in it.
  if (sheets.back) lay(c, sheets.back);
  else {
    sky(c, p, m);
    water(c, p, m);
  }
  const sunX = w * m.sunX + slide * -4,
    sunRest = kind === 'dawn' ? 124 - gone * 46 : kind === 'night' ? 64 + gone * 40 : kind === 'storm' ? 116 + gone * 20 : 84 + gone * 58,
    // In a wide view the instruments fill the top of the sky, so the sun keeps below them.
    sunY = u > 1.3 ? Math.max(sunRest, 107 + gone * 34) : sunRest;
  c.save();
  c.beginPath();
  c.rect(p.a, p.top, p.b - p.a, SHORE + 4 - p.top);
  c.clip();
  celestial(c, m, sunX, sunY, kind);
  clouds(c, p, m, kind, t);
  if (kind === 'storm' && !calm) lightning(c, p, t);
  c.restore();
  lay(c, sheets.hills, slide * -9);
  lay(c, sheets.bank, slide * -20);
  livelyBank(c, kind, landmark(kind, w), slide * -20, t, w, p.top);
  glints(c, p, m, t, sunX);
  // The evening comes on as the daylight runs out.
  if (gone > 0.4 && kind !== 'night') {
    c.fillStyle = '#231238' + veil(((gone - 0.4) / 0.6) ** 2 * 0.3);
    c.fillRect(p.a, p.top, p.b - p.a, WATER + 13 - p.top);
  }
  if (kind === 'storm') rain(c, p, t, y);

  // The boat rides the swell, and its skipper watches the line.
  // At the edges the hull stays on screen and the rod leans out to where the hook hangs.
  const bx = hullAt(s.boat, w);
  const reeled = s.hook.y <= WATER + 1 && !s.held && !s.junk,
    by = y(bx) + 1,
    tilt = clamp((y(bx + 34) - y(bx - 34)) / 68, -0.2, 0.2) + (calm ? 0 : clamp(s.wake / 4000) * s.face * -1),
    fighter = !!s.held && !baits.includes(s.held.kind),
    sour = s.notes.some((n) => !n.good && n.t > 0.35),
    glad = !!s.prize || s.notes.some((n) => n.good && n.text[0] === '+'),
    pull: Pull = {
      turn: Math.abs(g.boat) < 0.12 ? 0.12 * s.face : g.boat,
      load: s.held ? clamp((fighter ? 0.34 : 0.14) + s.tension * 0.8 + (s.surge ? 0.16 : 0)) : s.junk ? 0.4 : 0.03,
      dx: reeled ? 0 : s.hook.x - bx,
      dy: reeled ? 60 : s.hook.y - by + 98,
      reel: -s.hook.y / 17,
      face: sour ? 'shock' : s.surge || s.tension > 0.5 ? 'strain' : glad ? 'joy' : 'calm',
      t,
      night: kind === 'night' ? 1 : kind === 'storm' ? 0.85 : clamp((gone - 0.6) * 2),
    };
  c.save();
  c.beginPath();
  c.rect(p.a, p.top, p.b - p.a, WATER + 12 - p.top);
  c.clip();
  at(c, bx, by, tilt, 1, () => {
    boat(c, pull);
    hullside(c);
    rod(c, pull);
  });
  c.restore();
  surface(c, p, m, t);
  // The part of the hull below the glass, and a little foam where it cuts.
  c.fillStyle = m.water[4] + '70';
  c.beginPath();
  c.moveTo(bx - 56, by + 4);
  c.bezierCurveTo(bx - 40, by + 19, bx + 40, by + 19, bx + 56, by + 4);
  c.fill();
  const speed = clamp(s.wake / 260);
  for (let i = 0; i < 4; i++) {
    const r = 12 + i * 9 + speed * 16;
    c.fillStyle = m.crest + veil(0.8 - i * 0.16);
    for (const d of [-1, 1]) {
      const fx = bx + d * (57 + i * 11 * (0.5 + speed)) + Math.sin(t * 3 + i) * 2;
      c.beginPath();
      c.ellipse(fx, y(fx) - 0.4, r * 0.6 * (d === s.face ? 0.7 : 1 + speed), 1.8 + speed * 1.4 - i * 0.2, 0, 0, tau);
      c.fill();
    }
  }

  // Under the glass.
  if (kind === 'dawn' || kind === 'reeds') pads(c, w, m, t, y);
  if (sheets.ridges) lay(c, sheets.ridges, slide * -8);
  shafts(c, p, m, t, (kind === 'night' ? 0.55 : kind === 'storm' ? 0.5 : 1) * (1 - gone * 0.45));
  motes(c, p, m, kind, t);
  if (s.quiet > 0) spooked(c, p, s, m, t, u, y);
  lay(c, sheets.floor, slide * -16);
  for (const weed of weeds) sway(c, { ...weed, x: weed.x + slide * -16 }, t, kind === 'storm' ? 1.9 : 1);
  // The nearest reeds frame the scene but never hide what swims at its edge.
  lay(c, sheets.lens, slide * -46);

  const small = 1 + (u - 0.95) * 0.34,
    big = 1 + (u - 0.95) * 0.12,
    bait = !!s.held && baits.includes(s.held.kind) && s.hook.y > WATER + 30 && s.fish.some((f) => hunters.includes(f.kind)),
    tempted = (f: Fish) => bait && !f.mood && hunters.includes(f.kind) && Math.abs(f.x - s.hook.x) < 150 && Math.abs(f.y - s.hook.y) < 70,
    marks: [number, number, string][] = [];
  let hunted = false;
  const danger = (h: Hazard) => {
    if (h.id === s.junk) return;
    if (h.kind === 'jelly') at(c, h.x, h.y, 0, small * 0.94, () => jelly(c, t + h.id * 1.7, s.stall));
    else if (h.kind === 'shark') {
      const dx = s.hook.x - h.x,
        roused = !!s.held && s.hook.y > WATER + 50 && Math.abs(dx) < 150,
        near = roused ? clamp(1 - Math.hypot(dx, s.hook.y - h.y) / 210) : 0;
      if (roused) {
        glow(c, h.x, h.y, 120, red + veil(0.16 + near * 0.3));
        streaks(c, h.x - h.dir * 108, h.y, -h.dir, '#ffd0bd', t);
        marks.push([h.x - h.dir * 22, h.y - 62, red]);
      }
      at(c, h.x, h.y + Math.sin(t * 0.9 + h.id) * 3, h.dir * Math.sin(t * 0.9 + h.id + 1) * 0.03, head(h.id, h.dir) * big, () => peril(c, 'shark', t * (roused ? 1.9 : 0.8) + h.id * 0.3, roused), big);
    } else if (h.kind === 'crab') {
      const alarmed = s.hook.y > BED - 90 && Math.abs(s.hook.x - h.x) < 60;
      at(c, h.x, BED + 3, 0, small, () => peril(c, 'crab', t * (alarmed ? 2.2 : 0.9) + h.id * 0.3));
      if (alarmed) marks.push([h.x, BED - 66, red]);
    } else if (h.kind === 'snag') {
      if (s.hook.y > BED - 90 && Math.abs(s.hook.x - h.x) < 50) marks.push([h.x, BED - 72, red]);
      at(c, h.x, BED + 6, 0, small * (h.id % 2 ? 1 : -1), () => peril(c, 'snag', 0), small);
    } else at(c, h.x, h.y + Math.sin(t * 0.8 + h.id) * 4, Math.sin(t * 0.5 + h.id) * 0.5, small * h.dir, () => peril(c, h.kind as 'boot' | 'can', 0), small);
  };
  const wary = s.held || s.junk || s.rig ? 0 : 1;
  const swim = (f: Fish) => {
    const cut = cuts[f.kind],
      hungry = tempted(f),
      size = (cut.mouth > 40 ? big : small) * girth(f.kind, f.weight),
      dx = s.hook.x - f.x,
      dist = Math.hypot(dx, s.hook.y - f.y),
      // A school swims loosely, not in file.
      fy = f.y + Math.sin(t * 1.3 + f.id * 1.9) * 2.2 + (f.school ? [-7, 5, 0, -3, 8][f.id % 5] : 0),
      dir = head(f.id, f.dir),
      pace = f.mood ? 2.6 : hungry ? 2.1 : 1;
    if (hungry) {
      hunted = true;
      // The big one turns, and the water round it goes dark.
      const loom = clamp(1.15 - dist / 170);
      glow(c, f.x, fy, 90 + loom * 60, '#03121c' + veil(0.3 + loom * 0.4));
      streaks(c, f.x - f.dir * (cut.mouth > 40 ? 104 : 62), fy, -f.dir, cream, t);
      marks.push([f.x - f.dir * 10, fy - (f.kind === 'oldtom' ? 84 : 46), gold]);
    } else if (f.mood) streaks(c, f.x - f.dir * 34, fy, -f.dir, m.crest, t);
    at(c, f.x, fy, Math.sin(t * 0.8 + f.id) * 0.05 * f.dir, dir * size * (hungry ? 1.1 : 1), () => stampFish(c, f.kind, t * cut.beat * pace + f.id * 0.37, ''), size * (hungry ? 1.1 : 1));
    if (f.kind === 'lanternfish') lantern(c, f.x + dir * 34 * size, fy - 24 * size, t + f.id);
    if (f.kind === 'koi' || f.kind === 'oldtom') twinkle(c, f.x + dir * 6, fy - 12, t + f.id * 0.7);
    // Heavy enough for the trophy wall.
    if (starred(s, f)) star(c, f.x - dir * 6 * size, fy + (cut.box[1] - 6) * size * (hungry ? 1.1 : 1), 6.5 * small);
    // Shy kinds want stillness: show how much of it they have had.
    const patient = f.kind === 'perch' ? 0.6 : f.kind === 'koi' ? 1.8 : 0;
    if (wary && patient && !f.mood && s.still > 0.05 && Math.abs(dx) < 62 && Math.abs(s.hook.y - f.y) < 30 && dx * f.dir > -6) patience(c, s.hook.x, s.hook.y - 2, 25 * small, s.still / patient);
  };
  // The big ones behind, and whatever can cost a hook in front of the fish it swims among.
  const shoal = [...s.fish].sort((a, b) => drawnFirst[a.kind] - drawnFirst[b.kind] || a.id - b.id),
    giants = shoal.filter((f) => drawnFirst[f.kind] < 2).length;
  for (const h of s.hazards) if (h.kind === 'snag') danger(h);
  for (const f of shoal.slice(0, giants)) swim(f);
  for (const h of s.hazards) if (h.kind === 'shark') danger(h);
  for (const f of shoal.slice(giants)) swim(f);
  for (const h of s.hazards) if (h.kind !== 'snag' && h.kind !== 'shark') danger(h);
  if (g.heads.size > 260) g.heads.clear();
  if (s.prize) admire(c, s, u, t, calm);

  // The line, taut or idle, and what is on it.
  if (!s.rig) tackling(c, s, g, dt, pull, by, tilt, reeled, small, big, t, m, calm, bait, u);
  if (s.held && !reeled) {
    const note = fighter || bait ? cue(s, bait, hunted) : null;
    if (note) {
      // Beside a fish that hangs or dives; clear below one that lies along the water.
      const flat = bait || s.fight === 'run' || s.fight === 'still',
        bulk = cuts[s.held.kind].mouth > 40,
        off = 66 * u + (bulk ? 50 : 26),
        lie = s.fight === 'run' ? -s.run : s.hook.x < s.boat ? 1 : -1,
        drop = 30 * u + (bulk ? 46 : 24),
        under = s.hook.y + drop < H - 34 * u,
        gx = clamp(flat ? s.hook.x + lie * (under ? 20 : 62 * u) : s.hook.x + (s.hook.x < w / 2 ? off : -off), 58 * u, w - 58 * u),
        gy = clamp(flat ? s.hook.y + (under ? drop : -drop) : s.hook.y + 4, WATER + 44 * u, H - 34 * u);
      strain(c, gx, gy, u, s.tension, note, fighter, calm ? 0 : t);
    }
  }
  for (const [mx, my, ink] of marks) mark(c, clamp(mx, 14, w - 14), my + (calm ? 0 : Math.sin(t * 7) * 3), 9.5 * u, ink, '!');

  let tier = 0;
  for (const n of s.notes) {
    const age = clamp((1.4 - n.t) / 1.4),
      size = (n.good ? (n.text[0] === '+' ? 25 : 18) : 19) * u * (age < 0.1 ? 0.7 + age * 3 : 1);
    c.globalAlpha = clamp(n.t * 2.6);
    c.textBaseline = 'alphabetic';
    c.font = `900 ${size}px system-ui, sans-serif`;
    const half = c.measureText(n.text).width / 2 + 8,
      // Pay is counted over the stern, never over the skipper's face.
      aboard = n.y <= WATER - 20 && n.x === clamp(n.x, s.boat - 60, s.boat + 60),
      nx = aboard ? n.x - s.face * (62 + half * 0.4) : n.x,
      ny = aboard ? WATER - 32 - age * 10 - 25 * u * tier++ : n.y - 24 - age * 34;
    cutout(c, n.text, clamp(nx, Math.min(half, w / 2), Math.max(w - half, w / 2)), Math.max(96 * Math.min(u, 1.2), ny), size, n.good ? '#ffe07a' : '#ffe9dc', 'center', n.good ? coal : '#8f2014');
  }
  c.globalAlpha = 1;
  const lesson = firstCatch(s, typeof navigator === 'object' && navigator.maxTouchPoints > 0);
  // Low in the water, under the line's reach, where it hides no fish worth having.
  lesson?.forEach((text, i) => cutout(c, text, w / 2, BED - 90 + i * 24 * u, Math.min(17 * u, (w - 16) / 14), '#ffe07a', 'center'));
  // On the quay the shop tells the story instead.
  if (s.phase !== 'shop') instruments(c, s, u, 92 / px, kind === 'night');
  c.restore();
}

function celestial(c: Brush, m: Inks, x: number, y: number, kind: Mood) {
  if (m.moon) {
    glow(c, x, y, 150, m.halo + '66');
    oval(c, m.halo + '40', x, y, 40);
    oval(c, m.halo + '55', x, y, 33);
    oval(c, m.sun, x, y, 26);
    for (const [dx, dy, r] of [[-9, -7, 5], [8, 6, 7], [-6, 11, 3.4], [11, -9, 3], [1, -15, 2.2]]) oval(c, '#dccfa6', x + dx, y + dy, r);
    return;
  }
  const r = kind === 'reeds' ? 32 : kind === 'storm' ? 19 : 25;
  glow(c, x, y, 190, m.halo + (kind === 'storm' ? '70' : 'c8'));
  glow(c, x, y, 78, m.sun + 'c0');
  oval(c, m.sun + '48', x, y, r + 8);
  oval(c, m.sun, x, y, r);
}
/** The parts of each bank that move. */
function livelyBank(c: Brush, kind: Mood, { x, y }: { x: number; y: number }, slide: number, t: number, w: number, top: number) {
  c.save();
  c.translate(slide, 0);
  if (kind === 'dawn') {
    millwheel(c, x, y, t);
    chimney(c, x + 27, y - 68, t, '#fff6e0');
  } else if (kind === 'reeds') sails(c, x, y, t);
  else if (kind === 'night') chimney(c, x, y, t, '#bfe0d6');
  else if (kind === 'day') {
    chimney(c, x + 35, y - 32, t, '#fffaea');
    const roll = dice(5);
    for (let i = 0; i < 5; i++) {
      const gx = (roll() * w + t * (9 + roll() * 6)) % (w + 80) - 40,
        gy = 74 + roll() * 46 + Math.sin(t * 0.9 + i) * 5,
        f = Math.sin(t * 5 + i * 2) * 3.4,
        r = 5 + roll() * 3;
      for (const d of [-1, 1]) limb(c, '#fffdf2', gx, gy, gx + d * r * 0.6, gy - 4 + f * 0.4, gx + d * r * 1.7, gy + f, 2.6, 0.2);
    }
  } else if (kind === 'storm') {
    // The lamp sweeps: a wedge that narrows as it turns to and from us.
    const a = t * 0.7,
      reach = Math.cos(a) * 330,
      g = c.createLinearGradient(x, 0, x + reach, 0);
    g.addColorStop(0, '#fff0b0a0');
    g.addColorStop(1, '#fff0b000');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x, y - 2);
    c.lineTo(x + reach, Math.max(top, y - 26));
    c.lineTo(x + reach, y + 32);
    c.lineTo(x, y + 2);
    c.fill();
    glow(c, x, y, 20 + 12 * Math.abs(Math.sin(a)), '#fff3b8c0'.slice(0, 7) + 'c0');
  } else {
    // Paper lanterns along the eaves.
    for (let i = 0; i < 5; i++) {
      const lx = x - 26 + i * 13,
        ly = y + 2 + Math.sin((i / 4) * Math.PI) * 5 + Math.sin(t * 1.4 + i) * 0.8;
      glow(c, lx, ly, 13, '#ffd56a' + veil(0.5 + 0.2 * Math.sin(t * 2 + i)));
      oval(c, i % 2 ? '#ffe08a' : '#ff7a4d', lx, ly, 3, 3.6);
    }
  }
  c.restore();
}
/** Half a hull: the boat is never drawn nearer a side than this. */
export const hullAt = (boat: number, w: number) => clamp(boat, 76, w - 76);
/** What to do next: up to the first fish aboard, then when one kind stops paying. */
export function firstCatch(s: Angler, touch: boolean): string[] | null {
  if (s.stage !== 1 || s.phase !== 'fishing') return null;
  if (s.score) {
    const stale = !s.held && s.takings < s.goal && Object.values(s.sold).some((n) => n! >= 3);
    return stale ? ['The same fish sells for less:', 'try a different kind'] : null;
  }
  if (s.held) return touch ? ['Got one! Rest a thumb', 'to reel it up'] : ['Got one!', 'Hold ↑ to reel it up'];
  if (s.junk) return ['Junk! Reel it up'];
  if (s.hook.y <= WATER + 10) return [touch ? 'Drag down to drop the hook' : 'Hold ↓ to drop the hook'];
  return ['Put the hook just ahead', 'of a fish’s nose, and wait'];
}
/** Water still unsettled by the last catch: nothing bites until it clears. */
function spooked(c: Brush, p: Deep, s: Angler, m: Inks, t: number, u: number, y: (x: number) => number) {
  const r = hush(s),
    k = clamp(s.quiet / 3),
    x = s.quietX;
  const g = c.createLinearGradient(x - r, 0, x + r, 0);
  g.addColorStop(0, m.crest + '00');
  g.addColorStop(0.16, m.crest + veil(0.15 * k));
  g.addColorStop(0.84, m.crest + veil(0.15 * k));
  g.addColorStop(1, m.crest + '00');
  c.fillStyle = g;
  c.fillRect(x - r, WATER + 14, 2 * r, p.foot - WATER - 14);
  for (let i = 0; i < 4; i++) {
    const v = (t * 0.5 + i / 4) % 1;
    c.strokeStyle = m.crest + veil((1 - v) * 0.62 * k);
    c.lineWidth = 2.2 * (1 - v) + 0.5;
    c.beginPath();
    c.ellipse(x, WATER + 34 + v * 76, r * (0.3 + v * 0.66), 7 + v * 7, 0, 0.12, Math.PI - 0.12);
    c.stroke();
  }
  const roll = dice(s.w);
  for (let i = 0; i < 16; i++) {
    const v = (t * (0.34 + roll() * 0.2) + roll()) % 1;
    bubble(c, x + roll(-0.8, 0.8) * r, y(x) + 14 + (1 - v) * 170, 1.6 + roll() * 3.4, m, k * Math.sin(v * Math.PI));
  }
  if (s.prize) return;
  c.globalAlpha = k * 0.95;
  cutout(c, 'Spooked', x, WATER + 62 * Math.min(u, 1.5), 13 * u, m.crest, 'center');
  c.globalAlpha = 1;
}
function streaks(c: Brush, x: number, y: number, dir: number, ink: string, t: number) {
  for (let i = 0; i < 3; i++) {
    const v = (t * 2.6 + i * 0.37) % 1,
      sy = y + (i - 1) * 10;
    line(c, ink + veil(0.7 * (1 - v)), 2, x + dir * v * 18, sy, x + dir * (v * 18 + 20), sy);
  }
}
function twinkle(c: Brush, x: number, y: number, t: number) {
  const v = (t * 0.6) % 1;
  if (v > 0.4) return;
  const r = Math.sin((v / 0.4) * Math.PI) * 8,
    dx = ((Math.floor(t * 0.6) * 13) % 30) - 15;
  for (const [a, b] of [[r, 1.3], [1.3, r]]) {
    c.fillStyle = '#fff6c8';
    c.beginPath();
    c.moveTo(x + dx - a, y);
    c.lineTo(x + dx, y - b);
    c.lineTo(x + dx + a, y);
    c.lineTo(x + dx, y + b);
    c.fill();
  }
}

function tackling(c: Brush, s: Angler, g: Glance, dt: number, pull: Pull, by: number, tilt: number, reeled: boolean, small: number, big: number, t: number, m: Inks, calm: boolean, bait: boolean, u: number) {
  const [rx, ry] = rodTip(pull),
    cos = Math.cos(tilt),
    sin = Math.sin(tilt),
    tx = hullAt(s.boat, s.w) + rx * cos - ry * sin,
    ty = by + rx * sin + ry * cos;
  if (reeled) {
    // Stowed: the hook swings from the tip.
    const sway = Math.sin(t * 1.5) * 4;
    lineOut(c, tx, ty, tx + sway, ty + 34, 0, 0, t);
    tackle(c, tx + sway - 1, ty + 46, small * 0.86, false, t, false);
    return;
  }
  const { x, y } = s.hook,
    held = s.held;
  if (!held) {
    lineOut(c, tx, ty, x, y - 14 * small, 0, s.junk ? 0 : 5, t);
    if (s.junk) {
      const h = s.hazards.find((h) => h.id === s.junk);
      if (h) at(c, x + 3, y + 18, 0.3 + Math.sin(t * 2) * 0.12, small, () => peril(c, h.kind as 'boot' | 'can', 0));
    }
    tackle(c, x, y, small, !!s.junk, t, s.stall > 0);
  } else {
    // Which way its nose points is the whole story of the fight.
    const cut = cuts[held.kind],
      up = Math.atan2(ty - y, tx - x),
      f = s.fight,
      size = (cut.mouth > 40 ? big : small) * girth(held.kind, held.weight),
      fighter = !baits.includes(held.kind),
      aim =
        f === 'run' ? (s.run > 0 ? 0.12 : Math.PI - 0.12)
        : f === 'dive' ? Math.PI / 2 - 0.16 * (x < s.boat ? -1 : 1)
        : f === 'bolt' ? (x < s.boat ? Math.PI * 0.72 : Math.PI * 0.28)
        : f === 'still' ? (x < s.boat ? Math.PI : 0)
        : fighter ? up
        : x < s.boat - 4 ? Math.PI + 0.35 : -0.35,
      turn = Math.atan2(Math.sin(aim - g.angle), Math.cos(aim - g.angle));
    g.angle += dt ? turn * Math.min(1, dt * 11) : turn;
    const a = g.angle,
      wild = f === 'run' || f === 'bolt' ? 3.4 : f === 'dive' ? 2.6 : f === 'still' ? 0 : fighter ? 1.7 : 1.3,
      shiver = f === 'still' && !calm ? Math.sin(t * 60) * 1.5 : 0,
      thrash = f === 'still' || calm ? 0 : Math.sin(t * (6 + wild * 2.4)) * (fighter ? 0.13 : 0.1),
      flip = Math.cos(a) < 0 ? -1 : 1;
    if (f === 'run' || f === 'bolt' || f === 'dive') {
      const r = cut.mouth > 40 ? 17 : 13,
        nose = f === 'run' ? 26 : 22;
      flag(c, f === 'run' ? '#ffd25a' : '#ff8a5c', x + Math.cos(a) * nose, y + Math.sin(a) * nose, r * u ** 0.6, a, 3, t);
      for (let i = 0; i < 9; i++) {
        const v = (t * 1.9 + i / 9) % 1,
          back = cut.mouth * (0.8 + v * 2.6);
        bubble(c, x - Math.cos(a) * back + Math.sin(i * 9) * 15, y - Math.sin(a) * back + Math.cos(i * 5) * 15 - v * 13, 2 + (i % 3) * 1.6, m, 1 - v);
      }
    }
    if (f === 'still') {
      // Everything stops. A closing ring says something is about to happen.
      const v = clamp(1 - s.pause / 0.65);
      c.strokeStyle = cream + veil(0.35 + v * 0.6);
      c.lineWidth = 2 + v * 2.4;
      c.beginPath();
      c.arc(x - Math.cos(a) * cut.mouth * 0.8, y, (1.9 - v * 0.8) * (cut.mouth + 14), 0, tau);
      c.stroke();
    }
    if (f === 'bolt')
      for (const [k, ink] of [[1, '#ff5635d8'], [0.78, '#ffc94fd8']] as const)
        burst(c, x - Math.cos(a) * 14, y - Math.sin(a) * 14, (cut.mouth * 1.35 + 14 + (calm ? 0 : Math.sin(t * 26) * 5)) * k, ink, 11);
    if (bait)
      for (let i = 0; i < 2; i++) {
        // A small live fish sends rings out through the dark.
        const v = (t * 0.75 + i / 2) % 1;
        c.strokeStyle = '#c4fff0' + veil((1 - v) * 0.6);
        c.lineWidth = 2;
        c.beginPath();
        c.arc(x, y, 20 + v * 44, 0, tau);
        c.stroke();
      }
    lineOut(c, tx, ty, x, y, s.tension, s.surge || s.tension > 0.12 ? 0 : 6, calm ? 0 : t);
    at(c, x + shiver, y, a + thrash, size, () => {
      c.translate(-cut.mouth, 0);
      stampFish(c, held.kind, t * cut.beat * wild);
      if (held.kind === 'lanternfish') lantern(c, 34, -24, t);
    }, size * flip);
    oval(c, coal, x, y, 4.4);
    oval(c, '#fffbe6', x, y, 2.6);
  }
  // A dimple where the line goes in.
  const v = (WATER - ty) / Math.max(1, y - ty),
    ex = tx + (x - tx) * v;
  c.strokeStyle = m.crest;
  c.lineWidth = 1.4;
  for (let i = 0; i < 2; i++) {
    const r = (t * (0.7 + s.tension) + i / 2) % 1;
    c.globalAlpha = 1 - r;
    c.beginPath();
    c.ellipse(ex, WATER + 1, 3 + r * 13, 1 + r * 2.4, 0, 0, tau);
    c.stroke();
  }
  c.globalAlpha = 1;
}
/** The line wears its strain: pale when idle, green to red as it tightens. */
function lineOut(c: Brush, x0: number, y0: number, x1: number, y1: number, load: number, slack: number, t: number) {
  const hum = load > 0.35 && t ? Math.sin(t * 74) * (load - 0.3) * 4.4 : 0,
    mx = (x0 + x1) / 2 + slack + hum,
    my = (y0 + y1) / 2 + slack;
  c.lineCap = 'round';
  for (const [ink, w] of [[coal + 'b0', 3.8 + load * 2], [load > 0.02 ? heat(load) : '#fff8e2', 1.7 + load * 1.7]] as const) {
    c.strokeStyle = ink;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo(mx, my, x1, y1);
    c.stroke();
  }
}
