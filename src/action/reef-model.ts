// Reef Break's rules, with no drawing and no DOM. Everything a painter needs is exported from
// here: the boards, the saved state and the helpers that read it. The field is 480 by 560.
import type { Input } from '../contract';
import { advance, clamp, decay, down, fields, int, list, num, pop, scene, type Point, type Scene } from './kit';
import { boards, groups, PER_GROUP, type Links, type Power } from './reef-boards';

export { boards, groups, PER_GROUP, type Links, type Power };
export const REEFS = boards.length;
export const CELL = { w: 55, h: 29, cols: 8 } as const;
/** The wings, and the line the bubble bounces on. */
export const WINGS = 511;
/** The reef must never sink to here. */
export const SHORE = 424;
/** The floor net of the shield. */
export const NET = 545;
export const MAX_LIVES = 5;
export const BOSS = { w: 112, h: 52, y: 96 } as const;
export const powers: Record<Power, { name: string; text: string }> = {
  multi: { name: 'Three', text: 'Three bubbles at once.' },
  wide: { name: 'Wide', text: 'Wide wings for ten seconds.' },
  catch: { name: 'Catch', text: 'Your wings hold the bubble three times. Move, then tap to let it go.' },
  drill: { name: 'Drill', text: 'Cut straight through your next three shells.' },
  shield: { name: 'Net', text: 'A net below saves one bubble.' },
  slow: { name: 'Slow', text: 'A slower bubble for ten seconds.' },
};

export type Ball = Point & { dx: number; dy: number };
export type Drop = Point & { kind: Power };
export type Urchin = Point & { vx: number };
export type Stage = 'play' | 'clear' | 'lost' | 'done';
export type Sea = Scene & {
  v: 2;
  /** Reef being played, from 0. */
  board: number;
  /** Reefs finished. Every reef up to this index is unlocked. */
  cleared: number;
  stage: Stage;
  /** Failed attempts at this reef; each one slows the bubble and holds back the tide, up to a limit. */
  tries: number;
  lives: number;
  score: number;
  /** Best score ever reached on this table. */
  best: number;
  /** Shells broken since the bubble last touched the wings. */
  combo: number;
  /** One character for each cell of the board; see reef-boards.ts. 'R' is a cracked rock. */
  coral: string;
  x: number;
  vx: number;
  /** The first bubble. It rests on the wings while dx and dy are both zero. */
  ball: Ball;
  extra: Ball[];
  drops: Drop[];
  urchins: Urchin[];
  /** Hits the boss still takes; 0 on other reefs. */
  boss: number;
  wide: number;
  narrow: number;
  slow: number;
  catches: number;
  pierce: number;
  shield: number;
  /** Where on the wings a caught bubble sits, and the seconds until it lets go by itself. */
  grip: number;
  hold: number;
  /** Bubbles returned on this reef: what the tide counts. */
  sink: number;
  /** Power-ups seen and caught on this table. */
  dropped: number;
  taken: number;
};

export const half = (s: { wide: number; narrow?: number }) => (s.wide ? 76 : s.narrow ? 36 : 51);
export const shells = (coral: string) => coral.replaceAll('.', '').length;
export const layout = (board: number) => boards[board].rows.join('');
export const groupOf = (board: number) => groups[Math.floor(board / PER_GROUP)];
export const linksOf = (board: number) => boards[board].links ?? groupOf(board).links;
const bossBoard = (board: number) => boards[board].boss ?? 0;

/** Sideways drift of a row, in field units. */
export function drift(s: Sea, row: number) {
  return boards[s.board].drift?.includes(row) ? 36 * Math.sin(s.time * 0.9 + row * 1.7) : 0;
}
export const cellX = (s: Sea, i: number) => 12 + (i % 8) * 57 + drift(s, Math.floor(i / 8));
export const cellY = (s: Sea, i: number) => 82 + Math.floor(i / 8) * 32 + fall(s);
/** Middle of the boss. */
export const bossX = (s: Sea) => 240 + 150 * Math.sin(s.time * 0.55);
export const bossY = (s: Sea) => BOSS.y + fall(s);

