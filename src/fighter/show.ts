// The eight finishing moves. Each is a turn for two, three seconds long: what the winner does,
// what happens to the other one, and whatever has to be built round them. Nobody is hurt; most of
// them come out of it better dressed.
import type { Frame, Mien, Move, Part, Rig } from './art';
import { LOOKS, type FighterId, type Fx } from './contract';
import {
  abs, at, bee, ceil, clamp, cord, cos, curve, cut, dim, disc, ease, fade, floor, g, glint, GOLD, grain, halo, INK,
  inks, line, loop, max, min, mix, oval, over, P, PAPER, PI, pop, puff, ribbon, round, sin, snap, spring, STRAW, TAU,
  type Box,
} from './press';
import { AMBER, balloon, boater, bow, brass, carrot, flake, flower, heart, moon, NAVY, note, pail, pancake, partyHat, RED, ROSE, SNOW, star, strawberry, TEAL } from './props';

// How far apart the two stand for it: the winner may have to reach.
const ROOM: Record<FighterId, number> = { marlow: 100, tika: 96, bo: 34, yew: 88, rook: 92, pepper: 94, nils: 98, warden: 84 };
export const apart = (winner: FighterId, loser: FighterId) => ROOM[winner] + (LOOKS[winner].width + LOOKS[loser].width) / 2;

// The one it is happening to: height, width, and how far off the winner stands.
export interface Guest { id: FighterId; p: number; t: number; H: number; W: number; D: number; torso: number; face: 1 | -1 }
export interface Show {
  lead: Move; // the winner
  play?(f: Frame, p: number, t: number): void; // and what never stops while they do it
  face(p: number): Mien;
  part: Move; // the loser
  dance?(f: Frame, s: Guest): void;
  look(p: number): Mien;
  lift?(s: Guest): number; // how high they are off the floor
  hide?(s: Guest): number | null; // nothing of them below this height shows; null, nothing at all
  behind?(s: Guest): void; // set pieces, about the loser's feet; plus x is towards the winner
  worn?(r: Rig, s: Guest): void; // things on the loser, which go where they go
  front?(s: Guest, r: Rig | null): void;
  across?(f: Fx, D: number, floor: number): void; // between the two: the winner is at -D
}

const DAZED: Part = { hy: 0.38, lean: 0.22, nod: 0.3, nx: 0.0, ny: 0.32, fx: 0.24, fy: 0.3, nfx: -0.17, ffx: 0.17, turn: -0.4 };
const between = (p: number, a: number, b: number) => p >= a && p < b;
// A short dip and back, starting at `when`.
const bump = (p: number, when: number, long = 0.06) => (between(p, when, when + long) ? sin(((p - when) / long) * PI) : 0);

const shift = (f: Frame, x: number, y: number) => { f.hx += x; f.nx += x; f.fx += x; f.nfx += x; f.ffx += x; f.hy += y; f.ny += y; f.fy += y; f.nfy += y; f.ffy += y; };

// Where a hat goes: the top of each head from the base of the neck, and half its width there.
const TOP: Record<FighterId, readonly [x: number, y: number, w: number]> = {
  marlow: [6, -120, 50], tika: [8, -104, 44], bo: [8, -100, 46], yew: [6, -132, 44], rook: [8, -132, 42], pepper: [4, -196, 54], nils: [10, -128, 56], warden: [10, -114, 58],
};
// Draw on top of the head, in quarter units, tilted with it.
const crest = (r: Rig, draw: (w: number) => void) => {
  const [x, y, w] = TOP[r.id];
  at(r.neck[0], r.neck[1], r.head, 0.25, 0.25, () => at(x, y, 0, 1, 1, () => draw(w)));
};


// ── Marlow ── Spotlight Jig: nobody can stand still in a light like that.
const jig: Show = {
  lead: { stops: [
    [0, {}],
    [0.1, { hx: -0.05, hy: 0.39, lean: -0.1, turn: -0.3, fx: 0.0, fy: 0.5, nx: -0.14, ny: 0.6, nod: 0.06 }],
    [0.17, { hx: 0.03, hy: 0.42, lean: 0.06, turn: -1, fx: 0.44, fy: 1.02, nx: -0.22, ny: 0.46, nod: -0.2 }, snap],
    [1, { hx: 0.03, hy: 0.42, lean: 0.04, turn: -1, fx: 0.44, fy: 1.02, nx: -0.22, ny: 0.46, nod: -0.16 }]] },
  play(f, p, t) {
    const k = over(p, 0.16, 0.24);
    f.hy += abs(sin(t * 6.6)) * 0.02 * k;
    f.nfa -= max(0, sin(t * 6.6)) * 0.3 * k;
    f.nod += sin(t * 6.6) * 0.06 * k;
  },
  face: (p) => (p > 0.2 ? 'glad' : 'set'),
  part: { stops: [[0, DAZED], [0.12, DAZED], [0.2, { hy: 0.43, lean: 0, turn: -0.6, nx: -0.24, ny: 0.7, fx: 0.32, fy: 0.7, nfx: -0.06, ffx: 0.06 }, ease]] },
  dance(f, { p, t }) {
    const k = over(p, 0.16, 0.22), b = t * 6.6, s = sin(b), kick = snap(abs(s)) * k;
    f.hy += abs(s) * 0.045 * k;
    f.hx += sin(b / 2) * 0.07 * k;
    f.lean += sin(b / 2) * 0.16 * k;
    f.nod += s * 0.16 * k;
    f.windx += cos(b) * 0.12 * k;
    if (s > 0) (f.nfx = mix(f.nfx, 0.36, kick)), (f.nfy = 0.24 * kick), (f.nfa = -0.5 * kick);
    else (f.ffx = mix(f.ffx, 0.4, kick)), (f.ffy = 0.22 * kick), (f.ffa = -0.5 * kick), (f.nfx = mix(f.nfx, -0.1, kick));
    f.ny += s * 0.36 * k;
    f.fy -= s * 0.36 * k;
    f.nx -= abs(s) * 0.06 * k;
  },
  look: (p) => (p > 0.2 ? 'glad' : 'daze'),
  worn(r, { p, t }) {
    if (p < 0.18) return;
    // A straw boater, from the wings.
    const fall = (1 - spring((p - 0.18) / 0.14, 1.6)) * -260;
    crest(r, (w) => at(0, 10 + fall - max(0, sin(t * 13.2)) * 10, -0.16, w / 46, w / 46, boater));
  },
  across({ p, t }, D, F) {
    const on = over(p, 0.15, 0.2) * (1 - over(p, 0.56, 0.64)), lampX = -D + 47, lampY = F - 97 - abs(sin(t * 6.6)) * 2;
    const R = F * 1.5, C = -F * 0.06, dx = -lampX, dy = C - lampY, far = Math.hypot(dx, dy), a = Math.atan2(dy, dx), b = Math.acos(clamp((R - 3) / far, -1, 1));
    if (on > 0) {
      // One outline round the beam and the pool of light it falls in: everything else goes dim.
      const beam = (q: Path2D) => {
        q.moveTo(lampX + cos(a - PI / 2) * 3, lampY + sin(a - PI / 2) * 3);
        q.arc(0, C, R, a + PI + b, a + PI - b + TAU);
        q.lineTo(lampX + cos(a + PI / 2) * 3, lampY + sin(a + PI / 2) * 3);
        q.closePath();
        return q;
      };
      const dark = new Path2D();
      dark.rect(-900, -900, 1800, 1800);
      g.globalAlpha = on;
      g.fillStyle = fade('#170a22', 0.52);
      g.fill(beam(dark), 'evenodd');
      const pool = g.createLinearGradient(lampX, 0, R, 0), q = beam(new Path2D());
      pool.addColorStop(0, '#fff0b0cc');
      pool.addColorStop(0.28, '#ffe48a3c');
      pool.addColorStop(0.46, '#ffe48a10');
      pool.addColorStop(1, '#ffe48a18');
      g.fillStyle = pool;
      g.fill(q);
      g.lineWidth = 2;
      g.strokeStyle = '#fff6cf88';
      g.stroke(q);
      halo('#ffd66a', lampX, lampY, 52, 1);
      glint(lampX, lampY, 26, '#fffdf0', t * 2);
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 6; i++) {
      const u = loop(t * 0.7 + i / 6, 1), k = over(p, 0.2, 0.28) * (1 - over(p, 0.94, 1)) * sin(u * PI);
      if (k <= 0) continue;
      g.globalAlpha = min(1, k * 2);
      const d = i % 2 ? 1 : -1;
      note(d * (F * 0.7 + 12 + sin(u * 7 + i) * 8), F * 0.5 - u * F * 1.9, 8 + (i % 3) * 1.6, ['#ffd05c', '#ff9fae', '#8fe0c8'][i % 3], sin(u * 8 + i) * 0.3, i % 3 === 1);
    }
    g.globalAlpha = 1;
  },
};

