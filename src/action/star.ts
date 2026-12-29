import type { Cabinet, Outlook } from '../contract';
import { ground, outside, sow } from '../surround';
import { impacts, legend, still } from './arcade-ink';
import {
  advance,
  box,
  clamp,
  decay,
  down,
  eyes,
  fields,
  gleam,
  gold,
  int,
  ivory,
  line,
  list,
  mint,
  num,
  orange,
  oval,
  poly,
  pop,
  scene,
  wash,
  type Point,
  type Scene,
} from './kit';

type Drone = { slot: number; hp: number };
type Dive = { slot: number; lane: number; age: number };
type Sky = Scene & {
  dive?: Dive | null;
  open?: number;
  wave: number;
  hull: number;
  x: number;
  vx: number;
  safe: number;
  cooldown: number;
  charge: number;
  swarm: Drone[];
  bolts: Point[];
  seeds: (Point & { vx: number })[];
  fire: number;
  aim: number;
  scroll: number;
};
function fleet(wave: number) {
  return Array.from({ length: 12 + wave * 3 }, (_, slot) => ({
    slot,
    hp: wave === 3 && slot === 9 ? 4 : slot % 3 === 0 ? 2 : 1,
  }));
}
function nest(s: Sky, slot: number) {
  const col = Math.floor(slot / 3) - (3 + s.wave) / 2,
    row = slot % 3;
  return {
    x:
      240 +
      col * 55 +
      (s.wave === 3 ? Math.sign(col) * 8 : 0) +
      42 * Math.sin(s.time * (1 + s.wave * 0.23) + row * 0.43),
    y:
      62 +
      row * 50 +
      (s.wave === 3 && !col ? (row ? 28 : 21) : 0) +
      Math.abs(col) * 17 +
      Math.sin(s.time * 3 + col) * 8 +
      s.scroll,
  };
}
const warning = 0.9,
  flight = 1.55;