/** How much of the usual pace is left after losses: 6% goes each time, 30% at most. */
export const ease = (tries: number) => 1 - Math.min(0.3, 0.06 * tries);
// Returns each reef allows before the tide wins; 0 is no tide. Gentle through reef 10, harder after.
const tide = [
  0, 16, 16, 18, 23, 16, 20, 20, 20, 14,
  14, 16, 18, 17, 17, 18, 18, 19, 19, 15,
  13, 15, 16, 19, 18, 16, 17, 23, 20, 15,
];
/**
 * Returns it takes the tide to carry a whole reef to the shore. Shells cleared from the bottom buy
 * more, and so does each loss here: two returns, up to twelve.
 */
export const patience = ({ board, tries }: { board: number; tries: number }) =>
  tide[board] ? tide[board] + Math.min(12, 2 * tries) : 0;
const lowest = boards.map((b) => 82 + b.rows.length * 32 - 3);
/** How far the tide has lowered the reef, in field units. */
export const fall = (s: Sea) => (patience(s) ? (s.sink * (SHORE - lowest[s.board])) / patience(s) : 0);
export function pace(s: Sea) {
  const broken = Math.max(0, shells(layout(s.board)) - shells(s.coral));
  return (290 + Math.min(60, 4 * s.board) + Math.min(70, broken * 3)) * ease(s.tries) * (s.slow ? 0.75 : 1);
}
/** Straight up, leaning by the direction held, or away from the nearer wall. */
export const launch = (s: Sea, dir: number) => (s.hold ? Math.sin((s.grip / half(s)) * 1.05) : dir * 0.52 || (s.x < 240 ? 0.31 : -0.31));
export const resting = (b: Ball) => !b.dx && !b.dy;
const serve = (x: number): Ball => ({ x, y: 490, dx: 0, dy: 0 });
const calm = { wide: 0, narrow: 0, slow: 0, catches: 0, pierce: 0, shield: 0, grip: 0, hold: 0, combo: 0 };

export function start(board = 0, cleared = 0, tries = 0, best = 0, lives = 4, score = 0): Sea {
  return {
    v: 2,
    board,
    cleared,
    stage: 'play',
    tries,
    lives,
    score,
    best: Math.max(best, score),
    coral: layout(board),
    x: 240,
    vx: 0,
    ball: serve(240),
    extra: [],
    drops: [],
    urchins: [],
    boss: bossBoard(board),
    ...calm,
    sink: 0,
    dropped: 0,
    taken: 0,
    fx: [],
    time: 0,
  };
}

function gain(s: Sea, points: number) {
  s.score = Math.min(1e9, s.score + points);
  s.best = Math.max(s.best, s.score);
}

/** The cells an orange sun takes with it: connected gold crabs and suns. */
export function vein(s: Sea, i: number) {
  const hit = new Set([i]);
  const links = linksOf(s.board);
  const dirs = links === 'across' ? [-1, 1] : links === 'slant' ? [-9, -7, 7, 9] : [-1, 1, -8, 8];
  for (const j of hit)
    for (const dir of dirs) {
      const k = j + dir;
      if (Math.abs((j % 8) - (k % 8)) > 1) continue;
      if (s.coral[k] === 'g' || s.coral[k] === 'o') hit.add(k);
    }
  return [...hit];
}

/** Which power the next clam or sun lets go of. Each reef starts the list somewhere else. */
export function nextPower(s: Sea): Power {
  // The three bubbles come first; newer powers join as the reefs go on.
  const bag: Power[] = ['multi', 'wide', 'drill'];
  if (s.board >= 1) bag.push('catch');
  if (s.board >= 3) bag.push('shield');
  if (s.board >= 5) bag.push('slow');
  return bag[(s.board + s.dropped) % bag.length];
}