// ── Tika ── Wrapped Present: many happy returns.
const parcel = (s: Guest) => ({ w: s.W * 0.66 + 13, h: s.H * 0.62 });
const winding = (p: number) => clamp((p - 0.14) / 0.26);
function hoops(s: Guest, front: boolean) {
  const { p, t, H, W } = s, k = winding(p), gone = 1 - over(p, 0.42, 0.47);
  if (k <= 0 || gone <= 0) return;
  g.globalAlpha = gone;
  for (let i = 0; i < 6; i++) {
    const up = clamp(k * 7 - i);
    if (up <= 0) continue;
    const ink = [TEAL, ROSE, AMBER][i % 3], q = new Path2D(), y = -8 - i * H * 0.13, rx = (W * 0.62 + 13 + sin(t * 9 + i) * 2) * (0.6 + 0.4 * up);
    q.ellipse(0, y, rx, rx * 0.26, 0.08, front ? 0.04 : PI - 0.04, (front ? 0.04 : PI - 0.04) + (PI - 0.08 + (front ? 0 : 0.16)) * up);
    cord(ink[front ? 0 : 1], 8, q, 1.8);
  }
  g.globalAlpha = 1;
}
const present: Show = {
  lead: { stops: [
    [0, {}],
    [0.1, { hx: -0.04, hy: 0.38, lean: 0.26, turn: -1, nx: -0.36, ny: 0.66, fx: -0.06, fy: 0.62 }],
    [0.16, { hx: 0.05, hy: 0.46, lean: 0.14, turn: 0.5, nx: 0.42, ny: 0.84, fx: 0.52, fy: 0.72, nfx: -0.26, nfa: 0.9, ffx: 0.18, windx: -0.4 }, snap],
    [0.4, { hx: 0.05, hy: 0.46, lean: 0.12, turn: 0.5, nx: 0.42, ny: 0.84, fx: 0.52, fy: 0.72, nfx: -0.26, nfa: 0.9, ffx: 0.18, windx: -0.3 }],
    [0.46, { hy: 0.38, lean: 0.2, turn: -0.4, nx: 0.1, ny: 0.5, fx: 0.24, fy: 0.5 }],
    [0.52, { hy: 0.5, lean: -0.1, turn: -0.5, nx: -0.3, ny: 1.04, fx: 0.46, fy: 0.9, nod: -0.14, nfx: -0.03, nfa: 0.7, ffx: 0.12, ffy: 0.22, ffa: 0.7 }, snap],
    [1, { hy: 0.5, lean: -0.1, turn: -0.5, nx: -0.3, ny: 1.02, fx: 0.46, fy: 0.88, nod: -0.14, nfx: -0.03, nfa: 0.7, ffx: 0.12, ffy: 0.2, ffa: 0.7 }]] },
  play(f, p, t) {
    if (!between(p, 0.16, 0.42)) return;
    f.nx += cos(t * 15) * 0.08;
    f.ny += sin(t * 15) * 0.1;
    f.fx += cos(t * 15 + 2) * 0.06;
    f.fy += sin(t * 15 + 2) * 0.1;
  },
  face: (p) => (p > 0.45 ? 'glad' : p > 0.14 ? 'shout' : 'set'),
  part: { stops: [
    [0, DAZED],
    [0.12, DAZED],
    [0.18, { hy: 0.45, lean: 0, turn: -0.3, nx: -0.18, ny: 0.9, fx: 0.22, fy: 0.9, nod: -0.1, nfx: -0.06, ffx: 0.06 }],
    [0.3, { hy: 0.45, lean: 0, turn: -0.8, nx: -0.2, ny: 0.5, fx: 0.18, fy: 0.6, nfx: -0.05, ffx: 0.05 }],
    [0.4, { hy: 0.45, lean: 0, turn: -1, nx: -0.2, ny: 0.4, fx: 0.14, fy: 0.4, nfx: -0.05, ffx: 0.05 }],
    [1, { hy: 0.45, lean: 0, turn: -1, nx: -0.2, ny: 0.4, fx: 0.14, fy: 0.4, nfx: -0.05, ffx: 0.05 }]] },
  dance(f, { p, t }) {
    // Round twice as the ribbon goes on.
    const turn = cos(over(p, 0.14, 0.4) * TAU * 2);
    f.sx *= abs(turn) < 0.34 ? (turn < 0 ? -0.34 : 0.34) : turn;
    if (p > 0.46) (f.nod += sin(t * 4) * 0.12), (f.hy += abs(sin(t * 8)) * 0.012);
  },
  look: (p) => (p > 0.62 ? 'glad' : p > 0.14 && p < 0.42 ? 'shout' : 'daze'),
  behind(s) {
    hoops(s, false);
    const k = spring((s.p - 0.36) / 0.16, 1.6), { w, h } = parcel(s);
    if (k <= 0) return;
    at(0, 0, 0, 1, k, () => pop('#6a1d3e', new Path2D(`M${-w} ${-h}L${-w * 0.5} ${-h - 9} ${w * 0.2} ${-h - 7} ${w} ${-h}Z`), 2.4));
  },
  front(s) {
    hoops(s, true);
    const k = spring((s.p - 0.36) / 0.16, 1.6), { w, h } = parcel(s), hop = max(0, sin(s.t * 8)) * 0.03 * over(s.p, 0.5, 0.56);
    if (k <= 0) return;
    at(0, 0, sin(s.t * 4) * 0.022 * over(s.p, 0.5, 0.56), 2 - k + hop, k - hop, () => {
      // Paper, torn along the top where the head came through.
      const n = 9;
      let d = `M${-w} 0V${-h}`;
      for (let i = 1; i < n * 2; i++) d += `L${(-w + (w * i) / n).toFixed(1)} ${(-h + (i % 2 ? 5.5 : -1.5) + grain(i) * 2).toFixed(1)}`;
      const box = new Path2D(d + `L${w} ${-h}V0Q0 3 ${-w} 0Z`);
      pop(ROSE[0], box, 2.5);
      g.save();
      g.clip(box);
      for (let i = -1; i < 9; i++) for (let j = 0; j < 7; j++) star(-w + (i + (j % 2) / 2 + 0.5) * 17, -h + 14 + j * 15, 4, i % 2 ? '#ffb0bc' : '#ffcf56', 0.3, 0);
      g.fillStyle = fade(ROSE[1], 0.62);
      g.fillRect(-w - 2, -h - 10, 13, h + 14);
      g.fillStyle = '#ffffff40';
      g.fillRect(w - 9, -h - 10, 5, h + 14);
      g.restore();
      // Ribbon, both ways.
      for (const v of [true, false]) {
        const q = new Path2D();
        if (v) q.rect(-6, -h + 3, 12, h - 2);
        else q.rect(-w, -h * 0.52, w * 2, 11);
        pop(TEAL[0], q, 1.6);
        g.fillStyle = TEAL[2];
        if (v) g.fillRect(2, -h + 4, 2.4, h - 5);
        else g.fillRect(-w + 1, -h * 0.52 + 2, w * 2 - 2, 2.2);
      }
      bow(0, -h * 0.52 + 5, 0.62, TEAL);
      at(w * 0.52, -h * 0.52 + 20, 0.24 + sin(s.t * 5) * 0.1, 1, 1, () => { pop('#fff3d6', P('M-9-4L-3-10H10V10H-9Z'), 1.8); heart(1, 1, 5, RED[0]); });
    });
  },
  worn(r, { p }) {
    const k = spring((p - 0.46) / 0.16, 1.8);
    if (p > 0.46) crest(r, (w) => bow(-4, -2 - (1 - k) * 200, (w / 44) * 1.75, AMBER, -0.14));
  },
  across({ p, t }, D, F) {
    // The ribbons on their way over, and scraps of paper once it is done.
    const out = over(p, 0.12, 0.2), end = 1 - over(p, 0.38, 0.44);
    if (out > 0 && end > 0) for (const [i, ink] of [TEAL, ROSE, AMBER].entries()) {
      const q = new Path2D(), y0 = F - 86 + i * 9, y1 = F - 24 - i * 26 - winding(p) * 14;
      for (let j = 0; j <= 14; j++) { const u = (j / 14) * out; q[j ? 'lineTo' : 'moveTo'](mix(-D + 50, -14, u), mix(y0, y1, u) - sin(u * PI) * 22 * (i - 1) + sin(u * 12 - t * 16 + i * 2) * 5 * sin(u * PI)); }
      g.globalAlpha = end;
      cord(ink[0], 6, q, 1.7);
    }
    g.globalAlpha = 1;
    const u = clamp((p - 0.44) / 0.4);
    if (u > 0 && u < 1) for (let i = 0; i < 18; i++) {
      const a = -PI * (0.08 + grain(i) * 0.84), v = 60 + grain(i + 9) * 70;
      at(cos(a) * v * snap(u), F * 0.2 + sin(a) * v * snap(u) + u * u * 120, i + t * 6, 1, 1, () => pop([ROSE[0], AMBER[0], TEAL[0]][i % 3], P('M-4-3L4-4 3 3-4 4Z'), 1.4 * (1 - u) + 0.2));
    }
  },
};