function position(s: Sky, slot: number) {
  const home = nest(s, slot),
    d = s.dive;
  if (!d || d.slot !== slot || d.age < warning) return home;
  // Dive to the marked lane, hook back on the far side, then rejoin the column.
  const t = (d.age - warning) / flight,
    arc = Math.sin(Math.PI * t);
  return {
    x: home.x + (d.lane - home.x) * arc * arc + 30 * Math.sin(2 * Math.PI * t) * arc,
    y: home.y + (508 - home.y) * arc * arc,
  };
}
const guarding = (s: Sky, d: Drone) => s.wave === 3 && (d.slot === 6 || d.slot === 12);
const sealed = (s: Sky) => !s.open && s.swarm.some((d) => guarding(s, d));
const heart = (s: Sky) => s.wave === 3 && s.swarm.some((d) => d.slot === 9);
function detach(s: Sky, d: Drone) {
  s.swarm.splice(s.swarm.indexOf(d), 1);
  if (s.aim === d.slot) s.aim = -1;
  if (s.dive?.slot === d.slot) s.dive = null;
}
function sortie(s: Sky, dt: number) {
  if (s.dive) {
    s.dive.age += dt;
    if (s.dive.age >= warning + flight) s.dive = null;
    return;
  }
  // The first pass comes from a flank; subsequent sorties alternate sides.
  const gap = 6 - s.wave * 0.6,
    beat = Math.floor((s.time - 2.4 + 1e-6) / gap);
  if (beat < 0 || s.time - 2.4 - beat * gap >= dt - 1e-6) return;
  const tips = s.swarm.filter(
    (d) =>
      d.slot % 3 &&
      s.aim !== d.slot &&
      position(s, d.slot).y < 345 &&
      !s.swarm.some((o) => o.slot > d.slot && Math.floor(o.slot / 3) === Math.floor(d.slot / 3)),
  );
  if (!tips.length) return;
  const slot = (beat % 2 ? tips.at(-1)! : tips[0]).slot;
  s.dive = { slot, age: 0, lane: clamp(s.x, 32, 448) };
}
function round(wave: number, hull: number): Sky {
  return {
    wave,
    hull,
    dive: null,
    open: 0,
    x: 240,
    vx: 0,
    safe: 1.5,
    cooldown: 0,
    charge: 0,
    swarm: fleet(wave),
    bolts: [],
    seeds: [],
    fire: 1.4,
    aim: -1,
    scroll: 0,
    time: 0,
    fx: [],
  };
}
export const star: Cabinet<Sky> = {
  id: 'star',
  name: 'Star Patrol',
  modes: ['solo'],
  minutes: '1–3 min',
  blurb: 'Outfly a rain of comet seeds.',
  width: 480,
  height: 560,
  controls: { left: 'Left', right: 'Right', a: 'Fire', b: 'Pulse' },
  pitch:
    'Hunt diving sky beetles through three constellations. Shoot the crown’s guards or spend a Pulse to crack its shield.',
  rules: [
    'Steer left or right and hold Fire (Space). By touch, hold anywhere to fire and drag to steer. Orange armor takes two hits. Gold sights warn of a seed shot. The striped dive lane locks on your position: move out or shoot down the diver.',
    'Six hits charge Pulse (X or the Pulse button). It clears seeds, shields you briefly and knocks down a beetle already diving. Charge carries between waves. Wave two fires paired seeds.',
    'In the last wave two diamond guards shield the crowned heart. Destroy both, or Pulse to expose the heart for three seconds. Its four lights show health. Kill it first to disable the guards. Watch for its fan of seeds.',
    'Lose one of four hull points to a hit or a formation crossing the flight line. Clear all three waves to win.',
  ],
  hint: 'Hold Fire · Dodge striped lanes · X: Pulse',
  initial: () => round(1, 4),
  valid(v) {
    const s = v as Sky;
    const base = 'wave hull x vx safe cooldown charge swarm bolts seeds fire aim scroll time fx';
    if (
      !(fields(s, base) || fields(s, base + ' dive open')) ||
      !scene(s) ||
      !int(s.wave, 1, 3) ||
      !int(s.hull, 0, 4) ||
      !num(s.x, 22, 458) ||
      !num(s.vx, -335, 335) ||
      !num(s.safe, 0, 1.5) ||
      !num(s.cooldown, 0, 0.16) ||
      !int(s.charge, 0, 6) ||
      !num(s.fire, 0, 1.4) ||
      !num(s.scroll, 0, 430)
    )
      return false;
    const n = 12 + s.wave * 3;
    return (
      list(
        s.swarm,
        n,
        (d) =>
          fields(d, 'slot hp') &&
          int(d.slot, 0, n - 1) &&
          int(d.hp, 1, s.wave === 3 && d.slot === 9 && Object.hasOwn(s, 'open') ? 4 : d.slot % 3 ? 1 : 2),
      ) &&
      new Set(s.swarm.map((d) => d.slot)).size === s.swarm.length &&
      (!Object.hasOwn(s, 'dive') ||
        (num(s.open, 0, 3) &&
          (s.dive === null ||
            (fields(s.dive, 'slot lane age') &&
              num(s.dive!.age, 0, warning + flight) &&
              num(s.dive!.lane, 32, 448) &&
              int(s.dive!.slot, 1, n - 1) &&
              s.dive!.slot % 3 !== 0 &&
              s.swarm.some((d) => d.slot === s.dive!.slot))))) &&
      (s.aim === -1 || s.swarm.some((d) => d.slot === s.aim)) &&
      list(s.bolts, 10, (b) => fields(b, 'x y') && num(b.x, 22, 458) && num(b.y, -12, 490)) &&
      list(
        s.seeds,
        18,
        (b) => fields(b, 'x y vx') && num(b.x, -20, 500) && num(b.y, 0, 575) && num(b.vx, -110, 110),
      )
    );
  },
  result: (s) => (!s.hull ? 'Patrol grounded' : !s.swarm.length && s.wave === 3 ? 'Clear skies!' : null),
  status: (s) =>
    `${heart(s) ? (sealed(s) ? 'Guarded' : s.open ? 'Open ' + Math.ceil(s.open) + 's' : 'Open core') : s.dive ? 'Dive!' : 'Wave ' + s.wave + '/3'} · Hull ${s.hull} · Pulse ${s.charge === 6 ? 'ready' : s.charge + '/6'}`,
  tick(s, input, dt) {
    if (star.result(s)) return;
    s.dive ??= null;
    s.open = decay(s.open ?? 0, dt);
    advance(s, dt);
    sortie(s, dt);
    s.safe = decay(s.safe, dt);
    s.cooldown = decay(s.cooldown, dt);
    const dir = Number(!!down(input, 'right')) - Number(!!down(input, 'left'));
    if (input.dragX?.length) {
      s.vx = 0;
      for (const dx of input.dragX) s.x = clamp(s.x + dx, 22, 458);
    } else {
      s.vx += (335 * dir - s.vx) * dt * 15;
      s.x = clamp(s.x + s.vx * dt, 22, 458);
    }
    if (down(input, 'a') && !s.cooldown && s.bolts.length < 10) {
      s.bolts.push({ x: s.x, y: 487 });
      s.cooldown = 0.16;
    }
    if (down(input, 'b') && s.charge === 6) {
      for (const seed of s.seeds) pop(s, seed.x, seed.y);
      if (s.dive && s.dive.age >= warning) {
        const slot = s.dive.slot;
        const d = s.swarm.find((d) => d.slot === slot)!;
        const p = position(s, d.slot);
        pop(s, p.x, p.y, true);
        detach(s, d);
      }
      if (heart(s)) s.open = 3;
      s.seeds = [];
      s.safe = 1.5;
      s.charge = 0;
      pop(s, s.x, 508);
    }
    s.scroll += dt * (5 + s.wave * 1.5);
    for (const b of s.bolts) {
      b.y -= dt * 560;
      const d = s.swarm.find((d) => {
        const { x, y } = position(s, d.slot);
        const core = s.wave === 3 && d.slot === 9;
        return Math.abs(x - b.x) < (core ? 30 : 20) && Math.abs(y - b.y) < (core ? 27 : 19);
      });
      if (d) {
        if (s.wave === 3 && d.slot === 9 && sealed(s)) {
          pop(s, b.x, b.y);
          b.y = -20;
          continue;
        }
        pop(s, b.x, b.y, true);
        b.y = -20;
        d.hp--;
        s.charge = Math.min(6, s.charge + 1);
        if (!d.hp) {
          detach(s, d);
          // Breaching the heart during a Pulse short-circuits any remaining guards.
          if (s.wave === 3 && d.slot === 9)
            for (const g of s.swarm.filter((g) => guarding(s, g))) {
              const p = position(s, g.slot);
              pop(s, p.x, p.y, true);
              detach(s, g);
            }
        }
      }
    }
    s.bolts = s.bolts.filter((b) => b.y >= -12);
    if (!s.swarm.length) {
      if (s.wave < 3) Object.assign(s, round(s.wave + 1, s.hull), { charge: s.charge });
      return;
    }
    s.fire = decay(s.fire, dt);
    if (s.fire < 0.42 && s.aim === -1) {
      // Only column tips shoot, apart from the exposed heart’s fan.
      const tips = s.swarm.filter(
        (d) => !s.swarm.some((o) => o.slot > d.slot && Math.floor(o.slot / 3) === Math.floor(d.slot / 3)),
      );
      s.aim = heart(s) && !sealed(s) && s.time % 2 < 1 ? 9 : tips[Math.floor(s.time * 7) % tips.length].slot;
    }
    if (!s.fire) {
      const { x, y } = position(s, s.aim);
      const spread = s.wave === 3 && s.aim === 9 ? [-78, 0, 78] : s.wave === 2 ? [-38, 38] : [0];
      const room = 110 - spread.at(-1)!;
      const aim = clamp((s.x - x) * 0.55, -room, room);
      for (const offset of spread)
        if (s.seeds.length < 18) s.seeds.push({ x: clamp(x, 0, 480), y, vx: clamp(aim + offset, -110, 110) });
      s.aim = -1;
      s.fire = 1.02 - 0.15 * s.wave;
    }
    let hit = false;
    for (const b of s.seeds) {
      b.y += dt * (160 + s.wave * 33);
      b.x += dt * b.vx;
      if (Math.hypot(b.x - s.x, b.y - 508) < 20) {
        b.y = 600;
        hit = true;
      }
    }
    s.seeds = s.seeds.filter((b) => b.x >= -20 && b.x <= 500 && b.y <= 575);
    if (s.dive) {
      const { x, y } = position(s, s.dive.slot);
      if (Math.hypot(s.x - x, 508 - y) < 33) hit = true;
    }
    const breach = s.swarm.some((d) => nest(s, d.slot).y >= 479);
    if (breach || (hit && !s.safe)) {
      s.hull--;
      pop(s, s.x, 508, true);
      s.safe = 1.5;
      s.scroll = 0;
      s.seeds = [];
      s.dive = null;
    }
  },
  surround: {
    key: (s) => (still() ? s.wave : undefined),
    paint: (c, s, v) => heavens(c, s.wave, still() ? 0 : s.time, v),
  },
  paint(c, s) {
    const t = still() ? 0 : s.time;
    heavens(c, s.wave, t);
    const d = s.dive;
    if (s.time < 1.45 && s.wave < 3)
      legend(c, 240, 22, s.wave === 1 ? 'Patrol  ·  Hold Fire' : 'Double seed shots', ivory, 226);
    if (d) {
      const a = position(s, d.slot),
        wind = d.age < warning;
      box(c, d.lane - 23, 0, 46, 540, 14, '#ff79432b');
      for (const sign of [-1, 1]) line(c, '#ffb6539c', 2, d.lane + sign * 22, 12, d.lane + sign * 22, 535);
      for (let y = 278; y < 500; y += 42) line(c, '#ffba50b5', 4, d.lane - 8, y, d.lane, y + 8, d.lane + 8, y);
      if (wind) line(c, '#ffdf83ad', 2, a.x, a.y, d.lane, 360, d.lane, 502);
      oval(c, d.lane, 508, 24, 14, 'transparent', gold, 3);
      if (wind) legend(c, d.lane > 240 ? d.lane - 92 : d.lane + 92, 412, 'DIVE ↓', gold, 112);
    }
    if (heart(s)) {
      const a = position(s, 9);
      for (const g of s.swarm.filter((d) => guarding(s, d))) {
        const b = position(s, g.slot);
        if (!s.open) line(c, '#8bd8fa', 3, a.x, a.y, b.x, b.y);
      }
      legend(
        c,
        240,
        18,
        sealed(s) ? 'Hit ◆ guards or Pulse' : s.open ? `CORE OPEN  ${Math.ceil(s.open)}s` : 'CORE OPEN',
        sealed(s) ? ivory : mint,
        262,
      );
    }
    for (const drone of s.swarm) {
      const { x, y } = position(s, drone.slot),
        core = s.wave === 3 && drone.slot === 9;
      c.save();
      c.translate(x, y);
      if (drone.slot === s.aim) {
        oval(c, 0, 0, 24, 22, '#ffbd4433', gold, 3);
        gleam(c, 0, 24, 11, gold);
      }
      if (d?.slot === drone.slot) oval(c, 0, 0, 27, 24, 'transparent', orange, 3);
      if (core) {
        c.scale(1.35, 1.35);
        if (sealed(s)) {
          for (const k of [-1, 1]) poly(c, '#5aa2ed', 0, -22, k * 27, -8, k * 20, 15, 0, 28);
          line(c, ivory, 2, -23, -8, -16, 14, 0, 24, 16, 14, 23, -8);
        } else oval(c, 0, 0, 24, 24, '#75ffdc44', mint, 3);
      }
      c.rotate(Math.sin(t * 3 + drone.slot) * 0.1);
      beetle(c, drone, core, guarding(s, drone), t, s.wave);
      if (core) for (let j = 0; j < 4; j++) box(c, j * 9 - 17, 19, 7, 5, 2, j < drone.hp ? mint : '#5a3849');
      c.restore();
    }
    for (const { x, y } of s.bolts) {
      box(c, x - 4, y - 10, 8, 22, 4, '#20b6d6');
      line(c, ivory, 4, x, y - 9, x, y + 5);
      gleam(c, x, y - 9, 6);
    }
    for (const { x, y, vx } of s.seeds) {
      c.save();
      c.translate(x, y);
      c.rotate(-Math.atan2(vx, 160 + 33 * s.wave));
      poly(c, '#a6154b', -9, 0, 0, -24, 9, 0);
      oval(c, 0, 0, 8, 9, orange, '#571541', 2);
      oval(c, 0, 1, 6, 7, gold);
      gleam(c, 0, 2, 6);
      c.restore();
    }
    c.save();
    c.translate(s.x, 508);
    if (s.safe) oval(c, 0, 0, 33, 33, '#6becff2a', mint, 2);
    for (let i = 0; i < 6; i++) {
      const a = (i - 2.5) * 0.42;
      oval(c, Math.sin(a) * 36, Math.cos(a) * 36, 4, 4, i < s.charge ? mint : '#373462', '#111c36', 1);
    }
    if (s.charge === 6) {
      oval(c, 0, 0, 37, 37, 'transparent', mint, 2);
      // Keep the ready flag below the flight line and out of the path of live seeds.
      legend(c, s.x < 240 ? 64 - s.x : 416 - s.x, 30, 'PULSE', mint, 102);
    }
    c.rotate(s.vx / 1600);
    for (const k of [-1, 1]) {
      c.save();
      c.scale(k, 1);
      poly(c, orange, 7, 13, 15, 13, 11, 29 + 3 * Math.sin(t * 19));
      poly(c, ivory, 9, 13, 13, 13, 11, 23);
      // Carved feather plates and outriggers on the patrol ship.
      poly(c, '#101c3c', 0, -21, 28, 6, 24, 19, 0, 13);
      poly(c, '#dae9fb', 2, -15, 25, 6, 22, 15, 2, 9);
      poly(c, ivory, 5, -13, 24, 6, 5, 2);
      poly(c, orange, 15, -4, 24, 6, 22, 12, 16, 9);
      line(c, '#215277', 3, 12, 1, 12, 12);
      c.restore();
    }
    oval(c, 0, -1, 11, 21, gold, '#132442', 2);
    oval(c, 0, -6, 8, 11, '#0d3f64');
    oval(c, -2, -9, 4, 5, mint);
    gleam(c, -4, -12, 4);
    line(c, orange, 3, -6, 10, 0, 14, 6, 10);
    c.restore();
    impacts(c, s);
  },
};