const put = (s: Sea, i: number, ch: string) => (s.coral = s.coral.slice(0, i) + ch + s.coral.slice(i + 1));
function fracture(s: Sea, i: number) {
  if (s.coral[i] === 'r' && !s.pierce) {
    put(s, i, 'R');
    gain(s, 5);
    pop(s, cellX(s, i) + 27, cellY(s, i) + 16);
    return;
  }
  for (const j of s.coral[i] === 'o' ? vein(s, i) : [i]) {
    const kind = s.coral[j],
      x = cellX(s, j) + 27,
      y = cellY(s, j) + 16;
    put(s, j, '.');
    s.combo = Math.min(999, s.combo + 1);
    gain(s, 10 * Math.min(8, s.combo));
    pop(s, x, y, kind === 'o');
    if ((kind === 'm' || kind === 'o') && s.drops.length < 3) {
      s.drops.push({ x: clamp(x, 30, 450), y: clamp(y, 40, 520), kind: nextPower(s) });
      s.dropped++;
    }
    if (kind === 'u' && s.urchins.length < 6) s.urchins.push({ x: clamp(x, 20, 460), y: y, vx: 0 });
  }
}

// Closest point on a rectangle gives the contact normal, including glancing corner hits.
function reflect(b: Ball, x: number, y: number, w: number, h: number, solid: boolean) {
  const u = b.x - clamp(b.x, x, x + w),
    v = b.y - clamp(b.y, y, y + h);
  const d = Math.hypot(u, v);
  if (!d || d > 9) return false;
  const approach = (u * b.dx + v * b.dy) / d;
  if (approach >= 0) return false;
  if (solid) {
    b.x += (u * (9 - d)) / d;
    b.y += (v * (9 - d)) / d;
    b.dx -= (2 * approach * u) / d;
    b.dy -= (2 * approach * v) / d;
  }
  return true;
}
function strike(s: Sea, b: Ball) {
  if (s.boss && reflect(b, bossX(s) - BOSS.w / 2, bossY(s) - BOSS.h / 2, BOSS.w, BOSS.h, true)) {
    s.boss--;
    s.combo = Math.min(999, s.combo + 1);
    gain(s, s.boss ? 50 : 1000);
    pop(s, b.x, b.y, true);
    return;
  }
  for (let i = 0; i < s.coral.length; i++) {
    if (s.coral[i] === '.') continue;
    const drilling = s.pierce > 0;
    if (!reflect(b, cellX(s, i), cellY(s, i), CELL.w, CELL.h, !drilling)) continue;
    fracture(s, i);
    if (drilling) s.pierce--;
    return;
  }
}

/** Is there nothing left to break? A boss reef is won when the boss leaves. */
export const won = (s: Sea) => (bossBoard(s.board) ? !s.boss : !shells(s.coral));

function finish(s: Sea) {
  gain(s, 500 + 100 * s.lives);
  s.cleared = Math.max(s.cleared, s.board + 1);
  s.stage = s.board === REEFS - 1 ? 'done' : 'clear';
  Object.assign(s, calm, { ball: serve(s.x), extra: [], drops: [], urchins: [] });
}

function loseLife(s: Sea) {
  s.lives--;
  Object.assign(s, calm, { ball: serve(s.x), extra: [], drops: [], urchins: [] });
  if (!s.lives) s.stage = 'lost';
}

/** The lowest edge of the reef, where the tide has carried it. */
export function floor(s: Sea) {
  for (let i = s.coral.length - 1; i >= 0; i--) if (s.coral[i] !== '.') return cellY(s, i) + CELL.h;
  return 0;
}
// The reef reaching the shore loses the round, however many serves are left.
function returned(s: Sea) {
  s.combo = 0;
  if (!patience(s)) return;
  s.sink++;
  if (floor(s) < SHORE - 0.01) return;
  pop(s, 240, SHORE, true);
  s.lives = 1;
  loseLife(s);
}

