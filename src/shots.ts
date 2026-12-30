import { quiet } from './defense-ink';
import { gold, key, paper, press, type Press } from './enemy-prints';

// What towers fire in Pinewatch and Quarry Keep. The rules hit at once, as they always have; this
// file only shows it. A shot leaves its tower, crosses to its target and lands there. Until it does,
// the target is drawn as it was before the hit, and a beaten one keeps walking to meet its arrow.
// None of this is in the game's own state, so it is never saved and can never change a result.
export type Point = readonly [number, number];
export type Look =
  | 'arrow'
  | 'needle'
  | 'flock'
  | 'shard'
  | 'glacier'
  | 'rime'
  | 'fireball'
  | 'slag'
  | 'cinder'
  | 'blade'
  | 'slash'
  | 'ball'
  | 'bomb'
  | 'bolt';
type Style = {
  /** Field units a second. */
  speed: number;
  /** Height of the lob, as a share of the distance. */
  arc: number;
  /** How far above its feet a tower lets go. */
  mouth: number;
  /** Seconds the landing stays on screen. */
  stay: number;
  /** The landing stays on the target instead of on the ground. */
  rides?: true;
};
const styles: Record<Look, Style> = {
  arrow: { speed: 520, arc: 0.13, mouth: 34, stay: 0.3, rides: true },
  needle: { speed: 760, arc: 0, mouth: 44, stay: 0.3, rides: true },
  flock: { speed: 470, arc: 0.12, mouth: 32, stay: 0.24, rides: true },
  shard: { speed: 430, arc: 0, mouth: 36, stay: 0.3, rides: true },
  glacier: { speed: 330, arc: 0.26, mouth: 40, stay: 0.42 },
  rime: { speed: 380, arc: 0, mouth: 38, stay: 0.34, rides: true },
  fireball: { speed: 320, arc: 0.3, mouth: 40, stay: 0.4 },
  slag: { speed: 300, arc: 0.42, mouth: 50, stay: 0.46 },
  cinder: { speed: 310, arc: 0.34, mouth: 38, stay: 0.42 },
  blade: { speed: 330, arc: 0, mouth: 16, stay: 0.24, rides: true },
  slash: { speed: 900, arc: 0, mouth: 16, stay: 0.24, rides: true },
  ball: { speed: 560, arc: 0, mouth: 0, stay: 0.26, rides: true },
  bomb: { speed: 330, arc: 0.55, mouth: 0, stay: 0.42 },
  bolt: { speed: 620, arc: 0, mouth: 0, stay: 0.14, rides: true },
};
const quickest = 0.1,
  slowest = 0.52,
  most = 90;
type Blow<E> = { foe: E; was: E; hurt: number; beaten: boolean };
type Shot<E> = {
  look: Look;
  rank: number;
  from: Point;
  foe: E;
  at: Point;
  blast: number;
  blows: Blow<E>[];
  age: number;
  fly: number;
  /** How far above its feet the tower lets go. */
  mouth: number;
  /** Alternates, for twin barrels and for arrows that fan out. */
  nth: number;
};
export type Order<E> = {
  look: Look;
  /** Tower level, from 1. */
  rank: number;
  from: Point;
  /** Whom the shot is aimed at. */
  foe: E;
  /** Everyone it hurts. */
  foes: E[];
  /** Blast or chill radius, when it has one. */
  blast?: number;
};
type Rules<G, E> = {
  at(game: G, foe: E): Point;
  /** The field that holds health. */
  health: keyof E;
  /** Fields a hit changes that are drawn on the target: chill, marks, armor. */
  signs: (keyof E)[];
  /** One step for a beaten target that has yet to meet its shot. */
  walk(game: G, foe: E, dt: number): void;
  /** Weapons seen from above shoot from the barrel, not from the top of a tower. */
  flat?: boolean;
};

