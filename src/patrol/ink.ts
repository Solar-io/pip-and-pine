import { clamp, line, oval, poly, type Ink } from '../action/kit';
import { still } from '../action/arcade-ink';
import { H, W, maxHull, duration, type Enemy, type Hazard, type Mission, type Patrol, type Shot, type Tell } from './model';
import { bone, brass, cut, dark, ice, light, slab, tau, tint } from './ink-brush';
import { enemy, patrolPlane } from './ink-craft';
import type { Outlook } from '../contract';
import { horizon, scenery } from './scenery';

const danger = '#ff472e', warn = '#ffda51';
function words(c: Ink, x: number, y: number, text: string, size: number, width: number, color = bone) {
  c.font = `800 ${size}px system-ui,sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(text, x, y, width);
}

function instruments(c: Ink, s: Patrol, m: Mission, boss: Enemy | undefined, sealed: boolean) {
  slab(c, tint(c, 0, 0, 0, 64, '#061c29', '#0a202fe8', '#08192e00'), 0, 0, W, 64);
  const n = maxHull(s), width = 104 / n, hull = s.hull <= 1 ? '#ff7153' : '#83f7b4';
  slab(c, hull, 13, 15, 19, 7); slab(c, hull, 19, 9, 7, 19);
  for (let i = 0; i < n; i++) {
    const x = 38 + i * width;
    cut(c, i < s.hull ? hull : '#364652', '#bbcbd269', 1, x + 3, 11, x + width, 11, x + width - 3, 26, x, 26);
  }
  if (s.power) {
    const { kind, left } = s.power;
    const color = kind === 'surge' ? '#ffe358' : ice;
    cut(c, dark, color, 2, 148, 43, 332, 43, 322, 74, 158, 74);
    words(c, 240, 56, `${kind === 'surge' ? 'SURGE' : 'AEGIS'}  ${Math.ceil(left)}s`, 20, 146, color);
    slab(c, color, 162, 68, 156 * left / duration[kind], 4);
  }
  const hint = s.tell?.kind;
  const cleared = s.phase === 'won' || s.phase === 'dock';
  const name = cleared ? 'Crown down' : boss ? m.boss : `Flight ${s.mission + 1} / 10`;
  words(c, 252, 19, name, 18, 204);
  words(c, 415, 19, `${s.kills} down`, 18, 106);
  const pct = cleared ? 1 : boss ? boss.hp / boss.max : s.time / m.duration;
  slab(c, dark, 12, 33, 456, 8);
  slab(c, boss ? sealed ? ice : '#ff7751' : brass, 13, 34, clamp(pct, 0, 1) * 454, 6);
  for (let i = 1; i < 10; i++) slab(c, dark, 12 + i * 45.6, 33, 2, 8);
  const call = hint && s.tell!.age < 0 ? {
    lance: 'Lance · leave the lane', rush: 'Rush · dodge aside', fan: 'Fan shot', ring: 'Seed ring', guard: 'Guard pulse',
  }[hint] : sealed ? 'Hit guards or use Pulse' : boss && s.open > 0 ? `Open · ${Math.ceil(s.open)}s` : '';
  if (call && !cleared) {
    cut(c, dark, '#cca04c', 1, 111, 41, 369, 41, 359, 63, 121, 63);
    words(c, 240, 52, call, 16, 227, hint ? warn : ice);
  }
}

function lane(c: Ink, x: number, y: number, r: number, age: number, t: number) {
  const wind = age < 0;
  slab(c, wind ? '#ffb11c36' : tint(c, x - r, 0, x + r, 0, '#ff231996', '#ffa223ca', '#ff2418b3'), x - r, y, r * 2, H - y);
  for (const k of [-1, 1]) {
    const edge = x + k * r;
    line(c, '#4b130fa1', 5, edge, y, edge, H);
    line(c, wind ? warn : '#fff5ac', 2.5, edge, y, edge, H);
    if (!wind) line(c, '#fff0ae80', 3, edge - 6 * k, y, edge - 6 * k, H);
  }
  for (let j = y + (t * (wind ? 75 : 230)) % 46; j < H; j += 46) {
    if (wind) line(c, '#ffde61dc', 3.5, x - 10, j, x, j + 8, x + 10, j);
    else poly(c, '#fff3bbce', x, j, x + 6, j + 14, x, j + 43, x - 6, j + 16);
  }
}

function hazard(c: Ink, h: Hazard, t: number) {
  const { x, y, r, age, kind } = h, wind = age < 0;
  if (kind === 'vent') return lane(c, x, 0, r, age, t);
  if (kind === 'gate') {
    const cy = wind ? Math.max(y, 69) : y;
    for (const sign of [-1, 1]) {
      c.save(); c.translate(x + r * sign, cy); c.scale(sign, 1);
      slab(c, wind ? '#ff9f1a55' : '#662639', 0, -9, W, 18);
      line(c, wind ? warn : danger, 3, 0, -9, W, -9);
      line(c, wind ? warn : danger, 3, 0, 9, W, 9);
      for (let u = 8; u < W; u += 24) line(c, '#ffdf7cb3', 5, u + 6, -5, u, 5);
      if (!wind) line(c, bone, 2, 0, 0, W, 0);
      cut(c, dark, brass, 2, 0, -16, 12, -10, 12, 10, 0, 16);
      line(c, ice, 3, -7, -6, -13, 0, -7, 6);
      c.restore();
    }
    return;
  }
  c.save(); c.translate(x, wind ? Math.max(y, 69) : y);
  if (kind === 'repair') {
    const size = Math.max(r, 14);
    light(c, 0, 0, size * 2, '#73ffb1cb');
    oval(c, 0, 0, size, size, '#006648', '#a9ffcd', 3);
    slab(c, bone, -9, -3, 18, 6); slab(c, bone, -3, -9, 6, 18);
  } else if (kind === 'mine') {
    // A drifting sea urchin folds its legs before the fuse runs out. The
    // static outer rim is the blast boundary; inner ring counts down to zero.
    if (age >= 3 - 1e-8) {
      oval(c, 0, 0, 90, 90, '#ff2b2352', warn, 3);
      oval(c, 0, 0, 90 * Math.max(0, 4 - age), 90 * Math.max(0, 4 - age), 'transparent', bone, 2);
      for (let i = 0; i < 8; i++) {
        c.rotate(tau / 8);
        poly(c, warn, -6, -94, 6, -94, 0, -80);
      }
    }
    c.rotate(t * 1.2);
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8);
      cut(c, '#df3b36', dark, 2, -5, -13, 0, -29, 5, -13);
    }
    oval(c, 0, 0, 18, 18, dark, danger, 3);
    oval(c, 0, 0, 12, 12, age >= 3 - 1e-8 ? warn : danger, bone, 2);
    c.restore();
    words(c, x, y, '!', 20, 16, dark);
    return;
  } else if (kind === 'courier') {
    // Three linked mail kites. Only the lead lantern has a ring to catch.
    for (const d of [44, 22, 0]) {
      const u = Math.sin(d * .08 + t * 2) * (d / 4), v = -d;
      if (d) line(c, brass, 2, u, v, 0, 0);
      const k = d ? 8 : 16;
      cut(c, '#633891', bone, 2, u-k, v, u, v-k, u+k, v, u, v+k);
      line(c, '#f6c7ff', 3, u-k, v, u, v+k*.5, u+k, v);
    }
    oval(c, 0, 0, 19, 19, 'transparent', brass, 2.5);
  } else if (kind === 'surge' || kind === 'aegis') {
    const surge = kind === 'surge', color = surge ? warn : ice;
    light(c, 0, 0, 48, surge ? '#ffb615ed' : '#1ee7ffed');
    // Split brass vanes around a storm cell; enamel crest for the shield.
    for (const sign of [-1, 1]) {
      c.save(); c.scale(sign, 1);
      cut(c, brass, dark, 2, 13, -8, 32, -17, 27, -4, 14, 5);
      cut(c, bone, dark, 2, 14, 5, 27, 0, 20, 11, 11, 13);
      c.restore();
    }
    cut(c, dark, color, 3, 0, -25, 20, -12, 20, 12, 0, 25, -20, 12, -20, -12);
    if (surge) {
      poly(c, warn, 0, -17, 10, -17, 2, -3, 12, -3, -6, 18, -2, 3, -12, 3);
      line(c, bone, 2, 1, -15, -9, 1, -3, 1);
    } else {
      cut(c, '#146499', color, 3, 0, -15, 13, -10, 10, 5, 0, 16, -10, 5, -13, -10);
      poly(c, ice, 0, -11, 0, 11, -7, 3, -9, -7);
    }
  } else {
    c.rotate(t * .65 + x);
    c.scale(r / 20, r / 20);
    const cracks = 4 - (h.hp ?? 4);
    cut(c, '#594455', cracks === 3 ? danger : '#ffb146', 2.7, -20, 0, -14, -14, -2, -20, 13, -16, 20, -3, 17, 11, 6, 20, -9, 17, -17, 9);
    poly(c, '#b28978', -18, -1, -13, -13, -2, -18, 9, -15, 3, -8, -10, 2);
    poly(c, '#2a283d', -15, 7, -8, 6, 0, 14, 12, 6, 16, -1, 15, 10, 5, 18, -8, 15);
    oval(c, -6, -5, 4, 3, '#544153');
    for (let i = 0; i < cracks; i++) {
      c.rotate(tau / 3);
      line(c, dark, 5, 8, -16, 1, -9, 5, -6, 0, 0);
      line(c, cracks === 3 ? bone : brass, 2.3, 8, -16, 1, -9, 5, -6, 0, 0);
      line(c, danger, 1.6, 4, -7, 11, -5, 13, -8);
    }
    if (cracks === 3) oval(c, 0, 0, 4, 4, warn, danger, 2);
  }
  c.restore();
}

function telegraph(c: Ink, a: Tell, b: Enemy, t: number) {
  const { x, y, kind, age } = a, wind = age < 0;
  if (kind === 'lance') return lane(c, x, 0, 28, age, t);
  const dx = x - b.x, dy = y - b.y, angle = Math.atan2(dy, dx);
  if (kind === 'rush') {
    line(c, '#f63c274c', 86, b.x, b.y, x, y);
    line(c, '#491328ad', 5, b.x, b.y, x, y);
    line(c, wind ? warn : bone, 2.5, b.x, b.y, x, y);
    oval(c, x, y, 43, 43, '#ff522829', warn, 2.5);
    for (const k of [-1, 1]) {
      line(c, warn, 3, x, y + k * 24, x, y + k * 50);
      line(c, warn, 3, x + k * 24, y, x + k * 50, y);
    }
  } else if (wind) {
    const fan = kind === 'fan', ring = kind === 'ring';
    c.save(); c.translate(b.x, b.y); c.rotate(angle);
    if (fan) {
      poly(c, '#ff641935', 0, 0, 960, -480, 960, 480);
      line(c, '#ffca6580', 2, 0, 0, Math.hypot(dx, dy), 0);
    }
    const count = fan ? 5 : 16;
    for (let i = 0; i < count; i++) {
      c.save(); c.rotate(fan ? (i - 2) * .23 : i * tau / count);
      const start = 56 + (t * 45) % 22;
      line(c, ring || fan ? warn : ice, 3.5, start + 12, -4, start + 20, 0, start + 12, 4);
      c.restore();
    }
    c.restore();
  }
}

function round(c: Ink, p: Shot, hostile: boolean) {
  c.save(); c.translate(p.x, p.y); c.rotate(-Math.atan2(p.vx, p.vy));
  if (hostile) {
    poly(c, '#ff5309ab', -7, 0, 0, -21, 7, 0);
    oval(c, 0, 0, 7, 7, '#f32d19', '#490f29', 2);
    oval(c, 0, 0, 5, 5, warn);
    oval(c, 0, 0, 3.3, 3.3, '#fff');
  } else {
    poly(c, '#23eff5a9', -4, 0, 0, -23, 4, 0);
    oval(c, 0, -2, 4, 8, ice, '#003f66', 1.8);
    oval(c, 0, 0, 2.6, 5, '#fff');
  }
  c.restore();
}

function impacts(c: Ink, s: Patrol, reduced: boolean) {
  c.save();
  for (const { x, y, life, hot } of s.fx) {
    const left = clamp(life / .42, 0, 1), r = reduced ? 15 : (1 - left * left) * (hot ? 33 : 22);
    c.globalAlpha = left;
    const accent = hot ? '#ff8d27' : ice;
    oval(c, x, y, r, r, 'transparent', accent, 4 * left);
    if (reduced) continue;
    light(c, x, y, 29, accent);
    oval(c, x, y, 11 * left, 11 * left, bone);
    for (let i = 0; i < 9; i++) {
      const angle = x + i * tau / 9, u = Math.cos(angle), v = Math.sin(angle), d = r * (1.25 + i % 3 * .25);
      line(c, i % 2 ? bone : accent, 3 * left, x + u * r, y + v * r, x + u * d, y + v * d);
    }
  }
  c.restore();
}

const clock = (s: Patrol, m: Mission) => (still() ? 0 : s.time + (s.checkpoint ? m.duration : 0));
/** Country on every side of the flight. The instrument band's shade runs up behind the status line. */
export function around(c: Ink, s: Patrol, m: Mission, v: Outlook): void {
  horizon(c, s.mission, clock(s, m), v);
  // With room beside the field as well, the sky above darkens from nothing: no line across the wings.
  if (v.top < -2 && v.left < -2) slab(c, tint(c, 0, 0, 0, v.top, '#0a202f00', '#0a202f9c'), v.left, v.top, v.right - v.left, -v.top);
  else if (v.top < -2) {
    const rise = Math.max(-90, v.top);
    slab(c, tint(c, 0, rise, 0, 0, '#0a202f9c', '#0a202fd4', '#061c29'), v.left, rise, v.right - v.left, 2 - rise);
    slab(c, tint(c, 0, v.top, 0, rise, '#0a202f66', '#0a202f9c'), v.left, v.top, v.right - v.left, rise - v.top);
  }
  if (v.bottom > H + 2) slab(c, tint(c, 0, H, 0, v.bottom, '#0a202f00', '#0a202f9e', '#081a28d8'), v.left, H, v.right - v.left, v.bottom - H);
  for (const [edge, end] of [[0, v.left], [W, v.right]])
    if (Math.abs(end - edge) > 2) slab(c, tint(c, edge, 0, end, 0, '#0a1c2b00', '#0a1c2b6e', '#081623d0'), Math.min(edge, end), v.top, Math.abs(end - edge), v.bottom - v.top);
}

export function render(c: Ink, s: Patrol, m: Mission): void {
  const reduced = still(), t = reduced ? 0 : s.time;
  const boss = s.enemies.find(e => e.kind === 'boss');
  const sealed = !!boss && s.open <= 0 && s.enemies.some(e => e.kind === 'guard' && e.hp > 0);
  c.save();
  scenery(c, s.mission, clock(s, m));
  for (const h of s.hazards) if (h.kind !== 'rock') hazard(c, h, t);
  if (boss && s.tell) telegraph(c, s.tell, boss, t);
  if (boss && sealed) for (const guard of s.enemies) if (guard.kind === 'guard') {
    line(c, '#092645', 6, boss.x, boss.y, guard.x, guard.y);
    line(c, ice, 2.5, boss.x, boss.y, guard.x, guard.y);
  }
  for (const e of s.enemies) enemy(c, e, t, s.mission, sealed);
  for (const h of s.hazards) if (h.kind === 'rock') hazard(c, h, t);
  for (const p of s.bolts) round(c, p, false);
  impacts(c, s, reduced);
  if (s.hull > 0) patrolPlane(c, s, t);
  if (s.power?.kind === 'aegis') {
    oval(c, s.x, s.y, 43, 43, '#49eeff18', ice, 3);
    oval(c, s.x, s.y, 39, 39, 'transparent', '#efffffaa', 1.5);
  } else if (s.power) {
    light(c, s.x, s.y - 26, 26, '#fdb820ab');
    for (const k of [-1, 1]) line(c, warn, 3, s.x + 12*k, s.y - 24, s.x, s.y - 35, s.x - 12*k, s.y - 24);
  }
  for (const p of s.seeds) round(c, p, true);
  instruments(c, s, m, boss, sealed);
  c.restore();
}