// ── Bo ── Party Hat: tapped home like a tent peg.
const TAPS = [0.2, 0.28, 0.36];
const tapped = (p: number) => TAPS.reduce((n, when) => n + over(p, when, when + 0.015), 0);
const party: Show = {
  lead: { stops: [
    [0, {}],
    [0.12, { hx: 0.02, hy: 0.4, lean: 0.06, turn: 0.4, nx: 0.24, ny: 1.0, np: 0.0, fx: 0.3, fy: 0.62, nod: -0.24, nfx: -0.2, ffx: 0.2 }],
    [0.42, { hx: 0.02, hy: 0.4, lean: 0.08, turn: 0.4, nx: 0.26, ny: 1.0, np: 0.1, fx: 0.3, fy: 0.62, nod: -0.24, nfx: -0.2, ffx: 0.2 }],
    [0.5, { hy: 0.4, lean: -0.1, turn: -0.8, nx: -0.28, ny: 0.92, np: 0.12, fx: 0.4, fy: 0.96, nod: -0.16, nfx: -0.17, ffx: 0.17 }, snap],
    [1, { hy: 0.395, lean: -0.1, turn: -0.8, nx: -0.28, ny: 0.92, np: 0.16, fx: 0.4, fy: 0.94, nod: -0.16, nfx: -0.17, ffx: 0.17 }]] },
  play(f, p, t) {
    // Tink. Tink. Tink.
    for (const when of TAPS) {
      const k = between(p, when - 0.05, when) ? ease((p - when + 0.05) / 0.05) : between(p, when, when + 0.03) ? 1 - ease((p - when) / 0.03) : 0;
      // Up on his toes and then some: it is a tall hat.
      shift(f, k * 0.05, k * 0.17);
      f.np += k * 0.86;
      f.nx += k * 0.04;
      f.lean += k * 0.12;
    }
    shift(f, -0.24 * over(p, 0.42, 0.5), bump(p, 0.42, 0.08) * 0.1);
    if (p > 0.5) f.hy += abs(sin(t * 5)) * 0.012;
  },
  face: (p) => (p > 0.44 ? 'glad' : 'set'),
  part: { stops: [
    [0, DAZED],
    [0.2, { ...DAZED, hy: 0.4, nod: 0.04, lean: 0.08 }],
    [0.4, { hy: 0.33, lean: 0.06, nod: 0.04, turn: -0.4, nx: -0.08, ny: 0.34, fx: 0.24, fy: 0.34, nfx: -0.19, ffx: 0.19 }],
    [0.48, { hy: 0.43, lean: -0.04, nod: -0.04, turn: -0.7, nx: -0.26, ny: 0.5, fx: 0.36, fy: 0.86, nfx: -0.12, ffx: 0.13 }, snap],
    [1, { hy: 0.43, lean: -0.04, nod: -0.04, turn: -0.7, nx: -0.26, ny: 0.5, fx: 0.36, fy: 0.86, nfx: -0.12, ffx: 0.13 }]] },
  dance(f, { p, t }) {
    for (const when of TAPS) { const k = bump(p, when, 0.07); f.sy *= 1 - k * 0.17; f.sx *= 1 + k * 0.12; }
    if (p > 0.48) (f.hy += abs(sin(t * 5)) * 0.02), (f.lean += sin(t * 5) * 0.05), (f.fy += sin(t * 5 + 1) * 0.02);
  },
  look: (p) => (p > 0.46 ? 'glad' : TAPS.some((when) => between(p, when, when + 0.05)) ? 'hurt' : 'daze'),
  worn(r, { p, t }) {
    if (p < 0.12) return;
    const drop = (1 - spring((p - 0.12) / 0.07, 0.8)) * -240, high = (3 - tapped(p)) * -15;
    if (p > 0.5) {
      // A squeaker: out, and curls back in, and out again.
      const out = clamp(0.5 + sin(t * 5.4) * 0.9), long = 24 + out * 104;
      at(r.neck[0], r.neck[1], r.head, 0.25, 0.25, () => at(r.id === 'nils' ? 34 : 40, r.id === 'warden' ? -14 : -16, -0.12, 1, 1, () => {
        const q = new Path2D('M0 0H18'), curl = (1 - out) * 15 + 7;
        cord('#fff3d6', 12, q, 6);
        const tongue = new Path2D();
        tongue.moveTo(18, 0);
        tongue.lineTo(18 + long, sin(t * 21) * 5 * out);
        tongue.arc(18 + long, -curl + sin(t * 21) * 5 * out, curl, PI / 2, -PI * 0.8, true);
        cord(RED[0], 15, tongue, 6);
        g.setLineDash([9, 13]);
        g.lineWidth = 15;
        g.lineCap = 'butt';
        g.strokeStyle = AMBER[0];
        g.stroke(tongue);
        g.setLineDash([]);
        g.lineCap = 'round';
      }));
    }
    crest(r, (w) => at(-2, 14 + drop + high, -0.1 + sin(t * 5) * 0.03, w / 46, w / 46, () => {
      partyHat();
      for (const when of TAPS) {
        const u = (p - when) / 0.08;
        if (u < 0 || u >= 1) continue;
        for (let i = 0; i < 7; i++) { const a = -PI * (0.02 + (i / 6) * 0.96), d = 44 + u * 80, x = cos(a), y = sin(a); for (const [ink, wide] of [[INK, 20], [i % 2 ? GOLD : '#fffbe8', 10]] as const) line(ink, wide * (1 - u), x * d, y * d - 166, x * (d + 34), y * (d + 34) - 166); }
      }
    }));
  },
  front({ p, t, H }, r) {
    if (!r || p < 0.5) return;
    const up = 1 - (1 - over(p, 0.5, 0.62)) * 0.8, x = r.fh[0] + 4, y = r.fh[1];
    for (const [i, ink] of [NAVY, ROSE, AMBER].entries()) balloon(x + [-16, 20, 3][i] + sin(t * 1.6 + i) * 4, y - (H * 0.36 + [16, 22, 44][i]) * up, 14 * (0.4 + 0.6 * up), ink, t + i, x, y);
  },
  across({ p, t }, _D, F) {
    const u = clamp((p - 0.46) / 0.5);
    if (u > 0 && u < 1) for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1, a = -PI / 2 + side * (0.24 + grain(i) * 0.6), v = 90 + grain(i + 5) * 90, k = snap(min(1, u * 1.6));
      at(side * (F * 0.9) - cos(a) * v * k * 0.8, F - 6 + sin(a) * v * k + u * u * 130, t * 5 + i, 1, abs(cos(t * 6 + i)) * 0.8 + 0.2, () => { g.fillStyle = INK; g.fillRect(-4, -3, 8, 6); g.fillStyle = [ROSE[0], AMBER[0], TEAL[0], PAPER][i % 4]; g.fillRect(-2.9, -1.9, 5.8, 3.8); });
    }
  },
};