/** The shots in the air of one kind of game. */
export function battery<G extends object, E extends object>(rules: Rules<G, E>) {
  const skies = new WeakMap<G, Shot<E>[]>();
  let nth = 0;
  const health = (foe: E) => foe[rules.health] as number;
  const sky = (game: G) => skies.get(game) ?? [];
  const waiting = (shot: Shot<E>) => shot.age < shot.fly;

  /** Let go of a shot. Apply its damage, then call what this returns. */
  function loose(game: G, { look, rank, from, foe, foes, blast = 0 }: Order<E>) {
    const at = rules.at(game, foe),
      { speed, mouth } = styles[look];
    const fly = Math.min(slowest, Math.max(quickest, Math.hypot(at[0] - from[0], at[1] - from[1]) / speed));
    const blows = foes.map((foe) => ({ foe, was: { ...foe }, hurt: 0, beaten: false }));
    let list = skies.get(game);
    if (!list) skies.set(game, (list = []));
    if (list.length === most) list.shift();
    list.push({ look, rank, from, foe, at, blast, blows, age: 0, fly, mouth: rules.flat ? 0 : mouth, nth: nth++ });
    return () => {
      for (const blow of blows) {
        const before = blow.was[rules.health] as number;
        blow.hurt = before - health(blow.foe);
        blow.beaten = before > 0 && health(blow.foe) <= 0;
      }
    };
  }
  /** Move everything in the air. The game's own clock drives it, so a pause holds an arrow still. */
  function drift(game: G, dt: number) {
    const list = skies.get(game);
    if (!list?.length) return;
    for (const foe of ghosts(game)) rules.walk(game, foe, dt);
    skies.set(
      game,
      list.filter((shot) => (shot.age += dt) < shot.fly + styles[shot.look].stay),
    );
  }
  /** Targets the rules have already removed, still walking towards the shot that beat them. */
  function ghosts(game: G): E[] {
    const list: E[] = [];
    for (const shot of sky(game))
      if (waiting(shot)) for (const blow of shot.blows) if (blow.beaten) list.push(blow.foe);
    return list;
  }
  /** Is a shot of this kind on its way? */
  const out = (game: G, look: Look) => !quiet() && sky(game).some((shot) => shot.look === look && waiting(shot));
  /** Was this target beaten by a shot that is still in the air? */
  const due = (game: G, foe: E) =>
    sky(game).some((shot) => waiting(shot) && shot.blows.some((blow) => blow.beaten && blow.foe === foe));
  /** The target as the player should see it: without the hits still on their way. */
  function seen(game: G, foe: E): E {
    let copy: E | undefined;
    const list = sky(game);
    // Newest first, so the look from before the oldest shot in the air wins.
    for (let i = list.length - 1; i >= 0; i--) {
      if (!waiting(list[i])) continue;
      for (const { foe: hit, was, hurt } of list[i].blows) {
        if (hit !== foe) continue;
        copy ??= { ...foe };
        (copy[rules.health] as number) += hurt;
        for (const sign of rules.signs) copy[sign] = was[sign];
      }
    }
    return copy ?? foe;
  }
  /** Everyone to draw. Asked to keep still, nothing flies, so nothing waits for a shot either. */
  function cast(game: G, foes: E[]): { foe: E; seen: E }[] {
    if (quiet()) return foes.map((foe) => ({ foe, seen: foe }));
    return [...foes, ...ghosts(game)].map((foe) => ({ foe, seen: seen(game, foe) }));
  }
  /** `scale` undoes a stretched canvas for the pictures. Paths and blasts stay on the field. */
  function paint(c: CanvasRenderingContext2D, game: G, scale: Point = [1, 1]) {
    const list = sky(game);
    if (!list.length) return;
    const p = press(c),
      still = quiet();
    c.save();
    c.lineCap = c.lineJoin = 'round';
    for (const shot of list) {
      const live = health(shot.foe) > 0;
      if (waiting(shot) || (live && styles[shot.look].rides)) shot.at = rules.at(game, shot.foe);
      const landed = still ? shot.age : shot.age - shot.fly;
      if (landed < 0) flight(p, shot, scale);
      else if (landed < styles[shot.look].stay) landing(p, shot, landed / styles[shot.look].stay, scale, still);
      if (landed >= 0 && landed < 0.3)
        for (const blow of shot.blows) if (blow.beaten) poof(p, rules.at(game, blow.foe), landed / 0.3, scale, still);
    }
    c.restore();
  }
  return { loose, drift, due, out, ghosts, seen, cast, paint };
}