function take(s: Sea, kind: Power) {
  s.taken++;
  gain(s, 50);
  if (kind === 'wide') Object.assign(s, { wide: 10, narrow: 0 });
  else if (kind === 'slow') s.slow = 10;
  else if (kind === 'drill') s.pierce = 3;
  else if (kind === 'catch') s.catches = 3;
  else if (kind === 'shield') s.shield = 1;
  else if (!resting(s.ball)) {
    const from = s.ball;
    for (const turn of [-0.45, 0.45]) {
      if (s.extra.length >= 2) break;
      const angle = clamp(Math.atan2(from.dx, Math.abs(from.dy)) + turn, -1.18, 1.18);
      s.extra.push({ x: from.x, y: from.y, dx: pace(s) * Math.sin(angle), dy: (from.dy < 0 ? -1 : 1) * pace(s) * Math.cos(angle) });
    }
  }
  s.x = clamp(s.x, half(s) + 8, 472 - half(s));
}

function send(s: Sea, b: Ball, lean: number) {
  b.dx = pace(s) * lean;
  b.dy = -Math.sqrt(pace(s) ** 2 - b.dx ** 2);
}

/** Move one bubble by a short step. False when it has gone below the wings for good. */
function fly(s: Sea, b: Ball, dt: number, spin: number) {
  const oldY = b.y;
  b.x += b.dx * dt;
  b.y += b.dy * dt;
  if (b.x < 14 || b.x > 466) {
    b.dx = b.x < 14 ? Math.abs(b.dx) : -Math.abs(b.dx);
    b.x = clamp(b.x, 14, 466);
  }
  if (b.y < 14) {
    b.dy = Math.abs(b.dy);
    b.y = 14;
  }
  if (b.dy > 0 && oldY <= 492 && b.y >= 492 && Math.abs(b.x - s.x) < half(s) + 6) {
    const angle = clamp(((b.x - s.x) / half(s)) * 1.05 + spin * 0.00045, -1.18, 1.18);
    pop(s, b.x, 500);
    if (s.catches && b === s.ball && !s.extra.length) {
      s.catches--;
      s.grip = clamp(b.x - s.x, -half(s), half(s));
      s.hold = 3;
      Object.assign(b, serve(s.x + s.grip));
    } else {
      b.dx = pace(s) * Math.sin(angle);
      b.dy = -pace(s) * Math.cos(angle);
      b.y = 492;
    }
    returned(s);
    return true;
  }
  if (s.shield && b.dy > 0 && b.y >= NET) {
    s.shield = 0;
    b.dy = -Math.abs(b.dy);
    b.y = NET;
    pop(s, b.x, NET, true);
  }
  if (b.y > 575) return false;
  strike(s, b);
  // Keep corner shots from settling into a nearly horizontal orbit, and every bubble at pace.
  const angle = clamp(Math.atan2(b.dx, Math.abs(b.dy)), -1.26, 1.26);
  b.dx = pace(s) * Math.sin(angle);
  b.dy = (b.dy < 0 ? -1 : 1) * pace(s) * Math.cos(angle);
  return true;
}

/** Seconds between the urchins a boss throws. */
export const volley = (tries: number) => 3.2 + Math.min(3, tries) * 0.6;