// ── Yew ── Flower Crown: delivered by those best qualified.
const PETALS = ['#ff9fae', '#fff3d6', '#ffcf56', '#b79be0', '#ff8a5c', '#8fd4e8'];
export const garland = (w: number, t: number) => {
  for (let i = 0; i < 7; i++) { const a = PI * (1.02 - i * 0.173); at(cos(a) * w * 1.2, sin(a) * w * 0.34, 0, 1, 1, () => { pop('#5f9a4a', P('M0-6Q22-14 26 4 10 12 0 4-10 12-26 4-22-14 0-6Z'), 5); }); }
  for (let i = 0; i < 8; i++) { const a = PI * (1.06 - i * 0.16); flower(cos(a) * w * 1.2, sin(a) * w * 0.36 - 5, i === 4 ? 25 : 19, PETALS[i % 6], i % 2 ? GOLD : '#fff0a8', i + sin(t * 2 + i) * 0.2); }
};
const crowned: Show = {
  lead: { stops: [
    [0, {}],
    [0.12, { hy: 0.45, lean: -0.06, turn: -0.9, nx: -0.24, ny: 0.98, fx: 0.42, fy: 0.9, nod: -0.16 }],
    [0.4, { hy: 0.45, lean: 0.0, turn: -0.9, nx: -0.2, ny: 1.0, fx: 0.46, fy: 0.92, nod: -0.16 }],
    [0.52, { hy: 0.455, lean: 0.02, turn: 0.1, nx: 0.2, ny: 0.66, fx: 0.22, fy: 0.64, nod: 0.1, nfx: -0.09, ffx: 0.09 }],
    [1, { hy: 0.455, lean: 0.02, turn: 0.1, nx: 0.2, ny: 0.66, fx: 0.22, fy: 0.64, nod: 0.1, nfx: -0.09, ffx: 0.09 }]] },
  play(f, p, t) {
    if (between(p, 0.1, 0.44)) (f.nx += sin(t * 7) * 0.06), (f.ny += cos(t * 7) * 0.05), (f.fy -= cos(t * 7) * 0.05);
    f.hx += sin(t * 2.4) * 0.02;
    f.lean += sin(t * 2.4) * 0.03;
  },
  face: (p) => (p > 0.14 ? 'glad' : 'set'),
  part: { stops: [
    [0, DAZED],
    [0.18, { hy: 0.4, lean: 0.1, nod: -0.1, turn: -0.3, nx: 0.02, ny: 0.4, fx: 0.22, fy: 0.42 }],
    [0.4, { hy: 0.42, lean: 0.0, nod: -0.2, turn: -0.3, nx: 0.06, ny: 0.5, fx: 0.22, fy: 0.5 }],
    [0.5, { hy: 0.43, lean: -0.02, nod: 0.14, turn: -0.1, nx: 0.17, ny: 0.59, fx: 0.23, fy: 0.57, nfx: -0.08, ffx: 0.09 }],
    [1, { hy: 0.43, lean: -0.02, nod: 0.14, turn: -0.1, nx: 0.17, ny: 0.59, fx: 0.23, fy: 0.57, nfx: -0.08, ffx: 0.09 }]] },
  dance(f, { p, t }) {
    const k = over(p, 0.44, 0.54);
    f.hx += sin(t * 2.8) * 0.05 * k;
    f.lean += sin(t * 2.8) * 0.08 * k;
    f.nod += sin(t * 2.8 + 0.6) * 0.12 * k;
    f.sy *= 1 - bump(p, 0.41, 0.06) * 0.06;
  },
  look: (p) => (p > 0.42 ? 'glad' : 'daze'),
  behind({ p, t, W, H }) {
    meadow(p, t, W, H, 0);
  },
  worn(r, { p, t, D }) {
    if (p < 0.08) return;
    // Four to carry it, and a fifth to say left a bit.
    const u = over(p, 0.1, 0.4), x = (1 - u) * (D - 54) * 4, y = (-sin(u * PI) * 24 + (1 - u) * 16) * 4 - (1 - over(p, 0.36, 0.42)) * 60, away = over(p, 0.44, 0.56);
    crest(r, (w) => {
      at(x, 12 + y, sin(t * 5) * 0.08 * (1 - u), 1, 1, () => garland(w, t));
      if (away < 1) for (let i = 0; i < 5; i++) { const d = (i - 2) * w * 0.62; bee(x + d * (1 + away * 2), y - 48 - (2 - abs(i - 2)) * 14 + sin(t * 9 + i * 2) * 8 - away * 220, 4.4 * (1 - away), t + i, 1); }
    });
  },
  front({ p, t, W, H }) {
    meadow(p, t, W, H, 1);
    // And off they go, in formation.
    const k = over(p, 0.54, 0.7) * (1 - over(p, 0.95, 1));
    if (k > 0) for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + t * 0.8, sx = 16 * sin(a) ** 3, sy = -(13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a));
      bee(sx * 2.1 * k + sin(t * 8 + i) * 1.2, -H - 62 + sy * 2 * k, 1.25 * k, t + i, cos(a) >= 0 ? 1 : -1);
    }
  },
  across({ p, t }, D, F) {
    for (let i = 0; i < 12; i++) {
      const u = loop(p * 2.2 + grain(i), 1), k = over(p, 0.1, 0.2) * (1 - over(p, 0.95, 1));
      g.globalAlpha = k * sin(u * PI);
      at(mix(-D * 0.8, D * 0.5, grain(i + 4)) + sin(t * 2 + i) * 10, mix(-F * 1.6, F, u), t * 2 + i, 1, 1, () => cut(PETALS[i % 6], 'M0-6Q6-2 0 6-6-2 0-6Z', 1.2));
    }
    g.globalAlpha = 1;
  },
};
// Flowers coming up all round their feet: half behind, half in front.
function meadow(p: number, t: number, W: number, H: number, side: 0 | 1) {
  for (let i = side; i < 14; i += 2) {
    const k = spring((p - 0.4 - grain(i) * 0.16) / 0.16, 1.4), x = ((i - 6.5) / 6.5) * (W * 0.7 + 26), tall = H * (0.13 + grain(i + 6) * 0.13) * k * (side ? 0.8 : 1.4), lean = sin(t * 2 + i) * 2.4;
    if (k <= 0) continue;
    const y0 = side ? 5 : -1, q = new Path2D(`M${x} ${y0}Q${x} ${y0 - tall * 0.6} ${x + lean} ${y0 - tall}`);
    cord('#5f9a4a', 2.4, q, 1.5);
    at(x, y0 - tall * 0.34, 0, k, k, () => pop('#7fb85c', P('M0 0Q8-8 13-2 6 4 0 0ZM0 3Q-8-5-13 1-6 7 0 3Z'), 1.4));
    flower(x + lean, y0 - tall, (6 + grain(i + 2) * 2.6) * min(1.1, k), PETALS[i % 6], GOLD, i);
  }
}

