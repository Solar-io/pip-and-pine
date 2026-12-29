// Glow Grove on the shelf: the cabinet and the order its picture is painted in. The rules live
// in glow-model.ts and the art in glow-art/.
import type { Cabinet } from '../contract';
import { land } from './glow-art/around';
import { eyeshine, hunter, moth, type Mood } from './glow-art/folk';
import { look } from './glow-art/look';
import { print } from './glow-art/print';
import { signs } from './glow-art/signs';
import { gates, glow as lantern, golden, lights, mist, mouths, night, prize, puffs, trail } from './glow-art/stage';
import { glowMap } from './glow-map';
import {
  dazed, depart, exits, groups, HALO, hunters, legacyResult, maze, MAZES, next, PACE, progress, reach, remaining,
  sight, start, tick, TILE, tx, ty, upgrade, valid, wx, wy, type Grove, type Maze,
} from './glow-model';
import { arrows, gleam, gold, mint, type Ink } from './kit';

// The field is a square. The art thinks of it as 520 units; the larger number is only how many
// pixels it gets, so that it stays sharp on a tablet.
const SIDE = 760,
  UNIT = SIDE / 520;

// What a painter reads. A finished save from before the grove grew is shown, never rewritten.
function view(saved: Grove): Grove {
  const s = upgrade(saved);
  if (s.v) return s;
  const { level, lights, moth, shades, hearts, halo, safe, time, fx } = s;
  return { ...start(level, level), lights, moth, shades, hearts, halo, safe, time, fx, stage: hearts ? 'play' : 'lost' };
}
const blooms = (m: Maze) => [...m.cells].flatMap((c, i) => (c === '*' ? [i] : []));
// A glide commits to a full tile before the next steer. Use its destination
// for the trail so a mid-turn forecast never asks for a forbidden reversal.
function route(s: Grove) {
  const m = maze[s.level],
    w = s.moth;
  const pivot = w.left ? next(m, w.tile, w.dir) : w.tile;
  const from = reach(m, pivot, s.time);
  const target = blooms(m).filter((i) => s.lights[i] === '*').sort((a, b) => from[a] - from[b])[0];
  const frames = target === undefined ? Infinity : from[target] * (60 / PACE) + Math.ceil((w.left * 60) / PACE - 1e-8);
  return { pivot, target, reachable: frames < s.halo * 60 - 1e-8 };
}