// ---- How each shot is drawn ----
// Pictures point along +x and are cut from the same outlined paper as the raiders.
type Pose = { x: number; y: number; turn: number };
const sizes = [1, 1.08, 1.16, 1.26];
const build: Partial<Record<Look, number>> = { needle: 0.86, flock: 0.78, rime: 0.88, blade: 0.86 };
const size = ({ look, rank }: Shot<unknown>) => (build[look] ?? 1) * sizes[Math.min(3, Math.max(0, rank - 1))];
// Level 3 is silver and level 4 gold, as on the towers.
const trim = (rank: number, plain: string) => (rank >= 4 ? gold : rank === 3 ? '#eef4f7' : plain);
const smoke = '#5b4652',
  ember = '#ef421a',
  flame = '#ff9427',
  spark = '#ffe45c',
  deep = '#0688aa',
  ice = '#54e4ec',
  frost = '#dcfffb',
  teal = '#49fbe7';
const body = 7;
/** Where the shot is at `k` of its way, and which way it points on screen. */
function along({ look, from, at, nth, mouth }: Shot<unknown>, k: number, [sx, sy]: Point): Pose {
  const { arc } = styles[look];
  const dx = at[0] - from[0],
    dy = at[1] - from[1],
    far = Math.hypot(dx, dy) || 1;
  // Barrels are pictures, so their length is not stretched with the field.
  const reach = Math.hypot(dx / sx, dy / sy) || 1,
    out = mouth ? 0 : Math.min(28, reach / 2) / reach;
  const spot = (k: number): [number, number] => {
    const t = out + (1 - out) * k,
      hump = 4 * k * (1 - k);
    // Three archers share a Flock tower.
    const post = look === 'flock' ? ((nth % 3) - 1) * 9 * (1 - k) * sx : 0;
    let x = from[0] + dx * t + post,
      y = from[1] + dy * t - (mouth * (1 - k) + body * k) * sy - arc * far * hump * sy;
    const swing =
      look === 'flock' ? ((nth % 3) - 1) * 0.16 * far * hump : look === 'rime' ? Math.sin(k * 6.3) * 9 : look === 'bolt' ? (nth % 2 ? 6 : -6) * (1 - k) : 0;
    x -= (dy / far) * swing;
    y += (dx / far) * swing;
    return [x, y];
  };
  const [x, y] = spot(k),
    [a, b] = spot(k - 0.04),
    [u, v] = spot(k + 0.04);
  return { x, y, turn: Math.atan2((v - b) / sy, (u - a) / sx) };
}
function at(c: CanvasRenderingContext2D, x: number, y: number, [sx, sy]: Point, turn: number, grow: number, draw: () => void) {
  c.save();
  c.translate(x, y);
  c.scale(sx * grow, sy * grow);
  if (turn) c.rotate(turn);
  draw();
  c.restore();
}
/** Scraps left behind along the way, `gap` seconds apart, starting `clear` seconds behind the shot. */
function wake(p: Press, shot: Shot<unknown>, scale: Point, k: number, n: number, gap: number, clear: number, draw: (i: number) => void) {
  const { c } = p;
  for (let i = n; i > 0; i--) {
    const back = k - (clear + i * gap) / shot.fly;
    if (back <= 0) continue;
    const { x, y } = along(shot, back, scale);
    c.save();
    c.translate(x, y);
    c.scale(...scale);
    c.globalAlpha *= 1 - i / (n + 1);
    draw(i);
    c.restore();
  }
}
function flight(p: Press, shot: Shot<unknown>, scale: Point) {
  const { c, cut, spot } = p,
    { look, rank, age, fly, from, at: goal, nth } = shot;
  const k = age / fly,
    grow = size(shot);
  const { x, y, turn } = along(shot, k, scale);
  const { arc } = styles[look];
  // Whatever is lobbed throws a shadow on the road below it.
  if (arc > 0.2) {
    c.beginPath();
    c.ellipse(from[0] + (goal[0] - from[0]) * k, from[1] + (goal[1] - from[1]) * k + 4 * scale[1], 11 * grow * scale[0], 5 * grow * scale[1], 0, 0, 7);
    c.fillStyle = '#251c3255';
    c.fill();
  }
  const draw = (turn: number, picture: () => void, more = 1) => at(c, x, y, scale, turn, grow * more, picture);
  if (look === 'arrow' || look === 'flock') draw(turn, () => arrow(p, look === 'flock', rank));
  else if (look === 'needle') {
    draw(turn, () => {
      cut('M-22 -4L-62 0L-22 4Z', '#fff6ce90');
      needle(p, rank);
    });
  } else if (look === 'shard') {
    wake(p, shot, scale, k, 4, 0.03, 0.03, (i) => cut('M0 -5L4 0L0 5L-4 0Z', i % 2 ? frost : ice, 1.4));
    draw(turn, () => shard(p));
  } else if (look === 'glacier') {
    wake(p, shot, scale, k, 4, 0.03, 0.03, (i) => cut('M0 -5L4 0L0 5L-4 0Z', i % 2 ? frost : ice, 1.4));
    draw(age * 7 + nth, () => boulder(p));
  } else if (look === 'rime') {
    wake(p, shot, scale, k, 4, 0.03, 0.02, (i) => spot(0, 0, 9 - i, '', 2.6, i % 2 ? '#24adc2' : frost));
    draw(0, () => eye(p));
  } else if (look === 'fireball') {
    wake(p, shot, scale, k, 4, 0.035, 0.07, (i) => spot(0, -i, 4 + i * 1.3, i > 1 ? smoke : flame));
    draw(turn, () => {
      c.scale(1, 1 + 0.13 * Math.sin(age * 45));
      fireball(p);
    });
  } else if (look === 'slag') {
    wake(p, shot, scale, k, 4, 0.035, 0.03, (i) => spot(0, i * 4, 6 - i * 0.8, i % 2 ? spark : flame, 1.8));
    draw(age * 5, () => slag(p));
  } else if (look === 'cinder') {
    wake(p, shot, scale, k, 3, 0.035, 0.05, (i) => spot(0, -i, 3 + i * 1.3, i > 1 ? smoke : flame));
    for (let i = 0; i < coals; i++) {
      const [u, v] = scatter(i, shot.blast * k * k);
      at(c, x + u, y + v, scale, turn, grow * (i ? 0.62 : 0.9), () => coal(p));
    }
  } else if (look === 'blade') {
    draw(age * 26, () => {
      for (const side of [0, Math.PI]) {
        c.beginPath();
        c.arc(0, 0, 24, side - 1.5, side);
        c.lineWidth = 4;
        c.strokeStyle = side ? '#49fbe766' : '#dffffaaa';
        c.stroke();
      }
      blade(p);
    });
  } else if (look === 'slash') {
    // Close enough to touch: the blade stays in hand and only its sweep is seen.
    at(c, x, y, scale, turn - 1 + 1.4 * k, grow, () => cut('M-6 -26Q22 -22 24 6Q12 -12 -6 -26Z', paper, 2.2));
  } else if (look === 'ball') {
    wake(p, shot, scale, k, 4, 0.024, 0.01, (i) => spot(0, 0, 4 + i * 1.6, '#fff1c9'));
    draw(0, () => ball(p, rank));
  } else if (look === 'bomb') {
    wake(p, shot, scale, k, 4, 0.035, 0.02, (i) => spot(0, 0, 3 + i * 1.4, i % 2 ? '#fff1c9' : smoke));
    draw(age * 6, () => bomb(p, rank, age), 0.85 + 1.4 * k * (1 - k));
  } else draw(turn, () => bolt(p, rank));
  // A puff at the muzzle for whatever burns powder.
  if ((look === 'ball' || look === 'bomb' || look === 'slag') && age < 0.14) {
    const u = age / 0.14,
      start = along(shot, 0, scale);
    c.save();
    c.globalAlpha *= 1 - u;
    at(c, start.x, start.y, scale, start.turn, grow, () => {
      for (const [a, b, r] of [[2, 0, 8], [9, -5, 6], [9, 6, 6]]) spot(a + 8 * u, b * (1 + u), r + 5 * u, look === 'slag' ? flame : '#fff1c9', 1.6, smoke);
    });
    c.restore();
  }
}
/** Bits thrown out from a landing. `u` runs from 0 to 1. */
function scraps({ c, cut }: Press, n: number, reach: number, u: number, still: boolean, d: string, fills: string[], turn = 0) {
  const out = still ? 0.62 : 1 - (1 - u) ** 2;
  for (let i = 0; i < n; i++) {
    const a = turn + (i * 6.283) / n + (i % 2) * 0.22,
      r = reach * out * (i % 2 ? 0.78 : 1);
    c.save();
    c.translate(Math.cos(a) * r, Math.sin(a) * r);
    c.rotate(a);
    cut(d, fills[i % fills.length], 1.7);
    c.restore();
  }
}
/** A ring on the ground out to the true edge of a blast. */
function ring({ c }: Press, [x, y]: Point, r: number, u: number, still: boolean, fill: string, edge: string) {
  const out = still ? 1 : 0.35 + 0.65 * (1 - (1 - u) ** 3);
  c.beginPath();
  c.arc(x, y, r * out, 0, 7);
  c.fillStyle = fill;
  c.fill();
  // The wider the blast, the finer its line: it marks the edge and leaves the road clear.
  const w = (5 * Math.min(1, 55 / r) ** 1.5) * (1 - u) + 1;
  c.lineWidth = w + 2;
  c.strokeStyle = key + '99';
  c.stroke();
  c.lineWidth = w;
  c.strokeStyle = edge;
  c.stroke();
}
function landing(p: Press, shot: Shot<unknown>, u: number, scale: Point, still: boolean) {
  const { c, cut, spot } = p,
    { look, rank, blast } = shot;
  const [x, foot] = shot.at,
    y = foot - body * scale[1],
    grow = size(shot);
  const { turn } = along(shot, 0.96, scale);
  const here = (turn: number, draw: () => void, more = 1) => at(c, x, y, scale, turn, grow * more, draw);
  c.save();
  // Hold the picture, then let it go quickly.
  c.globalAlpha *= 1 - u ** 3;
  if (look === 'arrow' || look === 'flock') {
    here(0, () => scraps(p, 5, 24, u, still, look === 'flock' ? 'M-5 0Q0 -5 6 0Q0 4 -5 0Z' : 'M-4 -2L5 0L-4 2Z', look === 'flock' ? ['#5fc07f', paper] : [paper, '#e39a4c'], turn));
    // It stays stuck in the shell and hums for a moment.
    here(turn + (still ? 0 : Math.sin(u * 40) * 0.12 * (1 - u)), () => {
      c.translate(-17, 0);
      arrow(p, look === 'flock', rank, true);
    });
  } else if (look === 'needle') {
    here(turn, () => {
      if (!still) c.translate(6 + 26 * (1 - (1 - u) ** 3), 0);
      needle(p, rank);
    });
    // Plates burst out of the far side.
    here(turn, () => {
      for (const [a, r] of [[-0.75, 30], [-0.3, 40], [0.25, 42], [0.7, 31]]) {
        c.save();
        c.rotate(a);
        c.translate(still ? r * 0.7 : 8 + r * u, 0);
        cut('M-5 -5L5 -3L3 5L-4 4Z', '#cfdae4', 1.8);
        c.restore();
      }
    });
  } else if (look === 'shard') {
    if (blast) ring(p, [x, foot], blast, u, still, '#8ff3ff22', ice);
    here(0, () => {
      scraps(p, 6, 27, u, still, 'M8 0L-3 -4L-7 0L-3 4Z', [frost, ice, deep]);
      flake(p, 15 * (still ? 1 : 0.6 + 0.6 * u));
    });
  } else if (look === 'glacier') {
    ring(p, [x, foot], blast, u, still, '#a9f7ff38', frost);
    // Ice stands up all over the ground it chills.
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        r = blast * (0.22 + 0.68 * ((i % 4) / 3)),
        rise = still ? 1 : Math.min(1, u * 5 + 0.25 - 0.05 * (i % 4));
      if (rise > 0)
        at(c, x + Math.cos(a) * r, foot + Math.sin(a) * r * 0.85, [scale[0], scale[1] * rise], 0, i % 3 ? 0.85 : 1.15, () => spike(p));
    }
  } else if (look === 'rime') {
    here(0, () => {
      const r = still ? 20 : 34 - 15 * Math.min(1, u * 2.4);
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2);
        c.save();
        c.translate(r, 0);
        cut('M9 -8L-3 0L9 8L5 0Z', '#7df3ff', 2.2);
        c.restore();
      }
      c.globalAlpha *= 1 - u;
      eye(p);
    });
  } else if (look === 'fireball') {
    ring(p, [x, foot], blast, u, still, '#ff8a2b33', flame);
    here(shot.nth, () => scraps(p, 8, 34, u, still, 'M9 0L-2 -5L-7 0L-2 5Z', [ember, flame, spark]));
    here(0, () => boom(p, still ? 0.9 : 0.7 + 0.55 * u));
  } else if (look === 'slag') {
    ring(p, [x, foot], blast, u, still, '#ff8a2b2b', '#ff6a1c');
    // A crown of molten drops over a puddle.
    at(c, x, foot, scale, shot.nth, grow * (still ? 1 : 0.55 + 0.5 * Math.min(1, u * 3)), () => {
      cut(
        'M-4 -15Q4 -13 7 -19Q12 -31 18 -24Q21 -17 13 -12Q15 -5 24 -6Q34 -5 30 3Q24 8 17 6Q12 10 16 17Q17 27 8 25Q2 20 1 14Q-6 11 -13 16Q-24 21 -25 12Q-22 6 -15 3Q-15 -4 -24 -7Q-30 -15 -21 -17Q-13 -17 -4 -15Z',
        ember,
        2.8,
      );
      cut('M-3 -10Q4 -11 8 -12Q9 -6 17 -2Q14 3 9 5Q9 10 6 14Q2 9 -4 8Q-10 9 -14 9Q-10 3 -10 -2Q-13 -7 -15 -11Q-8 -12 -3 -10Z', flame);
      cut('M-4 -5Q2 -8 6 -3Q8 3 1 4Q-6 5 -6 -1Z', spark);
    });
    const hop = still ? 0.6 : u;
    for (const [a, h, r] of [[-30, 30, 5], [-15, 44, 6], [3, 50, 5], [18, 42, 6], [32, 28, 4]])
      at(c, x + a * (0.4 + hop) * scale[0], foot - (h * 4 * hop * (1 - hop) + 6) * scale[1], scale, 0, grow, () => spot(0, 0, r, r > 5 ? spark : flame, 2));
  } else if (look === 'cinder') {
    ring(p, [x, foot], blast, u, still, '#ff8a2b1f', flame);
    for (let i = 0; i < coals; i++) {
      const [a, b] = scatter(i, blast),
        late = still ? 0 : (i % 3) * 0.09;
      if (u >= late) at(c, x + a, y + b, scale, 0, i ? 0.62 : 0.95, () => boom(p, still ? 0.9 : 0.6 + 0.6 * (u - late)));
    }
  } else if (look === 'blade' || look === 'slash') {
    // One long cut across the target, never a cross: crossed blades already mean "held".
    here(turn + 0.9, () => {
      c.scale(still ? 1 : Math.min(1, 0.35 + u * 3), 1);
      cut('M-29 7Q0 -17 29 7Q0 -4 -29 7Z', teal, 2.4);
      cut('M-19 1Q0 -12 19 1Q0 -5 -19 1Z', paper);
    });
    here(0, () => burst(p, 0.55 + (still ? 0 : 0.25 * u), paper));
  } else if (look === 'ball') {
    here(turn, () => {
      scraps(p, 6, 26, u, still, 'M-4 -4L4 -3L5 3L-3 4Z', ['#e6aa6b', '#c38b55', paper]);
      burst(p, 0.75 + (still ? 0.1 : 0.3 * u), trim(rank, '#fff1a9'));
    });
  } else if (look === 'bomb') {
    ring(p, [x, foot], blast, u, still, '#ff8a2b2e', '#ffb15c');
    here(shot.nth, () => scraps(p, 9, 44, u, still, 'M-6 -5L5 -6L7 4L-4 6Z', ['#c9743d', '#8c4830', '#ffcf82']));
    here(0, () => boom(p, still ? 1.15 : 0.9 + 0.7 * u));
  } else here(turn, () => burst(p, 0.5, trim(rank, '#f3baff')));
  c.restore();
}
/** A beaten raider goes up in a puff. */
function poof(p: Press, [x, y]: Point, u: number, scale: Point, still: boolean) {
  const { c, spot } = p,
    t = still ? 0.5 : u;
  c.save();
  c.globalAlpha *= 1 - u * u;
  at(c, x, y - body * scale[1], scale, 0, 1, () => {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05,
        r = 8 + 17 * t;
      spot(Math.cos(a) * r, Math.sin(a) * r, 7 * (1.1 - t), paper, 2);
    }
    burst(p, 0.95 + 0.3 * t, '#ffffbd');
  });
  c.restore();
}