// ── Rook ── Jack-in-the-Box: turn the handle, act surprised.
const crate = (s: Guest) => ({ w: s.W * 0.66 + 14, h: s.H * 0.43 });
const CRANK = 30; // turns of the handle, in radians, over the whole show
const POP = 0.45;
const jack: Show = {
  lead: { stops: [
    [0, {}],
    [0.12, { hx: 0.02, hy: 0.41, lean: 0.16, turn: 0.9, nx: 0.755, ny: 0.235, reach: 1.36, fx: 0.0, fy: 0.52, nod: 0.1 }],
    [0.44, { hx: 0.02, hy: 0.41, lean: 0.16, turn: 0.9, nx: 0.755, ny: 0.235, reach: 1.36, fx: 0.0, fy: 0.52, nod: 0.1 }],
    [0.49, { hy: 0.5, coil: 1.25, lean: -0.14, turn: -0.3, nx: -0.28, ny: 1.0, fx: 0.34, fy: 1.04, nod: -0.2 }, snap],
    [0.6, { hy: 0.44, lean: -0.04, turn: -0.4, nx: 0.18, ny: 0.62, fx: 0.3, fy: 0.64, nod: -0.06 }],
    [1, { hy: 0.44, lean: -0.04, turn: -0.4, nx: 0.18, ny: 0.62, fx: 0.3, fy: 0.64, nod: -0.06 }]] },
  play(f, p, t) {
    if (between(p, 0.11, 0.44)) (f.nx += cos(p * CRANK) * 0.075), (f.ny -= sin(p * CRANK) * 0.075), (f.lean += cos(p * CRANK) * 0.03);
    // Polite applause, brass on brass.
    if (p > 0.6) (f.nx += max(0, sin(t * 16)) * 0.09), (f.ny += 0.02), (f.hy += abs(sin(t * 8)) * 0.012);
  },
  face: (p) => (p > POP ? 'glad' : 'set'),
  part: { stops: [
    [0, DAZED],
    [0.11, { hy: 0.24, lean: 0.24, nod: 0.3, turn: -0.4, nx: 0.04, ny: 0.24, fx: 0.18, fy: 0.24, nfx: -0.1, ffx: 0.1 }],
    [POP, { hy: 0.24, lean: 0.24, nod: 0.3, turn: -0.4, nx: 0.04, ny: 0.24, fx: 0.18, fy: 0.24, nfx: -0.1, ffx: 0.1 }],
    [POP + 0.02, { hy: 0.42, lean: 0, turn: -0.4, nx: -0.32, ny: 0.94, fx: 0.4, fy: 0.94, nod: -0.1, nfx: -0.06, ffx: 0.06, windy: 0.3 }, snap],
    [1, { hy: 0.42, lean: 0, turn: -0.4, nx: -0.32, ny: 0.92, fx: 0.4, fy: 0.92, nod: -0.1, nfx: -0.06, ffx: 0.06 }]] },
  dance(f, { p, t }) {
    if (p < POP) return;
    const k = 0.4 + 0.6 * (1 - over(p, 0.6, 0.9));
    f.lean += sin(t * 7) * 0.2 * k;
    f.nod += sin(t * 7 + 1) * 0.2 * k;
    f.ny += sin(t * 11) * 0.12;
    f.fy += sin(t * 11 + 1.6) * 0.12;
  },
  look: (p) => (p > 0.62 ? 'glad' : p > POP ? 'shout' : 'daze'),
  lift: ({ p, H, t }) => (p < POP ? 0 : (38 - max(0, H - 120) * 0.5) * spring((p - POP) / 0.4, 3.4) + sin(t * 7) * 2),
  hide: ({ p, H }) => (p < 0.13 ? 0 : p < POP ? null : H * 0.37),
  behind(s) {
    const { w, h } = crate(s), k = over(s.p, 0.03, 0.12);
    if (k <= 0 || s.p < POP) return;
    // The lid, thrown right back.
    at(-w + 2, -h, -1.95 + 0.6 * (1 - spring((s.p - POP) / 0.3, 2)), 1, 1, () => { pop(NAVY[0], new Path2D(`M0-9H${w * 2 - 2}V0H0Z`), 2.6); g.fillStyle = NAVY[2]; g.fillRect(2, -8, w * 2 - 6, 2.6); });
    pop('#1a1030', new Path2D(`M${-w} ${-h}L${-w + 9} ${-h - 7}H${w - 9}L${w} ${-h}Z`), 2.4);
  },
  front(s, r) {
    const { p, t, H } = s, { w, h } = crate(s), up = spring((p - 0.02) / 0.1, 1.2), open = p >= POP;
    if (open) {
      const high = H * 0.37 + jack.lift!(s) - 1, n = 6, sway = r ? r.hip[0] : 0, wide = min(w * 0.62, 25);
      // Half of each turn goes behind the other half.
      for (const front of [false, true]) for (let i = 0; i <= n; i++) {
        const u = i / n, q = new Path2D(), y = mix(-h + 6, -high, u);
        q.ellipse(sway * u, y, wide * (1 - u * 0.16), 5.4, front ? 0.12 : -0.12, front ? 0 : PI, front ? PI : TAU);
        cord(front ? '#d8e6e6' : '#7d909a', 4, q, 1.8);
      }
      // A ruff, with a bell on every point.
      at(sway, -high, sin(t * 7) * 0.06, 1, 1, () => {
        for (let i = -3; i <= 3; i++) { const x = i * wide * 0.36; pop(i % 2 ? AMBER[0] : RED[0], new Path2D(`M${x - wide * 0.26} -4L${x + wide * 0.26} -4L${x * 1.24} ${15 - abs(i) * 1.4}Z`), 2); oval(GOLD, x * 1.24, 16 - abs(i) * 1.4, 2.6, 2.6, 1.6); }
        const band = new Path2D();
        band.ellipse(0, -5, wide * 1.12, 6, 0, 0, TAU);
        pop(RED[0], band, 2.2);
        oval(RED[2], 3, -6.6, wide * 0.8, 2.4);
      });
    }
    const shake = between(p, 0.13, POP) ? sin(p * 260) * 0.03 * over(p, 0.2, POP) : 0;
    at(0, 0, shake, 1, up * (1 + bump(p, POP, 0.08) * -0.1), () => {
      const box = new Path2D(`M${-w} ${-h}H${w}V0Q0 3 ${-w} 0Z`);
      pop(RED[0], box, 2.6);
      g.save();
      g.clip(box);
      for (let i = 0; i < 9; i += 2) { g.fillStyle = AMBER[0]; g.beginPath(); g.moveTo(-w + (i * w * 2) / 9, -h); g.lineTo(-w + ((i + 1) * w * 2) / 9, -h); g.lineTo(-w + ((i + 1) * w * 2) / 9, 3); g.lineTo(-w + (i * w * 2) / 9, 3); g.fill(); }
      g.fillStyle = '#5a152a55';
      g.fillRect(-w, -h, 12, h + 4);
      g.fillRect(-w, -h, w * 2, 6);
      g.restore();
      for (const y of [-h - 1, -7]) { pop(NAVY[0], new Path2D(`M${-w - 2.5} ${y}H${w + 2.5}V${y + 9}H${-w - 2.5}Z`), 2); g.fillStyle = NAVY[2]; g.fillRect(-w - 1, y + 1.4, w * 2 + 2, 2); }
      const mid = -h * 0.48, R = min(h * 0.27, 15);
      pop(PAPER, disc(0, mid, R), 2.2);
      star(0, mid + 0.6, R * 0.76, GOLD, sin(p * CRANK) * 0.2, 1.8);
      if (!open && p > 0.11) at(0, (1 - over(p, 0.11, 0.15)) * -30, abs(sin(p * 130)) * 0.03 * over(p, 0.34, POP), 1, 1, () => { pop(NAVY[0], new Path2D(`M${-w - 4} ${-h - 9}H${w + 4}V${-h}H${-w - 4}Z`), 2.4); g.fillStyle = NAVY[2]; g.fillRect(-w - 2, -h - 7.4, w * 2 + 4, 2.4); oval(GOLD, 0, -h - 11, 4.4, 3.4, 2); });
      // The handle.
      const a = open ? POP * CRANK : p * CRANK, hx = w + 6, hy = -28, kx = hx - cos(a) * 9, ky = hy - sin(a) * 9;
      if (p > 0.1) { line(INK, 8, w, hy, hx, hy); line(brass[0], 4, w, hy, hx, hy); line(INK, 7, hx, hy, kx, ky); line(brass[2], 3.4, hx, hy, kx, ky); oval(RED[0], kx, ky, 4.6, 4.6, 2.2); }
    });
  },
  across({ p, t }, _D, F) {
    // The tune, winding up; and then the tune's idea of a joke.
    for (let i = 0; i < 5; i++) {
      const u = loop(p * 5 + i / 5, 1), k = over(p, 0.14, 0.2) * (1 - over(p, 0.42, 0.45)) * sin(u * PI);
      if (k > 0) (g.globalAlpha = min(1, k * 2)), note((i - 2) * 17 + sin(u * 6 + i) * 6, F - 56 - u * 54, 7.4, i % 2 ? '#ffd05c' : '#8fe0f0', sin(u * 9) * 0.3, i % 2 === 0);
    }
    g.globalAlpha = 1;
    const u = (p - POP) / 0.13;
    if (u >= 0 && u < 1) {
      halo('#ffe08a', 0, F - 60, 130, 1 - u);
      for (let i = 0; i < 12; i++) { const a = -PI * (0.02 + (i / 11) * 0.96), d = 34 + snap(u) * 58; star(cos(a) * d, F - 54 + sin(a) * d * 1.2, 7 * (1 - u * 0.7), i % 3 ? GOLD : '#fff3d6', t * 5 + i); }
    }
  },
};

