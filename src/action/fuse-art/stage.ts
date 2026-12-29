// One frame of Fuse Run, from the ground up. The yard is a sheet, everything that moves is a
// stamp, and nothing here ever writes to the game.
import {
  AIR,
  HOLD,
  gearOf,
  marked,
  occupied,
  players,
  prizesOn,
  rays,
  sides,
  stampOn,
  warning,
  yardOf,
  type Charge,
  type Kind,
  type Yard,
} from '../fuse-model';
import { impacts, still } from '../arcade-ink';
import { wx, wy, x, y } from '../grid';
import { box, clamp, gleam, gold, ivory, oval, type Ink } from '../kit';
import { facet, look, team } from './look';
import { walkOn } from './folk';
import { lanes, note, opened, satchel, scoreboard, shout, verdict, whoIs } from './signs';
import { fire, firepot, prize, puff, rollDust, splinters, stripe, threat, threatDot, throwArc, token } from './things';
import { crateAt, regrowing, yard } from './yard';

/** Where to draw a pot: between tiles while it rolls, and up in the air when thrown. */
export function potPoint(b: Charge): [number, number] {
  if (b.air) {
    const k = 1 - b.air / AIR;
    return [x(b.from!) + (x(b.tile) - x(b.from!)) * k, y(b.from!) + (y(b.tile) - y(b.from!)) * k - 34 * Math.sin(k * Math.PI)];
  }
  if (!b.slide) return [x(b.tile), y(b.tile)];
  return [x(b.tile) + (x(b.tile + b.slide) - x(b.tile)) * b.roll!, y(b.tile) + (y(b.tile + b.slide) - y(b.tile)) * b.roll!];
}
/** The last half minute comes on with the evening. */
export const dusky = (s: Yard) => s.spare <= 32;

// --- What has just happened -----------------------------------------------------------------------
// The rules keep no record of a crate breaking or a prize being taken. The picture notices the
// difference from the frame before, for as long as this page is open.
type Event = { at: number; x: number; y: number; tile: number } & ({ is: 'crate' } | { is: 'out'; n: number } | { is: 'got'; kind: Kind; n: number });
type Memory = { at: number; match: number; yard: string; spots: ([number, number] | null)[]; had: number[][]; events: Event[] };
const memories = new WeakMap<Yard, Memory>();
const kinds = ['guard', 'reach', 'kick', 'toss', 'pots', 'speed'] as const;
const clock = (s: Yard) => s.time + (s.over ? HOLD - s.over.hold : 0);
function recall(s: Yard): Event[] {
  const now = clock(s),
    spots = s.crew.map((w): [number, number] | null => (w ? [wx(w), wy(w)] : null)),
    had = Array.from({ length: players(s) }, (_, i) => kinds.map((k) => Number(gearOf(s, i)?.[k] ?? 0))),
    old = memories.get(s),
    match = s.match ?? 0;
  const events = !old || old.match !== match || now < old.at ? [] : old.events.filter((e) => now - e.at < 1.4);
  if (old && old.match === match && now >= old.at) {
    if (old.yard !== s.yard)
      for (let i = 0; i < 169; i++) if (old.yard[i] === '+' && s.yard[i] === '.') events.push({ is: 'crate', at: now, x: x(i), y: y(i), tile: i });
    old.spots.forEach((p, n) => p && !spots[n] && events.push({ is: 'out', at: now, x: p[0], y: p[1], tile: n, n }));
    had.forEach((g, n) =>
      g.forEach((v, k) => {
        if (v > (old.had[n]?.[k] ?? 0) && spots[n]) events.push({ is: 'got', at: now, x: spots[n]![0], y: spots[n]![1], tile: n, kind: kinds[k]!, n });
      }),
    );
  }
  memories.set(s, { at: now, match, yard: s.yard, spots, had, events });
  return events;
}