export function tick(s: Sea, input: Input, dt: number) {
  if (s.stage !== 'play') return;
  play(s, input, dt);
  // Wings that grow back to their usual width must not reach through a wall.
  s.x = clamp(s.x, half(s) + 8, 472 - half(s));
  if (resting(s.ball)) s.ball.x = clamp(s.x + s.grip, 14, 466);
}
function play(s: Sea, input: Input, dt: number) {
  const before = s.time;
  advance(s, dt);
  s.wide = decay(s.wide, dt);
  s.narrow = decay(s.narrow, dt);
  s.slow = decay(s.slow, dt);
  const dir = Number(!!down(input, 'right')) - Number(!!down(input, 'left'));
  const from = s.x;
  if (input.dragX?.length) {
    s.vx = 0;
    for (const dx of input.dragX) s.x = clamp(s.x + dx, half(s) + 8, 472 - half(s));
  } else {
    s.vx += (410 * dir - s.vx) * dt * 18;
    s.x = clamp(s.x + s.vx * dt, half(s) + 8, 472 - half(s));
  }
  for (const p of s.drops) {
    p.y += dt * 150;
    if (Math.abs(p.y - WINGS) < 14 && Math.abs(p.x - s.x) < half(s) + 8) {
      pop(s, p.x, p.y);
      p.y = 600;
      take(s, p.kind);
    }
  }
  s.drops = s.drops.filter((p) => p.y <= 564);
  for (const u of s.urchins) {
    u.y += dt * 140 * ease(s.tries);
    u.x = clamp(u.x + u.vx * dt, 20, 460);
    if (Math.abs(u.y - WINGS) < 12 && Math.abs(u.x - s.x) < half(s) + 6) {
      // An urchin pinches the wings short for a while. It never costs a serve.
      pop(s, u.x, u.y, true);
      u.y = 600;
      Object.assign(s, { narrow: 7, wide: 0, combo: 0 });
      s.x = clamp(s.x, half(s) + 8, 472 - half(s));
    }
  }
  s.urchins = s.urchins.filter((u) => u.y <= 564);
  if (resting(s.ball)) {
    const b = s.ball;
    b.x = clamp(s.x + s.grip, 14, 466);
    let go = !!down(input, 'a');
    if (s.hold) {
      s.hold = decay(s.hold, dt);
      // A caught bubble waits for a fresh press, so a held Serve key does not throw it at once.
      go = !!input.pressed.a || !s.hold;
    }
    if (!go) return;
    send(s, b, launch(s, dir));
    s.grip = s.hold = 0;
  }
  const every = volley(s.tries);
  if (s.boss && Math.floor(s.time / every) > Math.floor(before / every) && s.urchins.length < 6) {
    const y = bossY(s) + BOSS.h / 2;
    s.urchins.push({ x: bossX(s), y, vx: clamp((s.x - bossX(s)) / ((WINGS - y) / (140 * ease(s.tries))), -160, 160) });
  }
  // Keep impact spin, but never carry touch momentum into the following step.
  const spin = input.dragX?.length ? clamp((s.x - from) / dt, -410, 410) : s.vx;
  // Short substeps keep the 18px bubble from skipping a rounded corner at full speed.
  for (let j = 0; j < 3; j++) {
    for (const b of [s.ball, ...s.extra]) {
      if (resting(b)) continue;
      const lives = s.lives;
      const kept = fly(s, b, dt / 3, spin);
      // The tide took a serve: everything in the water is already gone.
      if (s.lives !== lives) return;
      if (!kept) {
        pop(s, b.x, 548, true);
        if (b !== s.ball) s.extra.splice(s.extra.indexOf(b), 1);
        else if (s.extra.length) s.ball = s.extra.shift()!;
        else return loseLife(s);
      }
      if (won(s)) return finish(s);
    }
  }
}

/** Play an unlocked reef from its beginning. The reef just lost keeps its count of tries. */
export function load(s: Sea, board: number) {
  if (!int(board, 0, Math.min(s.cleared, REEFS - 1))) return;
  const onward = s.stage === 'clear' && board === s.board + 1;
  const tries = board === s.board && s.stage !== 'clear' && s.stage !== 'done' ? s.tries : 0;
  Object.assign(
    s,
    // Sailing straight on keeps the score and serves; anywhere else is a fresh run.
    onward
      ? start(board, s.cleared, 0, s.best, Math.min(MAX_LIVES, s.lives + 1), s.score)
      : start(board, s.cleared, tries, s.best),
  );
}
/** Leave a pit stop: on to the next reef, or another go at this one. */
export function depart(s: Sea) {
  if (s.stage === 'clear') load(s, s.board + 1);
  else if (s.stage === 'lost') {
    s.tries = Math.min(99, s.tries + 1);
    load(s, s.board);
  }
}