// ── Pepper ── Pancake Stack: hold still.
const CAKES = 7;
const landsAt = (i: number) => 0.2 + i * 0.048;
const TOPPED = landsAt(CAKES - 1) + 0.03;
const stacked: Show = {
  lead: { stops: [
    [0, {}],
    [0.07, { hx: 0, hy: 0.39, lean: 0.08, turn: 0.6, nx: 0.36, ny: 0.5, np: 1.2, fx: -0.12, fy: 0.52, nod: -0.1 }],
    [0.42, { hx: 0, hy: 0.4, lean: 0.04, turn: 0.6, nx: 0.36, ny: 0.52, np: 1.2, fx: -0.12, fy: 0.52, nod: -0.16 }],
    [0.52, { hy: 0.45, lean: -0.06, turn: -1, nx: -0.38, ny: 0.86, np: -0.1, fx: 0.42, fy: 0.76, nod: -0.12, nfx: -0.12, ffx: 0.13 }, snap],
    [1, { hy: 0.45, lean: -0.06, turn: -1, nx: -0.38, ny: 0.86, np: -0.04, fx: 0.42, fy: 0.76, nod: -0.12, nfx: -0.12, ffx: 0.13 }]] },
  play(f, p, t) {
    for (let i = 0; i < CAKES; i++) { const k = bump(p, landsAt(i) - 0.135, 0.046); f.ny += k * 0.24; f.np -= k * 0.5; f.hy += k * 0.03; f.nod -= k * 0.1; }
    if (p > 0.52) f.hy += abs(sin(t * 5)) * 0.01;
  },
  face: (p) => (p > 0.1 ? 'glad' : 'set'),
  part: { stops: [
    [0, DAZED],
    [0.16, { hy: 0.41, lean: 0, nod: 0, turn: -0.6, nx: -0.36, ny: 0.66, fx: 0.34, fy: 0.76, nfx: -0.16, ffx: 0.17 }],
    [0.5, { hy: 0.365, lean: 0, nod: 0, turn: -0.6, nx: -0.38, ny: 0.62, fx: 0.36, fy: 0.72, nfx: -0.2, ffx: 0.21 }],
    [1, { hy: 0.365, lean: 0, nod: 0, turn: -0.6, nx: -0.38, ny: 0.62, fx: 0.36, fy: 0.72, nfx: -0.2, ffx: 0.21 }]] },
  dance(f, { p, t }) {
    const k = over(p, 0.14, 0.24);
    f.lean += sin(t * 3.6) * 0.09 * k;
    f.hx += sin(t * 3.6 + 0.4) * 0.05 * k;
    f.nod -= sin(t * 3.6) * 0.04 * k;
    f.ny += sin(t * 7) * 0.08 * k;
    f.fy += sin(t * 7 + 2) * 0.08 * k;
    for (let i = 0; i < CAKES; i++) f.sy *= 1 - bump(p, landsAt(i), 0.036) * 0.05;
  },
  look: (p) => (p > 0.66 ? 'glad' : p > 0.18 && p < 0.52 ? 'shout' : 'daze'),
  worn(r, { p, t, D }) {
    crest(r, (w) => {
      const size = max(66, w * 1.42), thick = 21, sway = (i: number) => sin(t * 3.6 - 0.5 - i * 0.14) * i * 4.4;
      let top = 0;
      for (let i = 0; i < CAKES; i++) {
        const u = clamp((p - (landsAt(i) - 0.115)) / 0.115);
        if (u <= 0) break;
        const y = -8 - i * thick, x = sway(i) + (i % 2 ? 5 : -5);
        // Still in the air: from the pan, up, over, and turning.
        if (u < 1) pancake(mix((D - 52) * 4, x, u), mix(90, y, u) - sin(u * PI) * 190, size, cos(u * PI * 4), sin(u * 9) * 0.3);
        else pancake(x, y, size * (1 + bump(p, landsAt(i), 0.05) * 0.12) * (1 - i * 0.02), 1), (top = i);
      }
      const k = over(p, TOPPED, TOPPED + 0.06);
      if (k > 0) at(sway(top) + 5, -10 - top * thick, sin(t * 3.6 - 1.4) * 0.05, size / 54, size / 58, () => {
        // Syrup, finding its own way down; then butter; then the strawberry.
        const run = [34, 58, 26, 66, 40].map((d, i) => 6 + d * over(p, TOPPED + 0.02 * i, TOPPED + 0.16 + 0.03 * i));
        const q = new Path2D(`M-54-3C-46-20 46-20 54-3C56 ${run[4]} 44 ${run[4] + 4} 41 4C36 0 30 6 28 ${run[3]}C26 ${run[3] + 10} 14 ${run[3] + 10} 13 ${run[3]}C12 10 6 8 3 ${run[2]}C0 ${run[2] + 9}-11 ${run[2] + 8}-12 ${run[2]}C-13 10-18 8-21 ${run[1]}C-23 ${run[1] + 10}-35 ${run[1] + 9}-35 ${run[1]}C-36 8-40 4-43 ${run[0] * 0.8}C-48 ${run[0]}-56 ${run[0] * 0.7}-54-3Z`);
        g.save();
        g.scale(k, k);
        pop('#a5521c', q, 7);
        curve('#e8a052', 5, 'M-36-9Q-10-16 20-13');
        g.restore();
        const b = spring((p - TOPPED - 0.08) / 0.12, 1.6);
        if (b > 0) at(-16, -12 - (1 - b) * 120, 0, 1, 1, () => { pop('#fff0a0', P('M-20-12L10-16 24-4-8 2Z'), 6); pop('#ffd95a', P('M-8 2L24-4V8L-8 14ZM-20-12L-8 2V14L-20 0Z'), 4); cut('#fff0a0', 'M-20-12L10-16 24-4-8 2Z'); });
        const c = spring((p - TOPPED - 0.14) / 0.12, 1.6);
        if (c > 0) at(18, -30 - (1 - c) * 170, 0.2, 1.5, 1.5, strawberry);
      });
      // Straight off the stove.
      const hot = over(p, 0.3, 0.5);
      for (const d of [-1, 0, 1]) {
        const u = loop(p * 3.4 + d * 0.29 + 1, 1), q = new Path2D(), y = -46 - top * thick - u * 60;
        for (let j = 0; j <= 8; j++) q[j ? 'lineTo' : 'moveTo'](sway(top) + d * 34 + sin(j * 0.9 + p * 26 + d) * 9, y - j * 8);
        g.globalAlpha = hot * sin(u * PI) * 0.8;
        cord('#fff6e4', 8, q, 0.001);
      }
      g.globalAlpha = 1;
    });
  },
};