function beetle(c: CanvasRenderingContext2D, d: Drone, core: boolean, guard: boolean, t: number, wave: number) {
  const ink = '#1b153b',
    shell = d.hp === 2 ? orange : ['#9778e4', '#36a3bd', '#d94a88'][wave - 1];
  for (const k of [-1, 1]) {
    c.save();
    c.scale(k, 1);
    line(c, ink, 3, 7, 3, 16, 11, 18, 9);
    line(c, ivory, 1.7, 6, -7, 10, -16, 15, -17);
    c.rotate(0.16 * Math.cos(t * 7 + d.slot));
    poly(c, '#1a224a', 4, 1, 18, -15, 26, -14, 20, 1, 9, 7);
    poly(c, guard ? gold : '#9cefea', 5, 0, 18, -13, 24, -12, 17, 0, 10, 5);
    line(c, '#5085ac', 1.4, 10, 2, 19, -8);
    c.restore();
  }
  oval(c, 0, -1, 14, 16, shell, ink, 2.5);
  oval(c, -4, -7, 6, 4, '#ffffff66', undefined, 0, -0.6);
  oval(c, 0, 7, 12, 8, ink);
  eyes(c, 0, 7, 5, ivory);
  if (core) {
    for (const k of [-1, 1]) {
      c.save();
      c.scale(k, 1);
      poly(c, '#241233', 8, -9, 31, -22, 27, 3, 10, 16);
      poly(c, '#e64963', 10, -8, 29, -20, 24, 2, 13, 12);
      line(c, gold, 2, 13, -5, 26, -15, 20, 1, 14, 6);
      oval(c, 17, -3, 3, 4, ivory);
      c.restore();
    }
    poly(c, gold, -15, -10, -18, -25, -7, -18, 0, -30, 7, -18, 18, -25, 15, -10);
    oval(c, 0, -6, 9, 9, mint, ink);
    gleam(c, 0, -6, 7);
  } else if (guard) {
    poly(c, ivory, -11, -5, 0, -16, 11, -5, 0, 5);
    poly(c, '#326cda', -7, -5, 0, -12, 7, -5, 0, 1);
  } else if (d.hp === 2) line(c, gold, 4, -10, -4, 0, 0, 10, -4);
  else for (const k of [-1, 1]) oval(c, 6 * k, -4, 3, 4, mint);
}
const sky: Outlook = { left: 0, top: 0, right: 480, bottom: 560 };
// The stars wrap in the field's own period, so one that falls out of the bottom of the
// sky keeps falling through the space around it.
function heavens(c: CanvasRenderingContext2D, w: number, t: number, v: Outlook = sky) {
  const beyond = v !== sky;
  const night = ['#100f36', '#082343', '#27113b'][w - 1],
    dusk = ['#5b377d', '#12657b', '#9c405c'][w - 1];
  if (beyond) {
    const g = c.createLinearGradient(0, 0, 0, 560);
    g.addColorStop(0, night);
    g.addColorStop(1, dusk);
    ground(c, v, g);
    if (v.top < 0) {
      // Thinner air: a drift of dust and far-off suns above the patrol.
      const d = sow(19 + w),
        wide = v.right - v.left;
      for (let i = 0; i < 9; i++) {
        const a = v.left + d() * wide,
          b = v.top + d() * (-v.top - 60),
          r = Math.min(60 + d() * 80, -b);
        if (r < 12) continue;
        const mist = c.createRadialGradient(a, b, 4, a, b, r);
        mist.addColorStop(0, dusk + '66');
        mist.addColorStop(1, dusk + '00');
        c.fillStyle = mist;
        c.fillRect(a - r, b - r, 2 * r, 2 * r);
      }
    }
  } else wash(c, 560, night, dusk);
  const x = [395, 73, 240][w - 1],
    y = w === 3 ? 240 : 304,
    r = w === 3 ? 177 : 122;
  c.save();
  c.translate(x, y);
  c.rotate(w === 1 ? -0.42 : 0.36);
  if (w !== 2) oval(c, 0, 0, r * 1.47, 32, 'transparent', '#d28d9b8a', 13);
  oval(c, 0, 0, r, r, w === 2 ? '#5b95a2' : '#9c4e78');
  oval(c, 9, -9, r - 12, r - 12, w === 2 ? '#7cc0b6' : '#cf786e');
  if (w === 1) {
    for (let j = -3; j <= 3; j++)
      oval(c, 10, j * 29 - 9, Math.sqrt((r - 12) ** 2 - (29 * j) ** 2), 6, '#ffd29052');
  } else if (w === 2) {
    for (let j = 0; j < 7; j++)
      oval(c, ((j * 53) % 135) - 60, ((j * 37) % 116) - 66, 9 + j, 5 + j, '#488498', '#a4ded0', 2);
  } else {
    for (let j = 0; j < 3; j++) oval(c, 0, 0, r - j * 12, r - j * 12, 'transparent', '#ffbb6f', 3);
    oval(c, -8, 6, r - 21, r - 21, night, '#f58d5c', 5);
  }
  if (w !== 2) line(c, '#ffbc8670', 7, -r * 1.45, 5, -r, 25, 0, 34, r, 25, r * 1.45, 5);
  if (w === 1) {
    for (let i = 0; i < 13; i++) {
      const a = i * 7 - 84,
        b = Math.sqrt(98 ** 2 - a * a);
      line(c, '#76235250', 2, -b + 3, a + 8, -b * 0.3, a + 14, b * 0.4, a + 10, b, a + 4);
    }
    oval(c, -37, 46, 33, 12, '#9e426e', gold, 2, -0.15);
    oval(c, -41, 44, 19, 6, '#ee9c72');
    line(c, '#ffd98394', 3, -179, 16, -147, 25, -69, 38, 67, 40, 145, 24, 179, 14);
  }
  c.restore();
  for (let i = 0; i < 90; i++) {
    const a0 = (i * 103) % 480,
      b0 = (i * 173 + t * (10 + (i % 4) * 12)) % 560;
    for (let a = a0 + 480 * Math.ceil((v.left - a0) / 480); a <= v.right; a += 480)
      for (let b = b0 + 560 * Math.ceil((v.top - b0) / 560); b <= v.bottom; b += 560) {
        if (beyond && !outside(a, b, 480, 560, -8)) continue;
        if (i % 11 === 0) gleam(c, a, b, 5);
        else box(c, a, b, 2, 2 + (i % 3), 1, '#fff8d880');
      }
  }
  const floor = Math.max(560, v.bottom);
  const first = beyond ? Math.floor(v.left / 76) - 1 : 0,
    last = beyond ? Math.ceil(v.right / 76) + 2 : 8;
  for (let j = 0; j < 3; j++)
    for (let i = first; i < last; i++) {
      const a = i * 76 - 30 - j * 13,
        b = 410 + j * 50 + 33 * Math.sin(i * 3.7 + j) - Math.min(330, Math.abs(240 - a)) * 0.37;
      const ink = [night + '4a', night + '8a', night][j];
      if (w === 2) {
        for (let k = 0; k < 4; k++)
          poly(c, ink, a + k * 17, b + 10 * (k % 2), a + 24 + k * 17, b + 91, a - 17 + k * 18, b + 95);
        box(c, a - 10, b + 84, 85, floor - 560 + 172, 0, ink);
      } else {
        poly(
          c,
          ink,
          a - 85,
          floor,
          a - 78,
          b + 69,
          a - 28,
          b + 46,
          a,
          b,
          a + 30,
          b + 40,
          a + 91,
          b + 95,
          a + 91,
          floor,
        );
        poly(c, dusk + '8c', a, b, a + 30, b + 40, a + 6, b + 24, a + 2, b + 39, a - 9, b + 15);
        if (w === 3) {
          line(c, '#ffa86670', 3, a, b, a - 14, b + 33, a - 32, b + 41);
          gleam(c, a, b, 5, gold);
        }
      }
    }
  if (beyond) {
    // Below the flight line the range drops away into its own shadow.
    const deep = c.createLinearGradient(0, 560, 0, Math.max(561, v.bottom));
    deep.addColorStop(0, night + '00');
    deep.addColorStop(1, ['#080720', '#041426', '#160718'][w - 1]);
    c.fillStyle = deep;
    c.fillRect(v.left, 560, v.right - v.left, v.bottom - 558);
    for (const [from, to] of [[0, v.left], [480, v.right]]) {
      if (Math.abs(to - from) < 3) continue;
      const fade = c.createLinearGradient(from, 0, to, 0);
      fade.addColorStop(0, '#bfffee55');
      fade.addColorStop(1, '#bfffee00');
      c.fillStyle = fade;
      c.fillRect(Math.min(from, to), 478.25, Math.abs(to - from), 1.5);
    }
    return;
  }
  line(c, '#bfffee55', 1.5, 0, 479, 480, 479);
}