// --- Saves ---------------------------------------------------------------------------
// The earlier game had three reefs, one bubble, two powers and no version number.
export type Legacy = Scene & {
  pierce?: number;
  bed: number;
  coral: string;
  lives: number;
  x: number;
  vx: number;
  wide: number;
  ball: Ball;
  pearls: (Point & { drill?: true })[];
};
const isLegacy = (s: unknown) => !!s && typeof s === 'object' && !('v' in s);
/** A finished game from before stays finished, exactly as it was saved. */
export function legacyResult(s: Legacy) {
  return !s.lives ? 'Out of serves' : s.bed === 2 && !shells(s.coral) ? 'Three reefs cleared!' : null;
}
/** Reefs finished, whatever the age of the save. */
export function progress(saved: unknown): number {
  const s = saved as Sea | Legacy;
  if ('v' in s) return s.cleared;
  return s.bed + Number(s.lives > 0 && !shells(s.coral));
}
/** Bring an unfinished old save up to date, in place. Anything else is left alone. */
export function upgrade(saved: unknown): Sea {
  const s = saved as Sea & Legacy;
  // Give such a save three returns of room rather than lose it.
  if ('v' in s && overrun(s)) s.sink = Math.max(0, patience(s) - 3);
  if (isLegacy(s) && legacyResult(s) === null) {
    const { bed, coral, lives, x, vx, wide, ball, pearls, fx, time } = s as Legacy;
    const pierce = (s as Legacy).pierce ?? 0;
    for (const key of Object.keys(s)) delete (s as unknown as Record<string, unknown>)[key];
    Object.assign(s, start(bed, bed, 0, 0, lives), {
      coral,
      x,
      vx,
      wide,
      pierce,
      ball,
      drops: pearls.slice(0, 3).map((p) => ({ x: p.x, y: p.y, kind: p.drill ? 'drill' : 'wide' })),
      fx,
      time,
    });
    const b = s.ball;
    if (!resting(b)) {
      const k = pace(s) / Math.hypot(b.dx, b.dy);
      b.dx *= k;
      b.dy *= k;
    }
  }
  return s;
}

const oldSpeed = (s: Legacy) => 290 + 35 * s.bed + Math.min(80, (shells(layout(s.bed)) - shells(s.coral)) * 3);
function validLegacy(s: Legacy) {
  const base = 'bed coral lives x vx wide ball pearls time fx';
  if (
    !(fields(s, base) || (fields(s, base + ' pierce') && int(s.pierce, 0, 3) && !(s.wide && s.pierce))) ||
    !scene(s) ||
    !int(s.bed, 0, 2) ||
    !int(s.lives, 0, 4) ||
    !num(s.wide, 0, 9) ||
    !num(s.x, half(s) + 8, 472 - half(s)) ||
    !num(s.vx, -410, 410) ||
    typeof s.coral !== 'string' ||
    layout(s.bed).length !== s.coral.length ||
    ![...s.coral].every((ch, i) => ch === '.' || ch === layout(s.bed)[i])
  )
    return false;
  const b = s.ball;
  return (
    fields(b, 'x y dx dy') &&
    num(b.x, 10, 470) &&
    num(b.y, 10, 580) &&
    num(b.dx, -500, 500) &&
    num(b.dy, -500, 500) &&
    ((!b.dx && !b.dy && b.x === s.x && b.y === 490) ||
      (Math.abs(b.dy) >= 75 && Math.abs(Math.hypot(b.dx, b.dy) - oldSpeed(s)) < 0.01)) &&
    list(
      s.pearls,
      12,
      (p) =>
        (fields(p, 'x y') || (Object.hasOwn(s, 'pierce') && fields(p, 'x y drill') && p.drill === true)) &&
        num(p.x, 30, 450) &&
        num(p.y, 90, 564),
    )
  );
}