// ── Nils ── Snowman: a hat, a carrot, and somebody inside.
const BUILT = 0.42;
const chin = (s: Guest) => (0.4 + s.torso) * s.H * (s.id === 'warden' ? 0.8 : s.id === 'bo' ? 0.86 : 0.9);
const snowman: Show = {
  lead: { stops: [
    [0, {}],
    [0.1, { hx: -0.05, hy: 0.42, lean: -0.28, turn: -0.5, nx: -0.2, ny: 0.66, np: -0.2, fx: 0.12, fy: 0.86, nod: -0.36, sx: 1.06 }],
    [0.15, { hx: 0.06, hy: 0.38, lean: 0.36, turn: -0.5, nx: -0.16, ny: 0.5, np: -0.6, fx: 0.34, fy: 0.64, nod: -0.34, nfx: -0.26, nfa: 0.4, ffx: 0.22 }, snap],
    [BUILT, { hx: 0.06, hy: 0.38, lean: 0.34, turn: -0.5, nx: -0.16, ny: 0.5, np: -0.6, fx: 0.34, fy: 0.64, nod: -0.34, nfx: -0.26, nfa: 0.4, ffx: 0.22 }],
    [0.52, { hy: 0.43, lean: -0.05, turn: -0.6, nx: -0.12, ny: 0.62, np: 0.04, fx: 0.32, fy: 0.96, nod: -0.1, nfx: -0.13, ffx: 0.13 }, ease],
    [1, { hy: 0.43, lean: -0.05, turn: -0.6, nx: -0.12, ny: 0.62, np: 0.04, fx: 0.32, fy: 0.96, nod: -0.1, nfx: -0.13, ffx: 0.13 }]] },
  play(f, p, t) {
    if (p > 0.5) (f.fx += sin(t * 9) * 0.05), (f.nod += sin(t * 4.5) * 0.05);
  },
  face: (p) => (p > 0.46 ? 'glad' : p > 0.13 ? 'shout' : 'set'),
  part: { stops: [
    [0, DAZED],
    [0.14, { hy: 0.4, lean: 0.04, nod: 0.1, turn: -0.2, nx: 0.16, ny: 0.62, fx: 0.06, fy: 0.58, nfx: -0.06, ffx: 0.08 }],
    [BUILT, { hy: 0.4, lean: 0.04, nod: 0.1, turn: -0.2, nx: 0.16, ny: 0.62, fx: 0.06, fy: 0.58, nfx: -0.06, ffx: 0.08 }],
    [BUILT + 0.02, { lean: 0, nod: 0, turn: -0.3, nx: 0.0, ny: 0.3, fx: 0.1, fy: 0.3, nfx: -0.05, ffx: 0.05 }],
    [1, { lean: 0, nod: 0, turn: -0.3, nx: 0.0, ny: 0.3, fx: 0.1, fy: 0.3, nfx: -0.05, ffx: 0.05 }]] },
  dance(f, { p, t }) {
    if (p < BUILT) f.hx += sin(t * 70) * 0.008 * over(p, 0.1, 0.2);
    else (f.nod += sin(t * 3) * 0.14), (f.hy += abs(sin(t * 6)) * 0.008);
  },
  look: (p) => (p > 0.66 ? 'glad' : p > BUILT ? 'daze' : p > 0.12 ? 'hurt' : 'daze'),
  hide: (s) => (s.p < BUILT ? 0 : chin(s)),
  front(s) {
    const { p, t, H } = s, N = chin(s), R = N * 0.41, r = N * 0.315;
    if (p < BUILT + 0.04) {
      // It drifts, and it does not stop at the ankles.
      const k = over(p, 0.14, BUILT), lumps: [number, number, number][] = [];
      if (k > 0) for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, tall = (1 - u * u * 0.8) * H * 0.7 * k; lumps.push([u * R * 1.1, -tall * 0.5 + sin(t * 6 + i) * 1.4, 7 + tall * 0.42]); }
      g.save();
      g.beginPath();
      g.rect(-300, -400, 600, 404);
      g.clip();
      puff(SNOW[1], SNOW[0], lumps, 2.4);
      g.restore();
    }
    const k = spring((p - BUILT) / 0.14, 1.6);
    if (k > 0) {
      const wave = sin(t * 7) * 0.3, y1 = -R * 0.88, y2 = -N + r * 0.78;
      const twig = (d: 1 | -1, a: number) => at(d * r * 0.8, y2, a, d, 1, () => { const q = P('M0 0L30-9 40-20M30-9L44-8M20-6L26-17'); cord('#8a5a34', 3.6, q as Path2D, 1.8); });
      at(0, 0, 0, 2 - k, k, () => {
        twig(1, -0.5 - wave);
        twig(-1, 0.34);
        for (const [y, q] of [[y1, R], [y2, r]] as const) {
          pop(SNOW[1], disc(0, y, q), 2.6);
          g.save();
          g.clip(disc(0, y, q));
          oval(SNOW[0], q * 0.16, y - q * 0.14, q * 0.94);
          oval('#ffffff', q * 0.42, y - q * 0.44, q * 0.4, q * 0.3, 0, 0.5);
          g.restore();
        }
        for (const [x, y] of [[0.12, y2 + r * 0.1], [0.14, y2 + r * 0.62], [0.14, y1 - R * 0.24], [0.14, y1 + R * 0.24]]) { oval(INK, x * R, y, 4.2); oval('#7a7084', x * R + 1.2, y - 1.4, 1.3); }
        // Somebody's best scarf, round what is now the neck.
        const top = -N;
        at(r * 0.5, top + 4, 0.1 + sin(t * 3) * 0.08, 1, 1, () => { pop(RED[0], P('M-7 0H8L10 28H-5Z'), 2.2); cut(PAPER, 'M-6 8H8.6V13H-5.6ZM-5.2 18H9.4V23H-5Z'); });
        const q = new Path2D();
        q.ellipse(0, top, r * 0.92, 6.4, 0, 0, TAU);
        pop(RED[0], q, 2.4);
        curve(RED[1], 2, `M${-r * 0.7} ${top + 1}Q0 ${top + 7} ${r * 0.7} ${top + 1}`);
        curve(RED[2], 2.6, `M${-r * 0.5} ${top - 1}Q0 ${top + 4} ${r * 0.6} ${top - 2}`);
        // A robin, who was looking for exactly this.
        const land = over(p, 0.66, 0.76);
        if (land > 0) at(-r * 0.8 - 30 - (1 - land) * 60, y2 - 24 - (1 - land) * 60 + sin(t * 5) * land, 0, 0.9, 0.9, () => { pop('#8a5a34', P('M-14-2C-14-16 6-20 12-8L18-7 12-3C12 8-2 12-10 7L-20 10Z'), 2.2); cut('#e8562c', 'M12-4C12 7 2 9-2 7-4-1 2-8 9-8Z'); oval(INK, 7, -9, 1.7); if (land < 1) pop('#b98050', new Path2D(`M-8-4Q-12 ${-18 + sin(t * 40) * 14} 2-4Z`), 2); else { line(INK, 1.6, -4, 8, -4, 13); line(INK, 1.6, 2, 8, 2, 13); } });
      });
    }
    // A great soft whump as it all comes together.
    const u = (p - BUILT + 0.03) / 0.14;
    if (u > 0 && u < 0.6) { const lumps: [number, number, number][] = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, d = (R + 6) * (0.7 + snap(u) * 0.75); lumps.push([cos(a) * d, -H * 0.4 + sin(a) * d * 1.1, (15 + (i % 3) * 4) * (1 - u)]); } g.globalAlpha = 1 - (u / 0.6) ** 2; puff('#d3ecf5', '#ffffff', lumps, 2); g.globalAlpha = 1; }
  },
  worn(r, { p }) {
    const on = spring((p - 0.52) / 0.1, 1.6), hat = spring((p - 0.58) / 0.14, 1.6);
    if (p > 0.52) at(r.neck[0], r.neck[1], r.head, 0.25, 0.25, () => at(...NOSE[r.id], 0.06, on, on, carrot));
    if (p > 0.58) crest(r, (w) => at(0, 4 - (1 - hat) * 220, 0.16, w / 46, w / 46, pail));
  },
  across({ p, t }, D, F) {
    const k = over(p, 0.14, 0.18) * (1 - over(p, 0.4, 0.45));
    if (k > 0) {
      g.globalAlpha = k;
      for (let i = 0; i < 4; i++) { const q = new Path2D(); for (let j = 0; j <= 14; j++) { const u = j / 14; q[j ? 'lineTo' : 'moveTo'](mix(-D + 44, 10, u), F - 82 + u * (i - 1) * 24 + sin(u * 9 - t * 18 + i * 2) * 6 * u); } cord('#ffffff', 3.4, q, 1.4); }
      for (let i = 0; i < 26; i++) { const u = loop(t * 1.8 + grain(i), 1), y = F - 82 + u * (grain(i + 6) * 2 - 0.7) * F * 0.9; if (i % 4) oval('#ffffff', mix(-D + 40, 34, u), y + sin(u * 9 + i) * 4, 1.6 + u * 3); else flake(mix(-D + 40, 34, u), y, 4 + u * 6, '#ffffff', t * 4 + i, 1.4); }
      g.globalAlpha = 1;
    }
    const calm = over(p, 0.46, 0.6) * (1 - over(p, 0.95, 1));
    if (calm > 0) for (let i = 0; i < 16; i++) { const u = loop(t * 0.28 + grain(i), 1); g.globalAlpha = calm * sin(u * PI); flake((grain(i + 7) - 0.5) * 190 + sin(t + i) * 8, mix(-F * 2, F, u), 3 + grain(i + 2) * 3.4, '#ffffff', t + i); }
    g.globalAlpha = 1;
  },
};
// Where a carrot goes.
const NOSE: Record<FighterId, readonly [number, number]> = { marlow: [48, -40], tika: [50, -48], bo: [54, -40], yew: [50, -48], rook: [46, -40], pepper: [52, -50], nils: [54, -44], warden: [30, -26] };

