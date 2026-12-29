// Players for Reef Break. Each is handed the state and answers with one frame of input.
//   follow  keeps the wings under the bubble, a little inexactly, and never thinks about aim
//   casual  turns the wings so the bubble flies toward the lowest shell, a few pixels out
//   aimer   tries every return in its head first, the way a sharp player reads the angles
import type { Input } from '../src/contract';
import {
  BOSS, bossX, bossY, CELL, cellX, cellY, depart, half, resting, tick, WINGS, type Ball, type Sea,
} from '../src/action/reef-model';

export type Bot = (s: Sea) => Input;
const DT = 1 / 60;
export function random(seed: number) {
  let n = seed * 7919 + 3;
  return () => (n = (n * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}
export const none: Input = { held: {}, pressed: {} };
const press: Input = { held: {}, pressed: { a: true } };
const drag = (s: Sea, to: number, serve = false): Input => ({ ...(serve ? press : none), dragX: [to - s.x] });

const balls = (s: Sea) => [s.ball, ...s.extra].filter((b) => !resting(b));
/** The bubble that needs the wings first. */
function urgent(s: Sea): Ball {
  const soon = (b: Ball) => (b.dy > 0 ? (WINGS - b.y) / b.dy : 100 + b.y / -b.dy);
  return balls(s).sort((a, b) => soon(a) - soon(b))[0] ?? s.ball;
}
/** Where it will cross the wings if only the side walls get in its way. */
function landing(b: Ball) {
  if (b.dy <= 0) return b.x;
  const x = b.x - 14 + (b.dx * Math.max(0, 492 - b.y)) / b.dy,
    span = 452;
  const m = ((x % (2 * span)) + 2 * span) % (2 * span);
  return 14 + (m > span ? 2 * span - m : m);
}

export function follow(seed: number): Bot {
  const rnd = random(seed);
  let off = 0,
    frame = 0;
  return (s) => {
    if (resting(s.ball)) return press;
    if (frame++ % 40 === 0) off = (rnd() - 0.5) * 70;
    const d = urgent(s).x + off - s.x;
    return { held: { left: d < -8, right: d > 8 }, pressed: {} };
  };
}

export function mash(seed: number): Bot {
  const rnd = random(seed);
  let held: Input = none,
    frame = 0;
  return () => {
    if (frame++ % 12) return { held: held.held, pressed: {} };
    const key = (['left', 'right', 'up', 'down', 'a', 'b'] as const)[Math.floor(rnd() * 6)];
    return (held = { held: { [key]: true }, pressed: { [key]: true } });
  };
}

function target(s: Sea) {
  if (s.boss) return { x: bossX(s), y: bossY(s) + BOSS.h / 2 };
  // A sun is worth the most; failing that, whatever hangs lowest.
  for (const want of ['o', 'm']) {
    const i = s.coral.lastIndexOf(want);
    if (i >= 0) return { x: cellX(s, i) + CELL.w / 2, y: cellY(s, i) + CELL.h };
  }
  for (let i = s.coral.length - 1; i >= 0; i--)
    if (s.coral[i] !== '.') return { x: cellX(s, i) + CELL.w / 2, y: cellY(s, i) + CELL.h };
  return { x: 240, y: 100 };
}
export function casual(seed: number, noise = 10): Bot {
  const rnd = random(seed);
  let off = 0,
    rising = true;
  return (s) => {
    const b = resting(s.ball) ? s.ball : urgent(s);
    if (b.dy <= 0) rising = true;
    else if (rising) (rising = false), (off = (rnd() - 0.5) * 2 * noise);
    const at = resting(s.ball) ? s.ball.x : landing(b),
      to = target(s);
    const lean = Math.max(-1, Math.min(1, Math.atan2(to.x - at, 492 - to.y) / 1.05));
    if (resting(s.ball)) return { held: {}, pressed: { a: true } };
    return drag(s, at - lean * half(s) + off);
  };
}

const worth = (s: Sea) => [...s.coral].reduce((n, c) => n + (c === '.' ? 0 : c === 'r' ? 2 : 1), 0) + 2 * s.boss;
const clone = (s: Sea): Sea => ({
  ...s,
  ball: { ...s.ball },
  extra: s.extra.map((b) => ({ ...b })),
  drops: s.drops.map((b) => ({ ...b })),
  urchins: s.urchins.map((b) => ({ ...b })),
  fx: [],
});
export function aimer(): Bot {
  let lean = 0,
    plan = true;
  // Play one whole return forward, wings set at `at`, and score what it breaks.
  function trial(s: Sea, offset: number) {
    const t = clone(s),
      before = worth(t);
    let hit = false;
    for (let i = 0; i < 420 && t.stage === 'play' && t.lives === s.lives; i++) {
      const b = urgent(t);
      const coming = b.dy > 0;
      tick(t, drag(t, landing(b) - offset * half(t), resting(t.ball)), DT);
      if (coming && urgent(t).dy < 0) {
        if (hit) break;
        hit = true;
      }
    }
    if (t.lives < s.lives) return -1000;
    if (t.stage === 'clear' || t.stage === 'done') return 1000;
    // Nothing broken is still progress if it carries the bubble somewhere new.
    return (before - worth(t)) * 10 + (t.taken - s.taken) * 5;
  }
  return (s) => {
    const b = resting(s.ball) ? s.ball : urgent(s);
    if (b.dy < 0) plan = true;
    else if ((b.y > 300 || resting(s.ball)) && plan) {
      plan = false;
      let top = -Infinity;
      // Start somewhere different each time, so ties do not repeat one path for ever.
      for (let k = 0; k < 13; k++) {
        const o = (((k * 5 + Math.floor(s.time * 7)) % 13) - 6) / 6.6;
        const got = trial(s, o);
        if (got > top) (top = got), (lean = o);
      }
    }
    return drag(s, landing(b) - lean * half(s), resting(s.ball));
  };
}

/** Play on from reef to reef until the serves run out, the reefs do, or the time does. */
export function voyage(s: Sea, bot: Bot, minutes = 30, retry = false) {
  let frames = 0;
  const log: { board: number; tries: number; seconds: number; lives: number }[] = [];
  let began = 0;
  for (; frames < minutes * 3600 && s.stage !== 'done'; frames++) {
    if (s.stage === 'play') {
      tick(s, bot(s), DT);
      continue;
    }
    log.push({ board: s.board, tries: s.tries, seconds: (frames - began) * DT, lives: s.lives });
    began = frames;
    if (s.stage === 'lost' && !retry) break;
    depart(s);
  }
  return log;
}