export const glow: Cabinet<Grove> = {
  id: 'glow',
  name: 'Glow Grove',
  modes: ['solo'],
  minutes: '15–30 min',
  blurb: 'A lantern moth in the midnight hedges.',
  pitch: `Light up ${MAZES} moonlit mazes with tunnels, swapping gates and dark hollows. Outwit four hunters and catch them with golden blooms.`,
  rules: [
    'Swipe anywhere to turn, or use the arrow keys. You glide along a path until a wall; make your next turn a little early to take it at the junction. Slide around corners without lifting.',
    `Gather every spark to finish a maze and unlock the next. There are ${MAZES} mazes in ${groups.length} groves. Your place is kept, and Maze map (shown before you start and on Pause) plays any maze you have unlocked.`,
    'Each maze starts with three hearts. Lose them all and you try that maze again, with a spare heart for each of your first two tries. The hunters also slow a little after each loss, until you move to another maze.',
    `Golden blooms give ${HALO} seconds of light. Hunters turn blue and flee. Catch them in a row for 200, 400, 800, then 1,600 points; a caught hunter waits at home until the light fades.`,
    'Eat a second bloom while the gold ring is still shining to mend a heart. A mint trail shows when you can reach the next one in time.',
    ...hunters.map((h) => `${h.name}: ${h.habit}`),
    ...groups.slice(1).map((g) => `${g.name}: ${g.brings}.`),
  ],
  width: SIDE,
  height: SIDE,
  controls: arrows,
  hint: 'Each hunter has one habit. Learn it.',
  initial: () => start(),
  restart(previous) {
    const done = progress(previous);
    return start(done >= MAZES ? 0 : done, done);
  },
  valid,
  status(saved) {
    const s = view(saved),
      n = remaining(s);
    return `Maze ${s.level + 1}/${MAZES} · ${!n ? 'aglow' : `${n} ${n === 1 ? 'spark' : 'sparks'} left`}`;
  },
  result: (s) => (!s.v ? legacyResult(s) : s.stage === 'done' ? 'Every grove aglow!' : null),
  tick(s, input, dt) {
    if (glow.result(s)) return;
    tick(upgrade(s), input, dt);
  },
  pitStop: (s) => s.stage === 'clear' || s.stage === 'lost',
  depart,
  nextFor: (s) => (s.stage === 'lost' ? 'Try again' : 'Next maze'),
  setup(panel, s, changed) {
    // A finished save from before the grove grew is shown, never rewritten.
    if (!glow.result(s) || s.v) glowMap(panel, upgrade(s), changed);
  },
  surround: {
    key: (s) => s.level,
    paint(c, s, v) {
      c.save();
      c.scale(UNIT, UNIT);
      land(c, maze[s.level], { left: v.left / UNIT, top: v.top / UNIT, right: v.right / UNIT, bottom: v.bottom / UNIT });
      c.restore();
    },
  },
  paint(c, saved) {
    const s = view(saved),
      m = maze[s.level],
      k = look[m.group],
      size = m.n * TILE;
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = still ? 0 : s.time,
      over = s.stage === 'clear' || s.stage === 'done';
    const { pivot, target, reachable } = route(s);
    const x = wx(m, s.moth),
      y = wy(m, s.moth);
    c.save();
    c.scale(SIDE / size, SIDE / size);
    c.textAlign = 'center';
    paper(c, m);
    if (s.halo) golden(c, size, s.halo, still);
    gates(c, m, s.time, still);
    if (reachable && target !== undefined) trail(c, path(s, m, pivot, target), t);
    lights(c, s, m, t, s.halo ? target : undefined);
    for (const [j, g] of s.shades.entries()) {
      c.save();
      c.translate(wx(m, g), wy(m, g));
      c.scale(1.16, 1.16);
      const mood: Mood = over ? 'asleep' : dazed(s, j) ? 'dazed' : s.halo ? (s.halo < 1.6 && !still && Math.floor(s.halo * 7) % 2 ? 'hunt' : 'flee') : timid(s, m, j) ? 'shy' : 'hunt';
      hunter(c, hunters[j].id, mood, Math.abs(g.dir) === 1 ? g.dir : 0, Math.abs(g.dir) > 1 ? Math.sign(g.dir) : 0, t);
      c.restore();
    }
    if (!still) puffs(c, s);
    const lost = s.stage === 'lost';
    if (!lost) lantern(c, x, y, !!s.halo);
    if (s.safe || s.halo) shield(c, x, y, s.halo ? s.halo / HALO : s.safe / 2, s.halo ? gold : mint);
    c.save();
    c.translate(x, y);
    c.scale(1.12, 1.12);
    moth(c, Math.abs(s.moth.dir) === 1 ? s.moth.dir : 0, t, lost ? 0 : 1);
    c.restore();
    mouths(c, m, k);
    const r = sight(s);
    if (r !== null) {
      night(c, k, size, x, y, r * (1 + 0.012 * Math.sin(t * 9)));
      // Blooms and hunters' eyes still show, so the dark is never a blind trap.
      for (const i of blooms(m)) if (s.lights[i] === '*' && Math.hypot(tx(m, i) - x, ty(m, i) - y) > r * 0.8) gleam(c, tx(m, i), ty(m, i), 9 + Math.sin(t * 3 + i), gold);
      for (const [j, g] of s.shades.entries()) if (Math.hypot(wx(m, g) - x, wy(m, g) - y) > r * 0.72) eyeshine(c, hunters[j].id, wx(m, g), wy(m, g));
    }
    if (lost) mist(c, k, size);
    if (s.bonus.life && !over) prize(c, size, s.bonus.points, still ? Math.min(0.8, s.bonus.life) : s.bonus.life, s.bonus.x, s.bonus.y);
    c.restore();
    c.save();
    c.scale(UNIT, UNIT);
    signs(c, s, m, k, target, pivot, reachable);
    c.restore();
  },
};

/** Mossback has turned for home because the moth is close; see `quarry`. */
const timid = (s: Grove, m: Maze, j: number) => hunters[j].id === 'mossback' && reach(m, s.moth.tile, s.time)[s.shades[j].tile] <= 5;
/** Corner points from the moth to a bloom. A tunnel breaks the line, so the near half is drawn. */
function path(s: Grove, m: Maze, pivot: number, target: number) {
  const map = reach(m, target, s.time),
    points = [tx(m, pivot), ty(m, pivot)];
  for (let at = pivot; map[at] > 0; ) {
    const step = exits(m, at, s.time).find((d) => map[next(m, at, d)] < map[at]);
    if (!step || next(m, at, step) !== at + step) break;
    at += step;
    points.push(tx(m, at), ty(m, at));
  }
  return points;
}
function shield(c: Ink, x: number, y: number, part: number, color: string) {
  c.lineCap = 'round';
  for (const [w, ink] of [[7, '#1c102970'], [4, color]] as const) {
    c.beginPath();
    c.arc(x, y, 27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, part));
    c.strokeStyle = ink;
    c.lineWidth = w;
    c.stroke();
  }
}
// Each maze is printed once on its own sheet. No DOM work at module load or in save checks.
const prints = new WeakMap<Ink, { index: number; sheet: HTMLCanvasElement }>();
function paper(c: Ink, m: Maze) {
  const size = m.n * TILE;
  let kept = prints.get(c);
  if (kept?.index !== m.index) {
    if (typeof document === 'undefined') return print(c, m);
    const sheet = kept?.sheet ?? document.createElement('canvas');
    sheet.width = sheet.height = 2 * SIDE;
    const pen = sheet.getContext('2d')!;
    pen.scale((2 * SIDE) / size, (2 * SIDE) / size);
    print(pen, m);
    prints.set(c, (kept = { index: m.index, sheet }));
  }
  c.drawImage(kept.sheet, 0, 0, size, size);
}