// ---- The pictures ----
function arrow({ cut }: Press, feathered: boolean, rank: number, stuck = false) {
  cut('M-19 0H12', '', 5.6);
  cut('M-19 0H12', '', 2.6, '#e0a254');
  if (feathered) cut('M-12 0L-19 -9L-31 -9L-24 0L-31 9L-19 9Z', '#4fb673', 2.2);
  else cut('M-14 0L-20 -7L-29 -7L-24 0L-29 7L-20 7Z', '#ef5324', 2.2);
  cut('M-13 0H-26', '', 1.6, paper);
  if (!stuck) cut('M22 0L7 -7.5L10 0L7 7.5Z', trim(rank, feathered ? gold : '#f4f8fa'), 2.4);
}
function needle({ cut }: Press, rank: number) {
  cut('M-30 0H18', '', 8.4);
  cut('M-30 0H18', '', 4.6, '#dfe9ea');
  cut('M-28 -1H16', '', 1.4, '#ffffff');
  cut('M-22 0L-30 -10L-42 -10L-35 0L-42 10L-30 10Z', '#fbb83d', 2.4);
  cut('M8 -7H13V7H8Z', trim(rank, '#fbb83d'), 2);
  cut('M41 0L15 -9.5L20 0L15 9.5Z', trim(rank, paper), 2.6);
}
function shard({ cut }: Press) {
  cut('M24 0L6 -9L-13 -6L-20 0L-13 6L6 9Z', deep, 2.6);
  cut('M24 0L6 -9L-13 -6L-4 -1Z', frost);
  cut('M24 0L-4 -1L-13 6L6 9Z', ice);
}
function flake({ c, cut }: Press, r: number) {
  c.save();
  c.scale(r / 15, r / 15);
  for (let i = 0; i < 3; i++) {
    c.rotate(Math.PI / 3);
    cut('M-15 0H15M-11 -4L-7 0L-11 4M11 -4L7 0L11 4', '', 5.4);
    cut('M-15 0H15M-11 -4L-7 0L-11 4M11 -4L7 0L11 4', '', 2.4, '#ffffff');
  }
  c.restore();
}
function boulder({ cut }: Press) {
  cut('M-17 -6L-7 -17L9 -16L18 -3L13 12L-3 17L-16 9Z', deep, 3);
  cut('M-17 -6L-7 -17L3 -4L-7 5Z', frost);
  cut('M-7 -17L9 -16L3 -4Z', '#8cf3f5');
  cut('M9 -16L18 -3L3 -4Z', ice);
  cut('M-7 5L3 -4L-3 17L-16 9Z', '#2fb9d4');
}
function spike({ cut }: Press) {
  cut('M-9 4L-3 -24L3 -9L8 -17L11 4Z', deep, 2.4);
  cut('M-9 4L-3 -24L0 -8L-2 3Z', frost);
  cut('M8 -17L11 4L4 3Z', ice);
}
function eye({ cut, spot }: Press) {
  spot(0, 0, 13, '#027194', 2.8);
  cut('M-11 0Q0 -13 11 0Q0 13 -11 0Z', '#d5fff7');
  cut('M0 -7Q5 0 0 7Q-5 0 0 -7Z');
  spot(-3, -3, 2, '#ffffff');
}
function fireball({ cut, spot }: Press) {
  cut('M15 0Q14 -13 1 -13Q-10 -13 -21 -18Q-17 -10 -32 -8Q-21 -4 -42 1Q-21 4 -30 11Q-17 9 -19 18Q-8 13 1 13Q14 13 15 0Z', ember, 2.8);
  cut('M11 0Q10 -9 0 -9Q-9 -9 -16 -11Q-12 -5 -26 0Q-12 4 -15 11Q-7 9 1 9Q10 9 11 0Z', flame);
  cut('M9 0Q8 -6 1 -6Q-7 -5 -13 0Q-6 6 1 6Q8 6 9 0Z', spark);
  spot(3, 0, 3.4, paper);
}
function coal({ cut }: Press) {
  cut('M13 0Q11 -10 0 -10Q-12 -11 -26 -4Q-17 0 -26 5Q-12 11 0 10Q11 10 13 0Z', ember, 3.2);
  cut('M9 0Q7 -6 0 -6Q-9 -6 -15 0Q-9 6 0 6Q7 6 9 0Z', spark);
}
function slag({ cut }: Press) {
  // Glowing metal with a crust still cooling on it.
  cut('M-14 -5L-7 -15L6 -15L15 -6L14 7L4 15L-9 13L-16 5Z', '#ff6a1c', 3);
  cut('M-6 -9L5 -10L10 -3L3 8L-8 5Z', spark);
  cut('M-14 -5L-7 -15L0 -14L-7 -6L-9 3L-16 5Z', '#5c3940');
  cut('M15 -6L14 7L6 12L9 3L8 -4Z', '#5c3940');
  cut('M-3 -3L3 -4L1 3Z', paper);
}
function blade({ cut }: Press) {
  cut('M-1 -6L25 -5L35 0L25 6L-1 5Z', '#d3fcfa', 2.8);
  cut('M2 1L24 1L31 0L24 5L2 4Z', '#8fdcd8');
  cut('M-16 -3.5H-3V3.5H-16Z', '#008a7b', 2.2);
  cut('M-5 -11H1V11H-5Z', gold, 2.2);
}
function ball({ c, spot }: Press, rank: number) {
  spot(0, 0, 9, '#2f3b40', 3);
  if (rank > 2) {
    c.beginPath();
    c.moveTo(-8, 3);
    c.quadraticCurveTo(0, 8, 8, 3);
    c.lineWidth = 3;
    c.strokeStyle = trim(rank, paper);
    c.stroke();
  }
  spot(-3, -3.5, 3, '#a9bfc0');
}
function bomb({ cut, spot }: Press, rank: number, age: number) {
  cut('M0 -9Q3 -18 11 -17', '', 5);
  cut('M0 -9Q3 -18 11 -17', '', 2, '#ffe0a0');
  spot(0, 0, 12, '#35252b', 3);
  cut('M-11 2Q0 9 11 2L10 6Q0 13 -10 6Z', trim(rank, '#ffa34d'));
  spot(-4, -4, 3.4, '#a88f93');
  spot(12, -17, 4 + 1.4 * Math.sin(age * 60), spark, 2, ember);
}
function bolt({ cut }: Press, rank: number) {
  cut('M-13 0H8', '', 6.4);
  cut('M-13 0H8', '', 3, '#f2baff');
  cut('M-9 0L-15 -6L-21 -6L-17 0L-21 6L-15 6Z', '#9a5cb0', 2);
  cut('M17 0L4 -6.5L7 0L4 6.5Z', trim(rank, '#ffe08b'), 2.2);
}
/** A cut-paper explosion, warm from the edge in. */
function boom({ c, cut }: Press, r: number) {
  c.save();
  c.scale(r, r);
  cut('M-26 5L-14 -3L-22 -18L-7 -13L-1 -29L8 -14L24 -20L17 -4L29 6L14 8L15 23L1 14L-13 25L-12 9Z', ember, 2.8);
  cut('M-17 3L-9 -2L-13 -11L-4 -8L0 -19L6 -8L15 -12L11 -2L19 4L9 5L9 14L0 9L-8 15L-7 6Z', flame);
  cut('M-9 1L-4 -3L0 -10L4 -3L10 0L4 3L0 8L-4 4Z', paper);
  c.restore();
}
function burst({ c, cut }: Press, r: number, fill: string) {
  c.save();
  c.scale(r, r);
  cut('M-15 4L-6 -3L-9 -13L0 -6L11 -16L7 -4L17 1L6 4L9 13L-1 6L-8 12L-6 3Z', fill, 2.2);
  c.restore();
}
const coals = 6;
/** Where each cinder comes down: one on the target, the rest across the blast. */
function scatter(i: number, reach: number): Point {
  if (!i) return [0, 0];
  const a = i * 1.257 + 0.5;
  return [Math.cos(a) * reach * 0.68, Math.sin(a) * reach * 0.62];
}