const moving = (b: Ball) =>
  fields(b, 'x y dx dy') &&
  num(b.x, 10, 470) &&
  num(b.y, 10, 580) &&
  num(b.dx, -500, 500) &&
  num(b.dy, -500, 500) &&
  Math.abs(b.dy) >= 40 &&
  num(Math.hypot(b.dx, b.dy), 140, 500);

// The longest tide an earlier build allowed, so no count saved by one is higher.
const OLD_TIDE = 36;
/** A save from a slower tide may sit past today's shore. */
export const overrun = (s: Sea) => s.lives > 0 && patience(s) > 0 && floor(s) >= SHORE - 0.01;

/** Saves and imported backups are untrusted. */
export function valid(v: unknown): boolean {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  if (isLegacy(v)) return validLegacy(v as Legacy);
  const s = v as Sea;
  if (
    !fields(
      s,
      'v board cleared stage tries lives score best combo coral x vx ball extra drops urchins boss wide narrow slow catches pierce shield grip hold sink dropped taken fx time',
    ) ||
    s.v !== 2 ||
    !scene(s) ||
    !int(s.cleared, 0, REEFS) ||
    !int(s.board, 0, Math.min(s.cleared, REEFS - 1)) ||
    !['play', 'clear', 'lost', 'done'].includes(s.stage) ||
    !int(s.tries, 0, 99) ||
    !int(s.lives, 0, MAX_LIVES) ||
    !int(s.score, 0, 1e9) ||
    !int(s.best, s.score, 1e9) ||
    !int(s.combo, 0, 999) ||
    !num(s.wide, 0, 10) ||
    !num(s.narrow, 0, 7) ||
    (s.wide > 0 && s.narrow > 0) ||
    !num(s.slow, 0, 10) ||
    !int(s.catches, 0, 3) ||
    !int(s.pierce, 0, 3) ||
    !int(s.shield, 0, 1) ||
    !num(s.x, half(s) + 8, 472 - half(s)) ||
    !num(s.vx, -410, 410) ||
    !num(s.grip, -76, 76) ||
    !num(s.hold, 0, 3) ||
    !int(s.sink, 0, 200) ||
    !int(s.dropped, 0, 1e6) ||
    !int(s.taken, 0, 1e6) ||
    !int(s.boss, 0, bossBoard(s.board))
  )
    return false;
  const whole = layout(s.board);
  if (
    typeof s.coral !== 'string' ||
    s.coral.length !== whole.length ||
    ![...s.coral].every((ch, i) => ch === '.' || ch === whole[i] || (ch === 'R' && whole[i] === 'r'))
  )
    return false;
  return (
    (floor(s) < SHORE - 0.01 || !s.lives || (patience(s) > 0 && s.sink < OLD_TIDE)) &&
    (s.stage === 'lost') === (s.lives === 0) &&
    (s.stage === 'clear' || s.stage === 'done') === won(s) &&
    (s.stage !== 'clear' || (s.cleared > s.board && s.board < REEFS - 1)) &&
    (s.stage !== 'done' || (s.board === REEFS - 1 && s.cleared === REEFS)) &&
    (resting(s.ball)
      ? fields(s.ball, 'x y dx dy') && s.ball.y === 490 && num(s.ball.x, 14, 466) && !s.extra?.length
      : moving(s.ball) && !s.hold && !s.grip) &&
    list(s.extra, 2, moving) &&
    list(s.drops, 3, (p) => fields(p, 'x y kind') && num(p.x, 30, 450) && num(p.y, 40, 564) && typeof p.kind === 'string' && Object.hasOwn(powers, p.kind)) &&
    list(s.urchins, 6, (u) => fields(u, 'x y vx') && num(u.x, 20, 460) && num(u.y, 40, 564) && num(u.vx, -160, 160))
  );
}