// --- The frame ----------------------------------------------------------------------------------------
export function stage(c: Ink, s: Yard) {
  const calm = still(),
    t = calm ? 0 : clock(s),
    now = clock(s),
    n = s.v ? s.arena! : 0,
    dusk = dusky(s),
    spec = yardOf(s),
    bell = s.over ? undefined : warning(s),
    events = recall(s),
    seen = opened(s, calm);
  if (seen >= 1) {
    // The verdict covers the ground, so only the wall is drawn behind it.
    yard(c, n, dusk);
    if (s.v) scoreboard(c, s);
    return verdict(c, s, 1);
  }
  yard(c, n, dusk);
  for (const r of s.regrow ?? []) regrowing(c, n, r.tile, r.wait, spec.sprout, t, dusk);
  for (let i = 14; i <= 154; i++)
    if (s.yard[i] === '+') {
      crateAt(c, n, i, dusk);
      const kind = stampOn(s, i);
      if (kind) token(c, kind, x(i), y(i) - 4, 0.72);
    }
  if (bell) for (let i = 14; i <= 154; i++) if (marked(bell, i) && s.yard[i] !== '#') stripe(c, i, bell.at - s.time);

  // Show the real chain deadline, including pots that the next bell sweep will touch.
  const pots = s.charges.map((b) => ({ ...b, cells: rays(s, b.tile, b.owner) }));
  if (bell) for (const b of pots) if (marked(bell, b.tile)) b.fuse = Math.min(b.fuse, bell.at - s.time);
  for (let j = 0; j < pots.length; j++)
    for (const b of pots) for (const a of pots) if (a.cells.includes(b.tile)) b.fuse = Math.min(b.fuse, a.fuse);
  const danger = new Map<number, boolean>();
  for (const b of pots) for (const i of b.cells) danger.set(i, danger.get(i) || b.fuse < 0.72);
  for (const [i, hot] of danger) threat(c, i, hot);
  const lying = prizesOn(s).filter((p) => !s.flame[p.tile]);
  for (const p of lying) prize(c, p.kind, p.tile, t);
  for (const [i, hot] of danger) if (!pots.some((b) => b.tile === i) && !lying.some((p) => p.tile === i)) threatDot(c, i, hot);

  for (const b of pots) {
    if (b.air) throwArc(c, [x(b.from!), y(b.from!)], [x(b.tile), y(b.tile)], b.owner);
    if (b.air) continue;
    const [a, v] = potPoint(b);
    if (b.slide) rollDust(c, a, v, b.slide, t);
    const spin = b.slide ? ((a + v) / 40) * 2.1 * (b.slide < 0 ? -1 : 1) : 0;
    firepot(c, a, v, b.owner, b.fuse / spec.fuse, b.fuse < 0.72, t, spin);
  }
  for (const [i, f] of s.flame.entries()) if (f) fire(c, i, f, t);

  // Nearer people stand in front. The pot timer peeks out under their boots.
  const crew = s.crew.map((w, i) => ({ w, i })).filter((p) => p.w).sort((a, b) => wy(a.w!) - wy(b.w!) || b.i - a.i);
  for (const { w, i } of crew) {
    const you = i < players(s),
      gear = gearOf(s, i);
    c.save();
    c.translate(wx(w!), wy(w!));
    oval(c, 0, 16, 14, 5, '#1a0f2070');
    if (you) {
      oval(c, 0, 15.5, 17.5, 7, 'transparent', '#24152c', 5.4);
      oval(c, 0, 15.5, 17.5, 7, `${team[i][2]}55`, team[i][2], 3);
    }
    walkOn(c, whoIs(s, i), i, w!, t);
    if (gear?.grace) {
      // Just hit: the bubble is bursting, and nothing can touch you while it does.
      if (calm || Math.floor(gear.grace * 12) % 2) oval(c, 0, -4, 23 + (1 - gear.grace) * 7, 26 + (1 - gear.grace) * 7, '#bffff838', '#ffffff', 2.4);
    } else if (gear?.guard) {
      oval(c, 0, -4, 22, 25, '#7ff3ea12', '#24585c', 3.6);
      oval(c, 0, -4, 22, 25, 'transparent', '#8ffcf0', 2);
      gleam(c, 12, -20, 6, '#ffffff');
    }
    const b = pots.find((b) => b.tile === occupied(w!) && !b.air);
    if (b) {
      box(c, -18, 14, 36, 8, 4, '#24152c');
      box(c, -16, 16, (32 * b.fuse) / spec.fuse, 4, 2, b.fuse < 0.72 ? '#ff5a2e' : gold);
    }
    c.restore();
  }
  for (const b of pots)
    if (b.air) {
      const [a, v] = potPoint(b);
      oval(c, a, v + 34 * Math.sin((1 - b.air / AIR) * Math.PI) + 10, 12, 5, '#1a0f2060');
      firepot(c, a, v, b.owner, b.fuse / spec.fuse, b.fuse < 0.72, t, 0, Math.sin((1 - b.air / AIR) * Math.PI));
    }

  const mild = events.filter((e) => !calm || e.is === 'got');
  for (const e of mild) {
    const k = now - e.at;
    if (e.is === 'crate' && k < 0.55) splinters(c, e.x, e.y, k / 0.55, look[n]!.crate, e.tile);
    else if (e.is === 'out' && k < 0.9) puff(c, e.x, e.y, k / 0.9, team[e.n]!);
  }
  impacts(c, s);

  if (bell) lanes(c, bell.rows, bell.cols, t);
  scoreboard(c, s);
  for (let i = 0; i < players(s); i++) satchel(c, s, i);
  if (!s.over && s.time < 3.2) names(c, s, t);
  for (const e of mild) if (e.is === 'got' && now - e.at < 1.25) shout(c, e.kind, e.x, e.y, (now - e.at) / 1.25);
  if (bell) {
    const what = bell.rows.length && bell.cols.length ? 'cross' : bell.rows.length ? 'rows' : 'columns';
    note(c, `Clear the striped ${what}: ${Math.ceil(bell.at - s.time)}`, '#ffd55c', true);
  } else if (!s.over && s.v && s.time && s.time < 4.5) note(c, spec.twist);
  verdict(c, s, seen);
}
/** For the first few seconds, who is who. */
function names(c: Ink, s: Yard, t: number) {
  for (let i = 0; i < players(s); i++) {
    const w = s.crew[i];
    if (!w) continue;
    const text = sides(s)[i]!,
      half = text.length * 5.4 + 9,
      a = clamp(wx(w), 44 + half, 476 - half),
      up = wy(w) > 400,
      v = (up ? wy(w) - (i ? 62 : 48) : wy(w) + 38) + (t ? Math.sin(t * 6) * 2 : 0);
    facet(c, team[i][1], '#24152c', 2, a - half, v - 11, a + half, v - 11, a + half, v + 11, a - half, v + 11);
    facet(c, team[i][1], '#24152c', 0, wx(w) - 6, up ? v + 10 : v - 10, wx(w), up ? v + 19 : v - 19, wx(w) + 6, up ? v + 10 : v - 10);
    c.font = '800 17px system-ui,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = ivory;
    c.fillText(text, a, v + 1);
  }
}