// ── The Bellwarden ── Sleepy Chime: it has been a very long day.
const ASLEEP: Part = { hx: 0.04, hy: 0.13, spin: -0.95, lean: 0, turn: -0.3, nod: 0.66, nx: 0.12, ny: 0.2, fx: 0.18, fy: 0.18, nfx: 0.16, nfy: -0.32, nfa: 0.3, ffx: 0.2, ffy: -0.31, ffa: 0.4 };
const Z = 'M-7-8H7V-3L-1 4H7V9H-8V4L0-3H-7Z';
const lullaby: Show = {
  lead: { stops: [
    [0, {}],
    [0.12, { hx: 0.02, hy: 0.36, lean: 0.12, turn: 0.5, nx: 0.32, ny: 0.62, np: 0, fx: 0.3, fy: 0.7, nod: 0.08 }],
    [0.42, { hx: 0.02, hy: 0.36, lean: 0.12, turn: 0.5, nx: 0.32, ny: 0.62, np: 0, fx: 0.3, fy: 0.7, nod: 0.08 }],
    [0.54, { hx: 0, hy: 0.37, lean: 0.06, turn: -0.5, nx: -0.26, ny: 0.46, np: 0, fx: 0.23, fy: 0.79, nod: 0.12 }],
    [1, { hx: 0, hy: 0.37, lean: 0.06, turn: -0.5, nx: -0.26, ny: 0.46, np: 0, fx: 0.23, fy: 0.79, nod: 0.12 }]] },
  play(f, p, t) {
    f.np += sin(t * 3.4) * 0.6 * over(p, 0.08, 0.16) * (1 - 0.7 * over(p, 0.44, 0.54));
    f.hx += sin(t * 1.7) * 0.03;
    f.lean += sin(t * 1.7) * 0.04;
  },
  face: () => 'set',
  part: { stops: [
    [0, DAZED],
    [0.1, DAZED],
    [0.17, { hx: -0.02, hy: 0.44, lean: -0.2, turn: -0.4, nx: -0.16, ny: 1.04, fx: 0.22, fy: 1.06, nod: -0.34, nfx: -0.12, ffx: 0.12 }],
    [0.25, { hx: -0.02, hy: 0.44, lean: -0.22, turn: -0.4, nx: -0.2, ny: 1.0, fx: 0.24, fy: 1.04, nod: -0.36, nfx: -0.12, ffx: 0.12 }],
    [0.33, { hx: -0.04, hy: 0.2, spin: -0.5, lean: 0.3, turn: -0.3, nx: -0.1, ny: 0.3, fx: 0.2, fy: 0.4, nod: 0.3, nfx: 0.06, ffx: 0.24, ffy: 0.04 }],
    [0.42, ASLEEP],
    [1, ASLEEP]] },
  look: (p) => (p > 0.12 ? 'shut' : 'daze'),
  behind({ p, H }) {
    const k = spring((p - 0.3) / 0.1, 1.4), z = H / 112, pillow = P('M-25 1C-33-6-32-22-23-25-8-20 8-20 23-25 32-22 33-6 25 1 10 5-10 5-25 1Z');
    if (k <= 0) return;
    // Two: one to lie on, and one to lean on.
    for (const [x, y, a, big, ink, edge] of [[-0.4, 0, 0, 1.02, NAVY[2], NAVY[0]], [-0.45, -0.17, 0.9, 1.08, PAPER, '#d6bfa8']] as const) at(x * H, y * H, a, k * z * big, k * z * big, () => { pop(ink, pillow, 2.4); curve(edge, 2.4, 'M-18-4Q0 0 18-4M-20-17L-14-15M20-17L14-15'); });
  },
  worn(r, { p, t }) {
    if (p < 0.4) return;
    const k = spring((p - 0.4) / 0.14, 1.6);
    crest(r, (w) => at(-2, 16 - (1 - k) * 200, 0, w / 46, w / 46, () => {
      // A nightcap, with the end of it over one shoulder.
      const q = new Path2D(`M-52 0C-46-60-20-92 20-104C46-112 72-100 ${84 + sin(t * 2) * 4}-70L76-62C62-78 44-76 40-62L52 0Q0 18-52 0Z`);
      pop(NAVY[0], q, 9);
      g.save();
      g.clip(q);
      for (let i = 0; i < 5; i++) curve(i % 2 ? '#8fd4e8' : PAPER, 9, `M-70 ${-18 - i * 24}Q0 ${2 - i * 24} 100 ${-34 - i * 24}`);
      g.restore();
      oval(PAPER, 82 + sin(t * 2) * 4, -62, 16, 16, 6);
      oval('#ffffff', 86 + sin(t * 2) * 4, -67, 6);
      pop(PAPER, P('M-58-6Q0 16 58-6L58 12Q0 34-58 12Z'), 7);
    }));
  },
  front({ p, t, H, W, torso, face }) {
    const k = spring((p - 0.42) / 0.14, 1.4), breath = sin(t * 2.2);
    if (k > 0) at(0, (1 - k) * -H * 0.8, 0, 1, 1, () => {
      // Tucked in: high at the chest, down over the knees, up again for the feet.
      const a = H * (0.03 - torso * 0.78), b = H * 0.6, top = -(H * (0.11 + torso * 0.42) + W * 0.12 + breath * 1.6), knee = -(H * 0.12 + W * 0.17);
      const q = new Path2D(`M${a - 5} 3C${a - 10} ${top * 0.5} ${a - 8} ${top + 1} ${a + 6} ${top}C${mix(a, b, 0.3)} ${top - 1} ${mix(a, b, 0.42)} ${knee} ${mix(a, b, 0.66)} ${knee + 1}C${mix(a, b, 0.78)} ${knee - 4} ${b - 12} ${knee - 11} ${b - 4} ${knee - 4}C${b + 5} ${knee + 6} ${b + 7} -4 ${b + 7} 3Q${mix(a, b, 0.5)} 8 ${a - 5} 3Z`);
      pop(TEAL[0], q, 2.6);
      g.save();
      g.clip(q);
      // Patchwork: no two from the same shirt.
      const cell = 15, inks = [ROSE[0], AMBER[0], NAVY[0], PAPER, TEAL[0], '#f08434'], n = ceil((b - a + 30) / cell);
      g.translate(a - 10, 6);
      g.transform(1, 0.06, 0, 1, 0, 0);
      for (let i = 0; i < n; i++) for (let j = -1; j < 6; j++) { g.fillStyle = inks[(i * 5 + (j + 1) * 2) % 6]!; g.fillRect(i * cell, -(j + 1) * cell, cell + 0.3, cell + 0.3); if ((i + j + 1) % 3 === 0) oval('#ffffff88', (i + 0.5) * cell, -(j + 0.5) * cell, 2.4); }
      g.strokeStyle = '#2c132055';
      g.lineWidth = 1.2;
      g.setLineDash([3, 2.4]);
      g.beginPath();
      for (let i = 0; i < n; i++) g.moveTo(i * cell, -90), g.lineTo(i * cell, 20);
      for (let j = -1; j < 6; j++) g.moveTo(0, -j * cell), g.lineTo(n * cell, -j * cell);
      g.stroke();
      g.setLineDash([]);
      g.restore();
      // Turned down at the top.
      pop(PAPER, new Path2D(`M${a - 6} 1C${a - 12} ${top * 0.5} ${a - 11} ${top - 2} ${a + 5} ${top - 4}C${a + 14} ${top - 5} ${a + 19} ${top - 1} ${a + 15} ${top + 5}C${a + 4} ${top * 0.6} ${a + 6} ${top * 0.3} ${a + 7} 3Z`), 2.2);
    });
    for (let i = 0; i < 3; i++) {
      const u = loop(t * 0.42 + i / 3, 1), on = over(p, 0.46, 0.54) * sin(u * PI);
      if (on <= 0) continue;
      g.globalAlpha = min(1, on * 2);
      at(-H * 0.5 - u * 16 + sin(u * 7) * 5, -H * 0.72 - u * 50, face * (0.16 + sin(u * 6) * 0.14), face * (0.7 + u * 0.8), 0.7 + u * 0.8, () => pop('#d8f3ff', P(Z), 2)); // the right way round, whichever way they went to bed
      g.globalAlpha = 1;
    }
  },
  across({ p, t }, D, F) {
    // The note, soft for once: it goes across on a stave of its own.
    const sung = over(p, 0.1, 0.18) * (1 - over(p, 0.44, 0.52)), wave = (u: number) => -sin(u * PI) * 26 + sin(u * 8 - t * 4) * 5 * sin(u * PI);
    if (sung > 0) {
      const from = -D + 74, to = 6;
      g.globalAlpha = sung;
      for (let i = -1; i <= 1; i++) { const q = new Path2D(); for (let j = 0; j <= 16; j++) { const u = (j / 16) * over(p, 0.1, 0.24); q[j ? 'lineTo' : 'moveTo'](mix(from, to, u), F - 84 + i * 6 * (0.5 + u * 0.7) + wave(u)); } cord('#ffe08a', 1.9, q, 1); }
      for (let i = 0; i < 4; i++) { const u = loop(p * 3 + i / 4, 1); g.globalAlpha = sung * min(1, sin(u * PI) * 2) * (u < over(p, 0.1, 0.24) ? 1 : 0); note(mix(from, to, u), F - 84 + wave(u) + (i % 2) * 5, 8, i % 2 ? '#fff3c0' : '#ffd05c', sin(u * 7) * 0.2, i === 2); }
    }
    g.globalAlpha = 1;
    // A moon and two stars, let down on strings by somebody up above.
    const down = spring((p - 0.36) / 0.24, 1.2);
    if (down <= 0) return;
    const hung = [[2, -F * 0.42 - 44, 20, 0], [-38, -F * 0.42 - 26, 8, 1], [40, -F * 0.42 - 30, 9, 2]] as const;
    for (const [x, y, r, i] of hung) {
      const yy = y - (1 - down) * 260, sway = sin(t * 1.6 + i * 1.4) * 3;
      line('#fff3d6aa', 1.4, x, yy - 420, x + sway, yy - r);
      if (i) star(x + sway, yy, r, STRAW, sway * 0.05);
      else at(x + sway, yy, -0.2 + sway * 0.02, r / 20, r / 20, () => {
        moon();
      });
    }
  },
};

export const SHOWS: Record<FighterId, Show> = { marlow: jig, tika: present, bo: party, yew: crowned, rook: jack, pepper: stacked, nils: snowman, warden: lullaby };
