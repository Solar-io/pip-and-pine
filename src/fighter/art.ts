// Every picture in Thunderbell. The cupboard's screenprint, staged like a night at the theatre:
// flat cut shapes, a heavy plum key line round the whole figure and a finer one inside it, and
// one strong lamp per stage that catches an edge of whoever is standing in front of it.
// Each fighter is a jointed puppet. Poses say where the hips, hands and feet go; the bones follow.
import { LOOKS, STAGE_W, type FighterArt, type FighterId, type FighterView, type Fx, type Pose, type Scene, type StageId } from './contract';
import {
  abs, acos, at, atan2, bee, blob, ceil, clamp, cloth, CONFETTI, cord, cos, curve, cut, dim, disc, ease, edition, exp,
  fade, floor, g, glint, GOLD, grain, ground, halo, heavy, hex, hypot, INK, inking, inks, KEY, leaf, lights, LINE,
  line, lit, loop, mane, max, min, mix, oval, over, P, PAPER, pen, PI, pop, pow, press, prop, puff, res, ribbon, ring,
  round, sheet, sin, snap, solid, spring, sqrt, stamp, STAR5, starburst, step, STRAW, TAU, tube, unit, wash, zoomOf,
  type Box, type Brush, type Dot, type Ink, type Paint,
} from './press';
import { cuckooBox, honeyPot, pancake } from './props';
import { EMBLEMS } from './emblems';
import { apart, SHOWS, type Guest } from './show';
import { flash, WAVES } from './waves';

// ── The lamp ────────────────────────────────────────────────────────────────
// Each stage lights the fighters its own way: which side, what colour, what the floor sends back.
interface Mood { side: 1 | -1; rim: string; rimK: number; rise: number; tint: string; tintK: number; foot: string; footK: number; shadow: string; mirror: number }
const MOODS: Record<StageId, Mood> = {
  terrace: { side: 1, rim: '#ffe0a0', rimK: 0.95, rise: 0.7, tint: '#7a2f3a', tintK: 0.08, foot: '#4a1c30', footK: 0.36, shadow: '#3a1626', mirror: 0 },
  harbor: { side: -1, rim: '#d4f6f0', rimK: 0.95, rise: 0.8, tint: '#12405a', tintK: 0.16, foot: '#0c2c44', footK: 0.4, shadow: '#081d2e', mirror: 0.24 },
  forge: { side: 1, rim: '#ffb04a', rimK: 1, rise: 0.15, tint: '#6b1d10', tintK: 0.06, foot: '#ff6a1e', footK: 0.26, shadow: '#1d0a0c', mirror: 0 },
  orchard: { side: -1, rim: '#fff6c4', rimK: 0.9, rise: 1, tint: '#e0a02a', tintK: 0.06, foot: '#4d5a1e', footK: 0.32, shadow: '#26401f', mirror: 0 },
  frozen: { side: 1, rim: '#f2ffff', rimK: 0.95, rise: 0.9, tint: '#2c6a80', tintK: 0.1, foot: '#7fc8d8', footK: 0.2, shadow: '#1d5468', mirror: 0.36 },
  belltower: { side: -1, rim: '#ffe48e', rimK: 1, rise: 0.6, tint: '#1a2e33', tintK: 0.14, foot: '#101f26', footK: 0.42, shadow: '#0a1418', mirror: 0 },
};
const STUDIO: Mood = { side: 1, rim: '#fff0bf', rimK: 0.9, rise: 0.8, tint: '#7a2f3a', tintK: 0, foot: '#4a1c30', footK: 0.3, shadow: '#3a1626', mirror: 0 };
let mood = STUDIO;

// ── Bones and poses ─────────────────────────────────────────────────────────
// Distances are fractions of the fighter's height, heights are above the floor, angles in radians
// with plus leaning towards the opponent. n is the limb nearest to us, f the far one.
const BLANK = {
  hx: 0, hy: 0.42, // hips
  lean: 0.14, turn: -0.75, nod: 0, // chest angle; near shoulder back (-1) or thrown forward (1); chin down
  nx: 0.1, ny: 0.62, np: 0, // near hand, and which way what it holds points: 0 is up, plus is forward
  fx: 0.3, fy: 0.66, fp: 0,
  nfx: -0.21, nfy: 0, nfa: 0, // near foot: ankle, and toes down
  ffx: 0.17, ffy: 0, ffa: 0,
  spin: 0, // the whole body, about the hips
  sx: 1, sy: 1, // squash
  reach: 1, coil: 1, // near arm and both shins, for those who can lengthen them
  windx: 0, windy: 0, // which way loose cloth is blown, in body heights; plus is forward, plus is down
};
export type Frame = typeof BLANK;
export type Part = Partial<Frame>;
const JOINTS = Object.keys(BLANK) as (keyof Frame)[];
const blend = (a: Frame, b: Frame, k: number) => {
  const out = {} as Frame;
  for (const j of JOINTS) out[j] = mix(a[j], b[j], k);
  return out;
};

export type Stop = readonly [when: number, to: Part, how?: (k: number) => number];
type From = 'stand' | 'low' | 'air';
export interface Move { from?: From; stops: readonly Stop[] }
const LOW: Part = { hy: 0.235, hx: -0.04, lean: 0.34, nx: 0.16, ny: 0.42, fx: 0.33, fy: 0.44, nfx: -0.24, ffx: 0.19, nod: -0.06 };
const AIR: Part = { hy: 0.5, hx: 0, lean: 0.1, nfx: -0.15, nfy: 0.13, nfa: 0.8, ffx: 0.1, ffy: 0.24, ffa: 0.25, nx: 0.06, ny: 0.68, fx: 0.3, fy: 0.76 };

const STAND: Part = {}; // back to the fighter's own stance, wherever the move began

const COMMON: Record<Pose, Move> = {
  idle: { stops: [[0, {}]] },
  walk: { stops: [[0, { lean: 0.2, windx: -0.12 }]] },
  back: { stops: [[0, { lean: 0.0, nx: 0.14, ny: 0.68, fx: 0.27, fy: 0.72, windx: 0.12 }]] },
  crouch: { from: 'low', stops: [[0, {}]] },
  jump: { from: 'air', stops: [
    [0, { hy: 0.4, nfx: -0.12, nfy: 0, nfa: 0.5, ffx: 0.08, ffy: 0, lean: 0.05, ny: 0.8, fy: 0.95, fx: 0.22, windy: 0.1 }],
    [0.18, { hy: 0.52, nfx: -0.12, nfy: 0.03, nfa: 1.1, ffx: 0.1, ffy: 0.2, ny: 0.86, fy: 1.0, fx: 0.2, windy: 0.16 }],
    [0.5, { hy: 0.52, nfx: -0.17, nfy: 0.2, ffx: 0.12, ffy: 0.3, lean: 0.24, nx: 0.02, ny: 0.62, fx: 0.3, fy: 0.7 }],
    [0.85, { hy: 0.5, nfx: -0.16, nfy: 0.06, nfa: 0.4, ffx: 0.12, ffy: 0.08, ffa: 0.2, nx: -0.12, ny: 0.84, fx: 0.32, fy: 0.88, windy: -0.22 }],
    [1, { hy: 0.44, nfx: -0.2, nfy: 0, nfa: 0, ffx: 0.16, ffy: 0, ffa: 0, nx: -0.1, ny: 0.8, fx: 0.32, fy: 0.82, windy: -0.24 }]] },
  block: { stops: [[0, {}], [0.14, { hx: -0.05, lean: -0.08, turn: -0.1, nx: 0.17, ny: 0.8, fx: 0.24, fy: 0.72, nod: 0.24, nfx: -0.24 }, snap]] },
  lowblock: { from: 'low', stops: [[0, {}], [0.14, { hx: -0.07, lean: 0.16, turn: -0.1, nx: 0.17, ny: 0.56, fx: 0.25, fy: 0.46, nod: 0.26 }, snap]] },
  punch: { stops: [
    [0, {}],
    [0.25, { hx: -0.07, hy: 0.4, lean: -0.08, turn: -1.15, nx: -0.24, ny: 0.62, fx: 0.28, fy: 0.68, nod: 0.05 }],
    [0.32, { hx: -0.07, hy: 0.4, lean: -0.1, turn: -1.2, nx: -0.26, ny: 0.62, fx: 0.28, fy: 0.68, nod: 0.05 }],
    [0.38, { hx: 0.07, hy: 0.4, lean: 0.33, turn: 1, nx: 0.6, ny: 0.68, fx: 0.0, fy: 0.56, nod: -0.16, nfx: -0.23, nfa: 0.55, ffx: 0.24, windx: -0.2 }, snap],
    [0.64, { hx: 0.07, hy: 0.4, lean: 0.31, turn: 0.95, nx: 0.585, ny: 0.67, fx: 0.0, fy: 0.55, nod: -0.16, nfx: -0.23, nfa: 0.5, ffx: 0.24 }],
    [1, {}, ease]] },
  kick: { stops: [
    [0, {}],
    [0.26, { hx: 0.02, hy: 0.45, lean: -0.16, turn: -0.3, nfx: 0.07, nfy: 0.36, nfa: 0.5, ffx: 0.06, nx: -0.12, ny: 0.62, fx: 0.24, fy: 0.72 }],
    [0.32, { hx: 0.02, hy: 0.45, lean: -0.2, turn: -0.3, nfx: 0.07, nfy: 0.38, nfa: 0.4, ffx: 0.06, nx: -0.14, ny: 0.62, fx: 0.24, fy: 0.72 }],
    [0.38, { hx: 0.13, hy: 0.47, coil: 1.14, lean: -0.46, turn: 0.5, nfx: 0.68, nfy: 0.52, nfa: -1.05, ffx: 0.05, ffa: 0, nx: -0.26, ny: 0.5, fx: 0.12, fy: 0.72, nod: 0.3, windx: -0.24 }, snap],
    [0.64, { hx: 0.13, hy: 0.47, coil: 1.14, lean: -0.44, turn: 0.5, nfx: 0.67, nfy: 0.51, nfa: -1.05, ffx: 0.05, nx: -0.26, ny: 0.5, fx: 0.12, fy: 0.72, nod: 0.3 }],
    [0.8, { hx: 0.04, hy: 0.45, lean: -0.1, nfx: 0.16, nfy: 0.26, nfa: 0.2, ffx: 0.06 }, ease],
    [1, {}, ease]] },
  lowpunch: { from: 'low', stops: [
    [0, {}],
    [0.3, { hx: -0.08, turn: -1.1, lean: 0.12, nx: -0.16, ny: 0.4 }],
    [0.38, { hx: 0.03, turn: 1, lean: 0.52, nx: 0.6, ny: 0.4, fx: 0.06, fy: 0.36, nod: -0.4, windx: -0.12 }, snap],
    [0.64, { hx: 0.03, turn: 0.95, lean: 0.5, nx: 0.58, ny: 0.395, fx: 0.06, fy: 0.36, nod: -0.4 }],
    [1, {}, ease]] },
  sweep: { from: 'low', stops: [
    [0, {}],
    [0.3, { hx: -0.06, hy: 0.21, lean: 0.4, turn: -0.4, nfx: -0.12, nfy: 0.05, nfa: 0.5, ffx: 0.06, nx: -0.1, ny: 0.3, fx: 0.3, fy: 0.4 }],
    [0.38, { hx: 0.03, hy: 0.19, coil: 1.12, lean: -0.42, turn: 0.4, nfx: 0.68, nfy: 0.02, nfa: -0.32, ffx: -0.04, ffa: 0.5, nx: -0.3, ny: 0.06, fx: 0.12, fy: 0.5, nod: 0.36, windx: -0.2 }, snap],
    [0.64, { hx: 0.03, hy: 0.19, coil: 1.12, lean: -0.4, turn: 0.4, nfx: 0.67, nfy: 0.02, nfa: -0.32, ffx: -0.04, ffa: 0.5, nx: -0.3, ny: 0.06, fx: 0.12, fy: 0.5, nod: 0.36 }],
    [1, {}, ease]] },
  airpunch: { from: 'air', stops: [
    [0, {}],
    [0.3, { lean: -0.1, turn: -1.1, nx: -0.22, ny: 0.82, fx: 0.26, fy: 0.7 }],
    [0.38, { lean: 0.5, turn: 1, nx: 0.56, ny: 0.5, fx: -0.06, fy: 0.72, nfx: -0.22, nfy: 0.22, ffx: 0.02, ffy: 0.28, windy: -0.16 }, snap],
    [0.7, { lean: 0.48, turn: 1, nx: 0.55, ny: 0.49, fx: -0.06, fy: 0.72, nfx: -0.22, nfy: 0.22, ffx: 0.02, ffy: 0.28, windy: -0.2 }],
    [1, {}, ease]] },
  airkick: { from: 'air', stops: [
    [0, {}],
    [0.3, { lean: 0.2, nfx: 0.02, nfy: 0.32, ffx: 0.06, ffy: 0.3 }],
    [0.38, { lean: -0.3, turn: 0.4, hy: 0.5, hx: 0.05, coil: 1.1, nfx: 0.64, nfy: 0.3, nfa: -0.6, ffx: -0.04, ffy: 0.3, ffa: 0.9, nx: -0.26, ny: 0.74, fx: 0.2, fy: 0.82, nod: 0.3, windx: -0.2, windy: -0.16 }, snap],
    [0.7, { lean: -0.28, turn: 0.4, hy: 0.5, hx: 0.05, coil: 1.1, nfx: 0.63, nfy: 0.29, nfa: -0.6, ffx: -0.04, ffy: 0.3, ffa: 0.9, nx: -0.26, ny: 0.74, fx: 0.2, fy: 0.82, nod: 0.3, windx: -0.1, windy: -0.2 }],
    [1, {}, ease]] },
  uppercut: { stops: [
    [0, LOW],
    [0.28, { ...LOW, hy: 0.24, lean: 0.42, turn: -1, nx: -0.12, ny: 0.22, fx: 0.26, fy: 0.5 }],
    [0.32, { ...LOW, hy: 0.23, lean: 0.44, turn: -1, nx: -0.12, ny: 0.2, fx: 0.26, fy: 0.5 }],
    [0.4, { hx: 0.06, hy: 0.5, lean: -0.12, turn: 1, nx: 0.27, ny: 1.12, fx: -0.06, fy: 0.5, nfx: -0.1, nfa: 0.8, ffx: 0.13, ffa: 0.35, nod: -0.42, windy: 0.3, sy: 1.03, sx: 0.98 }, snap],
    [0.64, { hx: 0.06, hy: 0.49, lean: -0.12, turn: 1, nx: 0.25, ny: 1.1, fx: -0.06, fy: 0.5, nfx: -0.1, nfa: 0.7, ffx: 0.13, ffa: 0.2, nod: -0.4, windy: -0.05 }],
    [1, {}, ease]] },
  throw: { stops: [
    [0, {}],
    [0.22, { hx: 0.06, lean: 0.34, turn: 0.3, nx: 0.46, ny: 0.7, fx: 0.48, fy: 0.62, nod: -0.1 }, snap],
    [0.36, { hx: -0.04, hy: 0.36, lean: 0.08, turn: 0.2, nx: 0.24, ny: 0.62, fx: 0.3, fy: 0.54 }],
    [0.48, { hx: 0, hy: 0.45, lean: -0.24, turn: 0.1, nx: 0.0, ny: 1.06, fx: 0.18, fy: 1.08, nod: -0.2 }, ease],
    [0.62, { hx: 0.09, hy: 0.38, lean: 0.5, turn: 0.6, nx: 0.55, ny: 0.6, fx: 0.52, fy: 0.72, nod: -0.2, windx: -0.2, nfa: 0.5 }, snap],
    [0.76, { hx: 0.08, hy: 0.38, lean: 0.46, turn: 0.6, nx: 0.5, ny: 0.5, fx: 0.48, fy: 0.62, nod: -0.2 }],
    [1, {}, ease]] },
  thrown: { from: 'air', stops: [
    [0, { spin: -0.6, nx: 0.3, ny: 0.9, fx: 0.4, fy: 0.7, windy: -0.1 }],
    [1, { spin: -6.98, hy: 0.44, nx: -0.26, ny: 0.8, fx: 0.4, fy: 0.9, nfx: -0.2, nfy: 0.08, ffx: 0.26, ffy: 0.16, windx: 0.2, windy: -0.1 }]] },
  special1: { stops: [[0, {}]] },
  special2: { stops: [[0, {}]] },
  // Everyone has their own.
  special3: { stops: [[0, {}]] },
  super: { stops: [[0, {}]] },
  // Both halves of a finisher are in show.ts.
  finisher: { stops: [[0, {}]] },
  finished: { stops: [[0, {}]] },
  hurt: { stops: [
    [0, { hx: -0.03, lean: -0.3, turn: -0.2, nod: -0.5, nx: 0.1, ny: 0.5, fx: 0.32, fy: 0.62, windx: 0.2 }],
    [0.3, { hx: -0.09, hy: 0.39, lean: -0.46, turn: -0.4, nod: -0.34, nx: -0.02, ny: 0.42, fx: 0.34, fy: 0.8, nfx: -0.28, ffx: 0.18, ffa: -0.35, windx: 0.22 }, snap],
    [1, { hx: -0.03, lean: -0.05, nod: 0.12, nx: 0.08, ny: 0.55, fx: 0.28, fy: 0.6 }, ease]] },
  fall: { from: 'air', stops: [
    [0, { hy: 0.42, spin: -0.7, lean: -0.3, nod: 0.3, nx: 0.2, ny: 0.86, fx: 0.36, fy: 0.74, nfx: 0.05, nfy: 0.05, ffx: 0.24, ffy: 0.14, windx: 0.2 }],
    [0.55, { hy: 0.36, spin: -1.5, lean: 0.3, nod: 0.2, nx: 0.34, ny: 0.72, fx: 0.4, fy: 0.6, nfx: 0.12, nfy: 0.0, ffx: 0.3, ffy: 0.1, windx: 0.2, windy: -0.2 }],
    [1, { hy: 0.24, spin: -1.75, lean: 0.24, nod: 0.3, nx: 0.36, ny: 0.8, fx: 0.4, fy: 0.62, nfx: 0.16, nfy: 0.03, ffx: 0.34, ffy: 0.14, windx: 0.1, windy: -0.24 }]] },
  down: { stops: [[0, { hy: 0.1, spin: -1.5, lean: -0.02, turn: -0.3, nod: 0.0, nx: 0.13, ny: 0.23, fx: -0.13, fy: 0.55, nfx: 0.03, nfy: -0.29, nfa: 0.1, ffx: 0.14, ffy: -0.24, ffa: -0.1 }]] },
  getup: { from: 'low', stops: [
    [0, { hy: 0.1, spin: -1.5, lean: 0, turn: -0.3, nx: 0.13, ny: 0.23, fx: -0.13, fy: 0.55, nfx: 0.03, nfy: -0.29, nfa: 0.1, ffx: 0.14, ffy: -0.24, ffa: -0.1 }],
    [0.4, { hy: 0.15, hx: -0.1, spin: -0.4, lean: 0.4, turn: 0.2, nx: -0.12, ny: 0.05, fx: 0.24, fy: 0.3, nfx: 0.06, nfy: 0.0, ffx: 0.24, ffy: 0.1, nod: 0.3 }, ease],
    [0.7, { hy: 0.2, hx: -0.04, spin: 0, lean: 0.62, turn: 0.4, nx: 0.12, ny: 0.1, fx: 0.24, fy: 0.24, nod: -0.1 }, ease],
    [1, STAND, ease]] },
  dizzy: { stops: [[0, { hy: 0.38, lean: 0.22, nod: 0.3, nx: 0.0, ny: 0.32, fx: 0.24, fy: 0.3, nfx: -0.17, ffx: 0.17, turn: -0.4 }]] },
  win: { stops: [
    [0, {}],
    [0.2, { hy: 0.36, lean: 0.2, nx: -0.1, ny: 0.4, fx: 0.1, fy: 0.4 }],
    [0.36, { hy: 0.47, lean: -0.06, turn: -0.6, nx: -0.17, ny: 1.12, fx: 0.24, fy: 0.46, nod: -0.24, nfx: -0.13, ffx: 0.13 }, snap],
    [1, { hy: 0.465, lean: -0.06, turn: -0.6, nx: -0.17, ny: 1.1, fx: 0.24, fy: 0.46, nod: -0.2, nfx: -0.13, ffx: 0.13 }]] },
  intro: { stops: [
    [0, { hy: 0.465, lean: 0, turn: -0.4, nx: -0.12, ny: 0.4, fx: 0.16, fy: 0.42, nfx: -0.1, ffx: 0.1 }],
    [0.55, { hy: 0.465, lean: -0.04, turn: -0.5, nx: -0.12, ny: 0.4, fx: 0.16, fy: 0.42, nfx: -0.1, ffx: 0.1, nod: -0.1 }],
    [1, {}, ease]] },
};

export type Mien = 'set' | 'shout' | 'hurt' | 'daze' | 'shut' | 'glad';
// A blow counts from a third of the way through, and the picture may freeze right there, so the
// arm has to be out by then: the wind-up is played slightly fast and the strike slightly long.
const blow = (pose: Pose, p: number) => (!STRIKES.has(pose) || pose === 'throw' ? p : p < 1 / 3 ? p * 1.2 : p < 2 / 3 ? 0.4 + (p - 1 / 3) * 0.78 : 0.66 + (p - 2 / 3) * 1.02);

function mien(id: FighterId, pose: Pose, p: number, by?: FighterId): Mien {
  if (pose === 'finisher') return SHOWS[id].face(p);
  if (pose === 'finished' && by) return SHOWS[by].look(p);
  if (pose === 'hurt' || pose === 'fall' || pose === 'thrown') return 'hurt';
  if (pose === 'down') return 'shut';
  if (pose === 'getup') return p < 0.45 ? 'shut' : 'set';
  if (pose === 'dizzy') return 'daze';
  if (pose === 'win') return p > 0.3 ? 'glad' : 'set';
  if (STRIKES.has(pose) && p > 0.3 && p < 0.72) return 'shout';
  return 'set';
}
const STRIKES = new Set<Pose>(['punch', 'kick', 'lowpunch', 'sweep', 'airpunch', 'airkick', 'uppercut', 'throw', 'special1', 'special2', 'special3', 'super']);

interface Build {
  torso: number; upper: number; fore: number; thigh: number; shin: number; // bones, in heights
  sh: number; hw: number; // half the shoulders, half the hips
  ankle: number; hand: number; // ankle above the sole; hand size, 1 is Marlow's
}
interface Cast {
  build: Build;
  stance: Part;
  low?: Part;
  air?: Part;
  moves?: Partial<Record<Pose, Move>>;
  dyes: readonly [Dye, Dye]; // everyday palette, and the spare
  draw(r: Rig): void;
  shine?(r: Rig): void; // lamps and eyes: drawn last, straight onto the stage
}
type Dye = Record<string, Paint>;

export type Pt = readonly [number, number];
export interface Rig {
  id: FighterId; pose: Pose; p: number; t: number; H: number; f: Frame; look: Mien; dye: Dye; b: Build;
  hip: Pt; neck: Pt; body: number; head: number; // points and angles, world units about the feet
  ns: Pt; ne: Pt; nh: Pt; nha: number; // near shoulder, elbow, wrist, angle of the forearm
  fs: Pt; fe: Pt; fh: Pt; fha: number;
  nk: Pt; na: Pt; nfa: number; // near knee, ankle, angle of the foot
  fk: Pt; fa: Pt; ffa: number;
  nhip: Pt; fhip: Pt;
  np: number; fp: number; // props
  wx: number; wy: number; // wind on loose cloth, world units
  open: boolean; // hands open
}

// Where two bones meet between two points. `bend` picks the side.
function joint(a: Pt, b: Pt, l1: number, l2: number, bend: 1 | -1): [Pt, Pt] {
  const dx = b[0] - a[0], dy = b[1] - a[1], far = max(0.01, hypot(dx, dy)), reach = (l1 + l2) * 1.04;
  const d = clamp(far, abs(l1 - l2) + 0.5, reach - 0.01), k = atan2(dy, dx), s = max(1, d / (l1 + l2 - 0.05));
  const q = acos(clamp((l1 * l1 * s * s + d * d - l2 * l2 * s * s) / (2 * l1 * s * d), -1, 1)) * bend;
  return [[a[0] + cos(k + q) * l1 * s, a[1] + sin(k + q) * l1 * s], [a[0] + cos(k) * d, a[1] + sin(k) * d]];
}

// Getting up with something long in hand: held clear of the floor, or leant on.
const rise = (half: Part, knee: Part): Move => {
  const [a, b, c, d] = COMMON.getup.stops;
  return { from: 'low', stops: [a, [b[0], { ...b[1], ...half }, b[2]], [c[0], { ...c[1], ...knee }, c[2]], d] };
};

function frameOf(cast: Cast, pose: Pose, p: number, t: number, move = cast.moves?.[pose] ?? COMMON[pose]): Frame {
  const base: Frame = { ...BLANK, ...cast.stance, ...(move.from === 'low' ? { ...LOW, ...cast.low } : move.from === 'air' ? { ...AIR, ...cast.air } : {}) };
  const s = move.stops, full = (to: Part): Frame => to === STAND ? { ...BLANK, ...cast.stance } : { ...base, ...to };
  let i = 0;
  while (i < s.length - 1 && s[i + 1][0] <= p) i++;
  const a = full(s[i][1]), next = s[i + 1];
  let f = a;
  if (next) f = blend(a, full(next[1]), (next[2] ?? ease)(clamp((p - s[i][0]) / max(0.001, next[0] - s[i][0]))));
  else f = { ...a };

  // Things that never stop: breath, footwork, swaying.
  const breath = sin(t * 2.9);
  if (pose === 'idle' || pose === 'crouch' || pose === 'block' || pose === 'lowblock') {
    const k = pose === 'idle' ? 1 : 0.45;
    f.hy += breath * 0.008 * k - 0.004;
    f.ny += sin(t * 2.9 - 0.7) * 0.014 * k;
    f.fy += sin(t * 2.9 - 1.1) * 0.016 * k;
    f.fx += cos(t * 2.9 - 0.4) * 0.008 * k;
    f.lean += breath * 0.014 * k;
    f.windx += sin(t * 1.3) * 0.02;
  } else if (pose === 'walk' || pose === 'back') {
    const w = p * TAU, dir = pose === 'walk' ? 1 : -1;
    const foot = (q: number): [number, number] => [cos(q) * 0.2, max(0, -sin(q) * dir) * 0.11];
    const [ax, ay] = foot(w), [bx, by] = foot(w + PI);
    f.nfx = -0.03 + ax;
    f.nfy = ay;
    f.nfa = ay * 3.4;
    f.ffx = -0.01 + bx;
    f.ffy = by;
    f.ffa = by * 3.4;
    f.hy += 0.018 * abs(sin(w)) - 0.008;
    f.nx -= cos(w) * 0.03 * dir;
    f.fx += cos(w) * 0.03 * dir;
    f.ny += sin(w * 2) * 0.012;
    f.fy += sin(w * 2 + 1) * 0.012;
  } else if (pose === 'dizzy') {
    f.hx += sin(t * 2.2) * 0.05;
    f.lean += sin(t * 2.2 + 0.6) * 0.14;
    f.nod += sin(t * 2.2 + 1.4) * 0.24;
    f.nx += sin(t * 2.2 + 0.2) * 0.06;
    f.fx += sin(t * 2.2 + 0.4) * 0.06;
  } else if (pose === 'super' && p < 0.32) {
    f.hx += sin(t * 52) * 0.005;
    f.hy += sin(t * 9) * 0.006;
  } else if (pose === 'win' || pose === 'intro') {
    f.hy += breath * 0.006;
    f.ny += sin(t * 5) * 0.012;
  }
  return f;
}

function solve(id: FighterId, cast: Cast, v: { pose: Pose; p: number; t: number; by?: FighterId }, f: Frame, alt: boolean): Rig {
  const H = LOOKS[id].height, b = cast.build;
  const hip: Pt = [f.hx * H, -f.hy * H];
  const up: Pt = [sin(f.lean), -cos(f.lean)], fore: Pt = [cos(f.lean), sin(f.lean)];
  const neck: Pt = [hip[0] + up[0] * b.torso * H, hip[1] + up[1] * b.torso * H];
  const sh = (k: number): Pt => [neck[0] - up[0] * 0.035 * H + fore[0] * b.sh * H * k, neck[1] - up[1] * 0.035 * H + fore[1] * b.sh * H * k + abs(k) * 0.006 * H];
  const socket = (k: number): Pt => [hip[0] + fore[0] * b.hw * H * k, hip[1] + fore[1] * b.hw * H * k];
  const p = (x: number, y: number): Pt => [x * H, -y * H];
  let ns = sh(f.turn), fs = sh(-f.turn * 0.85), nhip = socket(-0.55), fhip = socket(0.55);
  let [ne, nh] = joint(ns, p(f.nx, f.ny), b.upper * H * f.reach, b.fore * H * f.reach, 1);
  let [fe, fh] = joint(fs, p(f.fx, f.fy), b.upper * H, b.fore * H, 1);
  const foot = (x: number, y: number, a: number): Pt => [x * H, -y * H - b.ankle * H * cos(min(1.2, abs(a))) - max(0, sin(a)) * 0.08 * H];
  let [nk, na] = joint(nhip, foot(f.nfx, f.nfy, f.nfa), b.thigh * H, b.shin * H * f.coil, -1);
  let [fk, fa] = joint(fhip, foot(f.ffx, f.ffy, f.ffa), b.thigh * H, b.shin * H * f.coil, -1);
  let head = f.lean * 0.3 + f.nod, top = neck;
  if (f.spin) {
    const c = cos(f.spin), s = sin(f.spin);
    const turn = (q: Pt): Pt => [hip[0] + (q[0] - hip[0]) * c - (q[1] - hip[1]) * s, hip[1] + (q[0] - hip[0]) * s + (q[1] - hip[1]) * c];
    [ns, ne, nh, fs, fe, fh, nk, na, fk, fa, nhip, fhip, top] = [ns, ne, nh, fs, fe, fh, nk, na, fk, fa, nhip, fhip, top].map(turn);
    head += f.spin;
    // A tipped-over body keeps its hands on top of the floor.
    const far = ground - 0.035 * H, near = ground + 0.005 * H;
    if (fh[1] > far || fe[1] > far) [fe, fh] = joint(fs, [fh[0], min(far, fh[1])], b.upper * H, b.fore * H, fe[1] > far ? -1 : 1);
    if (nh[1] > near) [ne, nh] = joint(ns, [nh[0], near], b.upper * H * f.reach, b.fore * H * f.reach, 1);
  }
  const angle = (u: Pt, w: Pt) => atan2(w[1] - u[1], w[0] - u[0]);
  return {
    id, pose: v.pose, p: v.p, t: v.t, H, f, look: mien(id, v.pose, v.p, v.by), dye: cast.dyes[alt ? 1 : 0], b,
    hip, neck: top, body: f.lean + f.spin, head,
    ns, ne, nh, nha: angle(ne, nh), fs, fe, fh, fha: angle(fe, fh),
    nk, na, nfa: f.nfa + f.spin, fk, fa, ffa: f.ffa + f.spin, nhip, fhip, np: f.np + f.spin, fp: f.fp + f.spin,
    wx: f.windx * H, wy: f.windy * H,
    open: v.pose === 'block' || v.pose === 'lowblock' || v.pose === 'dizzy' || v.pose === 'hurt' || v.pose === 'fall' || v.pose === 'thrown' || v.pose === 'down' || v.pose === 'finished' || (v.pose === 'throw' && (v.p < 0.3 || v.p > 0.6)),
  };
}

// ── Parts everybody has ─────────────────────────────────────────────────────

function eyes(look: Mien, skin: Paint, x1: number, x2: number, y: number, s: number, brow: string, bw: number, lash = false, iris = INK) {
  const both = [[x1, 1, 1], [x2, -1, 0.84]] as const; // place, which way the nose is, width
  if (look === 'hurt') {
    for (const [x, n, k] of both) line(INK, 5 * s, x - 9 * n * s * k, y - 7 * s, x + 6 * n * s * k, y, x - 9 * n * s * k, y + 7 * s);
  } else if (look === 'daze') {
    for (const [x, n, k] of both) {
      oval(PAPER, x, y, 10 * s * k, 10.5 * s, 3.4 * s);
      oval(INK, x + n * 2.4 * s, y + 1.5 * s, (n > 0 ? 5.6 : 3.4) * s);
      oval(PAPER, x + n * 2.4 * s, y + 1.5 * s, (n > 0 ? 2.8 : 1.2) * s);
    }
  } else if (look === 'shut' || look === 'glad') {
    const d = look === 'glad' ? -1 : 1;
    for (const [x, , k] of both) {
      if (inking) continue;
      g.lineWidth = 5 * s;
      g.strokeStyle = INK;
      g.beginPath();
      g.moveTo(x - 9 * s * k, y - 2 * s * d);
      g.quadraticCurveTo(x, y + 9 * s * d, x + 9 * s * k, y - 2 * s * d);
      g.stroke();
    }
  } else {
    const wide = look === 'shout';
    for (const [x, n, k] of both) {
      oval(PAPER, x, y, 9 * s * k, (wide ? 10.5 : 9.5) * s);
      oval(iris, x + 2.2 * s, y + 0.8 * s, 5.4 * s * k, 7.4 * s);
      oval(INK, x + 2.6 * s, y + 0.8 * s, 3.2 * s * k, 5 * s);
      oval('#ffffff', x + 0.2 * s, y - 3 * s, 2.3 * s * k, 2.5 * s);
      // A heavy lid, lower towards the nose, does the scowling.
      const drop = wide ? 6 : 4.5;
      if (!inking) {
        g.fillStyle = skin[1];
        g.beginPath();
        g.moveTo(x - 12 * s * n, y - 12 * s);
        g.lineTo(x + 11 * s * n, y - 12 * s);
        g.lineTo(x + 11 * s * n * k, y - drop * s);
        g.lineTo(x - 11 * s * n * k, y - 9.5 * s);
        g.fill();
      }
      line(INK, 4 * s, x - 10 * s * n * k, y - 8.5 * s, x + 10 * s * n * k, y - drop * s);
      if (lash) line(INK, 3.4 * s, x - 10 * s * n * k, y - 8 * s, x - 15 * s * n * k, y - 11 * s);
    }
  }
  const tilt = { set: 5, shout: 8, hurt: -6, daze: -7, shut: 0, glad: -3 }[look], up = { set: 15, shout: 15, hurt: 17, daze: 20, shut: 15, glad: 21 }[look];
  for (const [x, n, k] of both) {
    if (inking) continue;
    g.fillStyle = brow;
    g.strokeStyle = INK;
    g.lineWidth = 2.4 * s;
    g.beginPath();
    const ox = x - 13 * s * n * k, ix = x + 11 * s * n * k, oy = y - (up + tilt * 0.6) * s, iy = y - (up - tilt) * s;
    g.moveTo(ox, oy + bw * 0.4 * s);
    g.quadraticCurveTo(x, (oy + iy) / 2 - bw * 0.9 * s, ix, iy - bw * 0.5 * s);
    g.lineTo(ix, iy + bw * 0.6 * s);
    g.quadraticCurveTo(x, (oy + iy) / 2 + bw * 0.5 * s, ox, oy + bw * 0.4 * s);
    g.stroke();
    g.fill();
  }
}
function mouth(look: Mien, x: number, y: number, s: number) {
  at(x, y, 0, s, s, () => {
    if (look === 'shout') {
      cut('#7a1626', 'M-17-9Q0-5 18-12 24-6 19 9 12 19-2 18-15 16-17-9Z', 3.6);
      cut('#ee6a5c', 'M-10 12Q0 4 12 9 8 17-2 16-8 15-10 12Z');
      cut('#fffaf0', 'M-14-7Q0-3 16-10L15-4Q0 2-14-1Z');
    } else if (look === 'hurt') {
      cut('#fffaf0', 'M-13-5Q2-9 16-6 19 2 14 7 0 10-12 7-16 0-13-5Z', 3.6);
      line(INK, 2.4, -13, 1, 16, 0);
      line(INK, 2.2, -4, -6, -4, 8);
      line(INK, 2.2, 6, -7, 6, 8);
    } else if (look === 'glad') {
      cut('#7a1626', 'M-17-8Q0-2 19-11 19 6 5 13-12 13-17-8Z', 3.6);
      cut('#fffaf0', 'M-14-6Q0-1 16-8L14-2Q0 4-12 0Z');
      cut('#ee6a5c', 'M-6 8Q3 1 11 7 4 13-6 8Z');
    } else if (look === 'daze') {
      curve(INK, 4, 'M-14 0Q-8-6-3 0T8 0 17-2');
      cut('#ee6a5c', 'M2 1H12Q13 12 7 12T2 1Z', 3);
    } else curve(INK, 4.4, look === 'shut' ? 'M-10 2Q0-3 11 1' : 'M-13 2Q2 5 15-4');
  });
}

const FIST = 'M-6-14L6-17Q14-24 27-21 41-18 43-5 45 9 36 17 22 24 8 20L-6 14Z';
const PALM = 'M-6-13L10-18Q26-20 29-6 30 10 18 18 6 20-6 13Z';
const DIGITS = 'M4-15Q8-29 17-36M20-13L41-24M25-3L49-7M21 9L43 14';
function hand(p: Paint, x: number, y: number, a: number, size: number, open: boolean, key: string) {
  at(x, y, a, size, size, () => stamp(`hand${key}${open ? 1 : 0}`, [-14, -50, 78, 84], open ? [PALM] : [FIST], () => {
    if (open) {
      curve(INK, 17, DIGITS);
      solid(p, PALM, 7);
      curve(p[0], 11.4, DIGITS);
      curve(p[2], 3, 'M7-21Q10-30 17-34M26-17L40-24M31-6L46-8');
    } else {
      solid(p, FIST, 8);
      curve(p[1], 4.4, 'M29-13Q36-14 41-9M29-3H42M29 7Q36 8 39 12');
      solid(p, 'M6-8Q14-15 26-10 31-4 25 1 14 5 7 3Z', 4);
    }
  }));
  if (inking && open) at(x, y, a, size * 0.25, size * 0.25, () => {
    g.lineWidth = 17 + KEY * 5;
    g.strokeStyle = INK;
    g.stroke(P(DIGITS));
  });
}

type Side = 'near' | 'far';
function arm(r: Rig, side: Side, p: Paint, ...w: number[]) {
  const [s, e, h] = side === 'near' ? [r.ns, r.ne, r.nh] : [r.fs, r.fe, r.fh];
  const [w0, w1, w2, bulge = w1] = w;
  tube(side === 'near' ? p : dim(p), s[0], s[1], w0, e[0], e[1], w1, mix(e[0], h[0], 0.36), mix(e[1], h[1], 0.36), bulge, h[0], h[1], w2);
}
function leg(r: Rig, side: Side, p: Paint, ...w: number[]) {
  const [s, k, a] = side === 'near' ? [r.nhip, r.nk, r.na] : [r.fhip, r.fk, r.fa];
  const [w0, w1, w2, bulge = w1] = w;
  tube(side === 'near' ? p : dim(p), s[0], s[1], w0, k[0], k[1], w1, mix(k[0], a[0], 0.32), mix(k[1], a[1], 0.32), bulge, a[0], a[1], w2);
}
// A band round a limb: cuff, bracelet, strap.
function cuff(p: Paint, from: Pt, to: Pt, k: number, w: number, r: number) {
  const x = mix(from[0], to[0], k), y = mix(from[1], to[1], k), a = atan2(to[1] - from[1], to[0] - from[0]);
  at(x, y, a, 1, 1, () => {
    const q = new Path2D();
    q.roundRect(-w / 2, -r, w, r * 2, min(w / 2, 1.6));
    if (inking) return heavy(q);
    g.lineWidth = LINE * 2;
    g.strokeStyle = INK;
    g.stroke(q);
    g.fillStyle = p[0];
    g.fill(q);
    g.fillStyle = p[1];
    g.fillRect(-w / 2, r * 0.25, w, r * 0.75);
    g.fillStyle = p[2];
    g.fillRect(-w / 2, -r * 0.8, w, r * 0.4);
  });
}
const boot = (r: Rig, side: Side, key: string, box: Box, hull: string, draw: (p: (q: Paint) => Paint) => void) => {
  const [a, k] = side === 'near' ? [r.na, r.nfa] : [r.fa, r.ffa];
  at(a[0], a[1], k, 1, 1, () => stamp(key + side, box, [hull], () => draw(side === 'near' ? (q) => q : dim)));
};
// Where the buttons run, in quarter units: the chest turns, and they turn with it.
const placket = (r: Rig) => (r.f.turn < -0.95 ? 2 : r.f.turn < -0.3 ? 13 : r.f.turn < 0.5 ? 27 : 42);
const torso = (r: Rig, key: string, box: Box, hull: readonly string[], draw: (c: number) => void) => {
  const c = placket(r);
  at(r.hip[0], r.hip[1], r.body, 1, 1, () => stamp(`${key}${c}`, box, hull, () => draw(c)));
};
const head = (r: Rig, key: string, box: Box, hull: readonly string[], draw: () => void, size = 1) =>
  at(r.neck[0], r.neck[1], r.head, size, size, () => stamp(`${key}${r.look}`, box, hull, draw));

interface Skirt {
  back: number; front: number; // half widths at the waist
  fb: number; ff: number; // and at the hem
  len: number; up?: number; hem?: number; trim?: string; hang?: number; folds?: number; ragged?: number;
  split?: boolean; // open down the front: the leading knee goes through instead of pushing
  bands?: string; // rings of another colour
}
// Whatever hangs from the hips. It falls, it follows the wind, and it makes room for the knees.
function skirt(r: Rig, p: Paint, o: Skirt) {
  const hang = o.hang ?? 0.5, w = 1.5 / o.len;
  let dx = -sin(r.body) * (1 - hang) + r.wx * w * 0.42, dy = cos(r.body) * (1 - hang) + hang + r.wy * w * 0.34;
  const d = max(0.01, hypot(dx, dy));
  dx /= d;
  dy /= d;
  const side: Pt = [dy, -dx], put = (s: number, k: number): Pt => [r.hip[0] + side[0] * s + dx * k, min(ground - 2, r.hip[1] + side[1] * s + dy * k)];
  const seen = [r.nk, r.fk].map((q) => [(q[0] - r.hip[0]) * side[0] + (q[1] - r.hip[1]) * side[1], (q[0] - r.hip[0]) * dx + (q[1] - r.hip[1]) * dy]);
  seen.sort((a, b) => a[0] - b[0]);
  const blown = clamp(r.wx / 20, -1, 1), flat = clamp(-r.wy / 26);
  const back = min(-o.fb * (1 - blown * 0.35 + flat * 0.3), seen[0][0] - 4), wide = o.ff * (1 + blown * 0.35 + flat * 0.3), front = o.split ? wide : max(wide, seen[1][0] + 4);
  const room = (k: number[]) => (k[1] < o.len * 0.7 ? mix(o.len, max(k[1] + 5, o.len * 0.3), 0.7) : o.len);
  const lb = room(seen[0]), lf = o.split ? o.len : room(seen[1]), up = o.up ?? 4, m = 5;
  const pts: Dot[] = [[...put(-o.back, -up), true], [...put(o.front, -up), true], [...put(mix(o.front, front, 0.62), lf * 0.45)], [...put(front, lf), true]];
  const folds: number[][] = [];
  for (let i = 1; i < m; i++) {
    const u = i / m, s = mix(front, back, u), k = mix(lf, lb, u) + (i % 2 ? 1.8 : -1.2) * (o.ragged ?? 1) + sin(r.t * 3.1 + i * 1.7) * 0.8;
    pts.push([...put(s, k)]);
  }
  pts.push([...put(back, lb), true], [...put(mix(-o.back, back, 0.62), lb * 0.45)]);
  for (let i = 0; i < (o.folds ?? 3); i++) {
    const u = (i + 0.8) / ((o.folds ?? 3) + 0.4), a = put(mix(-o.back, o.front, u) * 0.8, 1), b = put(mix(back, front, u), mix(lb, lf, u));
    folds.push([a[0], a[1], b[0], b[1], (front - back) * 0.1]);
  }
  cloth(p, pts, folds, o.hem ?? 0, o.trim);
  if (o.bands && !inking) {
    g.save();
    g.clip(blob(pts));
    for (const u of [0.3, 0.58, 0.86]) {
      const a = put(mix(-o.back, back, sqrt(u)) - 2, lb * u), b = put(mix(o.front, front, sqrt(u)) + 2, lf * u), m = put(mix(back, front, 0.5) * u, mix(lb, lf, 0.5) * u + 4);
      g.lineWidth = o.len * 0.1;
      g.strokeStyle = o.bands;
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.quadraticCurveTo(m[0], m[1], b[0], b[1]);
      g.stroke();
    }
    g.restore();
  }
}

// ── The cast ────────────────────────────────────────────────────────────────

const skins = {
  salt: ['#dd9a6c', '#a85d48', '#ffcf9e'], // weathered
  clay: ['#a9633d', '#6d3530', '#e09a62'],
  tan: ['#c97a48', '#8a4334', '#f4b070'],
  milk: ['#f4c39c', '#c97c68', '#ffe6c8'],
  olive: ['#cf9660', '#8f5a42', '#f3c98d'],
  rose: ['#eeb08c', '#bb6a5c', '#ffd8b4'],
} satisfies Record<string, Paint>;
const metals = {
  brass: ['#d99a34', '#8a4d24', '#ffe08a'],
  steel: ['#a9bbbd', '#5b6e7a', '#f2fbf2'],
  iron: ['#5d6872', '#333642', '#a3b3b4'],
  bronze: ['#b9772f', '#6d3a26', '#f5c063'],
  copper: ['#c8623a', '#7c2f2a', '#ffa86a'],
} satisfies Record<string, Paint>;
const leather: Paint = ['#8a4a30', '#54272a', '#c98050'], black: Paint = ['#3e3442', '#241826', '#7a7084'], wood: Paint = ['#b0713a', '#6f3d2a', '#e8aa62'];
const white: Paint = ['#fff3dc', '#c9b3a4', '#ffffff'];

const BOOT = 'M-20-34H16L18-14Q46-10 52 8 54 25 44 25H-18Q-26 24-24 6Z';
const tallBoot = (p: Paint, trim: Paint) => (q: (x: Paint) => Paint) => {
  solid(q(p), BOOT, 8);
  solid(q(trim), 'M-24-40H20V-25H-24Z', 5);
  cut(INK, 'M-24 19H50L44 26H-20Z');
  curve(q(p)[2], 4, 'M22-6Q36-3 42 6');
};

// Marlow: a long coat that opens like a bell, a peaked cap, white whiskers and the lamp itself.
const LANTERN = 'M-15 14L-21 24V58L-15 68H15L21 58V24L15 14 8 4H-8Z';
function lantern(r: Rig, x: number, y: number, a: number, s: number) {
  at(x, y, a, s, s, () => stamp('lantern', [-34, -14, 68, 92], [LANTERN], () => {
    curve(INK, 9, 'M-12 14Q-14-8 0-8T12 14');
    curve(metals.brass[0], 4, 'M-12 14Q-14-8 0-8T12 14');
    solid(['#ffe9a0', '#ffb63e', '#fffdf0'], 'M-17 22H17V60H-17Z', 6);
    cut('#ffffff', 'M0 30Q12 42 6 54 0 60-6 54-12 42 0 30Z');
    line(INK, 5, -8, 22, -8, 60);
    line(INK, 5, 8, 22, 8, 60);
    solid(metals.brass, 'M-9 4H9L18 24H-18Z', 5);
    solid(metals.brass, 'M-22 57H22L17 70H-17Z', 5);
  }));
}
// Off its hinges, slats and all: as tall as his chest and twice as stubborn.
const SHUTTER = 'M-46-150L40-160Q50-160 50-150V140Q50 150 40 150L-46 140Q-54 138-54 130V-140Q-54-148-46-150Z';
function shutter(r: Rig) {
  if (r.pose !== 'special3' || r.p < 0.1) return;
  const k = r.p < 0.38 ? ease(clamp((r.p - 0.1) / 0.24)) : 1 - ease(clamp((r.p - 0.74) / 0.2));
  if (k > 0.05) at(r.nh[0] + 9, r.nh[1] - 1, 0.05 + r.body * 0.2, k, 0.5 + k * 0.5, () => stamp('shutter', [-64, -170, 124, 330], [SHUTTER], () => {
    solid(['#2f8f86', '#1a5560', '#8fe0c8'], SHUTTER, 11);
    solid(['#123c48', '#0c2a38', '#1f5a64'], 'M-38-134L34-142V132L-38 124Z', 0.1, 5);
    for (let i = 0; i < 8; i++) solid(['#fff0d0', '#c9a894', '#ffffff'], `M-38 ${-128 + i * 32}L34 ${-135 + i * 33.4}V${-117 + i * 33.4}L-38 ${-108 + i * 32}Z`, 5, 4);
    for (const y of [-104, 96]) solid(metals.brass, `M-60 ${y}H-20V${y + 16}H-60Z`, 4, 4);
    solid(metals.brass, 'M-6-40H8Q16-40 16-32V32Q16 40 8 40H-6Z', 5, 4.4);
  }));
}
const lampAt = (r: Rig): [Pt, number] => {
  if (r.pose === 'down') return [[r.neck[0] - 46, ground - 7], 0]; // set down safely by his head
  const swing = sin(r.t * 2.3) * 0.12 - r.wx * 0.02, held = ((r.pose === 'special1' || r.pose === 'super') && r.p > 0.3 && r.p < 0.75) || (r.pose === 'finisher' && r.p > 0.14);
  const a = held ? r.fha - 1.2 : swing;
  return [[r.fh[0] + cos(r.fha) * 6 - sin(a) * 11, min(ground - 7, r.fh[1] + sin(r.fha) * 6 + cos(a) * 11)], a];
};
const marlow: Cast = {
  build: { torso: 0.3, upper: 0.165, fore: 0.165, thigh: 0.22, shin: 0.215, sh: 0.115, hw: 0.075, ankle: 0.056, hand: 1 },
  stance: { fx: 0.31, fy: 0.57, nx: 0.13, ny: 0.57 },
  moves: {
    // A storm shutter off the lantern room, swung round and braced.
    special3: { stops: [
      [0, {}],
      [0.24, { hx: -0.05, hy: 0.4, lean: -0.08, turn: -1, nx: -0.14, ny: 0.74, fx: 0.2, fy: 0.5 }],
      [0.38, { hx: -0.03, hy: 0.355, lean: 0.1, turn: 0.7, nx: 0.34, ny: 0.56, fx: -0.24, fy: 0.5, nod: 0.12, nfx: -0.29, nfa: 0.3, ffx: 0.2, windx: -0.16 }, snap],
      [0.66, { hx: -0.03, hy: 0.36, lean: 0.08, turn: 0.7, nx: 0.34, ny: 0.56, fx: -0.24, fy: 0.5, nod: 0.12, nfx: -0.29, nfa: 0.3, ffx: 0.2 }],
      [1, {}, ease]] },
    // The lamp held up until it burns white, then thrown wide open.
    super: { stops: [
      [0, { hx: -0.03, hy: 0.42, lean: -0.12, turn: -0.9, fx: 0.2, fy: 1.06, nx: -0.24, ny: 0.46, nod: -0.3, windy: 0.3 }],
      [0.32, { hx: -0.08, hy: 0.36, lean: -0.24, turn: -0.6, fx: 0.02, fy: 0.98, nx: -0.26, ny: 0.5, nod: -0.1, windy: 0.3 }],
      [0.4, { hx: 0.09, hy: 0.37, lean: 0.36, turn: -1, fx: 0.62, fy: 0.76, nx: -0.34, ny: 0.62, nod: -0.24, nfx: -0.3, nfa: 0.5, ffx: 0.26, windx: -0.4 }, snap],
      [0.68, { hx: 0.07, hy: 0.38, lean: 0.32, turn: -1, fx: 0.6, fy: 0.76, nx: -0.34, ny: 0.6, nod: -0.24, nfx: -0.3, nfa: 0.5, ffx: 0.26, windx: -0.3 }],
      [1, {}, ease]] },
    special1: { stops: [
      [0, {}],
      [0.28, { hx: -0.08, hy: 0.38, lean: -0.1, turn: -0.2, fx: 0.02, fy: 0.42, nx: -0.12, ny: 0.62, nod: 0.1 }],
      [0.32, { hx: -0.08, hy: 0.38, lean: -0.1, turn: -0.2, fx: 0.0, fy: 0.42, nx: -0.12, ny: 0.62, nod: 0.1 }],
      [0.4, { hx: 0.06, hy: 0.4, lean: 0.24, turn: -1, fx: 0.55, fy: 0.72, nx: -0.24, ny: 0.5, nod: -0.1, nfa: 0.4, windx: -0.24 }, snap],
      [0.68, { hx: 0.05, hy: 0.4, lean: 0.22, turn: -1, fx: 0.54, fy: 0.72, nx: -0.24, ny: 0.5, nod: -0.1, nfa: 0.4, windx: -0.12 }],
      [1, {}, ease]] },
    special2: { stops: [
      [0, LOW],
      [0.3, { ...LOW, hy: 0.22, lean: 0.4, turn: -1, nx: -0.2, ny: 0.24, fx: 0.2, fy: 0.3 }],
      [0.4, { hx: 0.04, hy: 0.52, lean: 0.02, turn: 0.9, nx: 0.2, ny: 1.16, fx: -0.3, fy: 0.72, nfx: -0.08, nfy: 0.0, nfa: 1.1, ffx: 0.13, ffy: 0.2, ffa: 0.4, nod: -0.5, windy: -0.24, windx: -0.12 }, snap],
      [0.7, { hx: 0.04, hy: 0.52, lean: 0.02, turn: 0.9, nx: 0.18, ny: 1.14, fx: -0.32, fy: 0.76, nfx: -0.08, nfy: 0.0, nfa: 1.1, ffx: 0.13, ffy: 0.18, ffa: 0.4, nod: -0.5, windy: -0.3 }],
      [1, {}, ease]] },
  },
  dyes: [
    { coat: ['#25608f', '#14304f', '#74b4d4'], lining: ['#b8402f', '#742530', '#e8764a'], scarf: ['#ffd05c', '#d07a2a', '#fff0a8'], cap: white, legs: ['#4b4358', '#2b2338', '#7f7690'], skin: skins.salt, beard: ['#fbf0dc', '#bfaea8', '#ffffff'], boot: leather },
    { coat: ['#8a2f3c', '#521a30', '#d9705c'], lining: ['#d99a34', '#8a4d24', '#ffe08a'], scarf: ['#7fd6c2', '#2f8583', '#d2fff0'], cap: white, legs: ['#3f4c50', '#243036', '#7c8e8c'], skin: skins.clay, beard: ['#8c8088', '#544a5c', '#c4b8b8'], boot: black },
  ],
  draw(r) {
    const { dye, H } = r, coat = dye.coat;
    skirt(r, dye.lining, { back: 8, front: 9, len: H * 0.31, fb: 15, ff: 15, hang: 0.45, folds: 3 });
    arm(r, 'far', coat, 6.4, 5.4, 5.2);
    const [lamp, swing] = lampAt(r);
    if (r.pose !== 'finished') lantern(r, lamp[0], lamp[1] - 11 * cos(swing), swing, 1.12);
    hand(dye.skin, r.fh[0], r.fh[1], r.fha, 0.9, false, 's');
    cuff(dim(dye.scarf), r.fe, r.fh, 0.93, 4, 6);
    leg(r, 'far', dye.legs, 6.4, 5.6, 4.6);
    boot(r, 'far', 'boot', [-34, -50, 96, 86], BOOT, tallBoot(dye.boot, black));
    leg(r, 'near', dye.legs, 6.8, 6, 5);
    boot(r, 'near', 'boot', [-34, -50, 96, 86], BOOT, tallBoot(dye.boot, black));
    skirt(r, coat, { back: 10.5, front: 6, len: H * 0.32, fb: 20, ff: 2, up: 7, hang: 0.45, folds: 2, hem: 1.4, trim: dye.scarf[0], split: true });
    torso(r, 'coat', [-76, -168, 152, 200], ['M-46 12C-52-30-62-66-60-100-54-128-30-138 0-138 30-138 54-128 60-100 60-66 50-30 46 12 20 22-20 22-46 12Z', 'M-34-126L-30-158Q0-148 30-160L38-126Z'], (c) => {
      solid(coat, 'M-46 12C-52-30-62-66-60-100-54-128-30-138 0-138 30-138 54-128 60-100 60-66 50-30 46 12 20 22-20 22-46 12Z', 12);
      // Double breast: two rows of brass, the flap folded over.
      curve(coat[1], 7, `M${c + 6}-120Q${c + 18}-60 ${c + 6} 14`);
      curve(INK, 4.4, `M${c + 10}-124Q${c + 24}-60 ${c + 10} 16`);
      solid(coat, `M${c - 24}-128L${c - 2}-88 ${c + 14}-128Z`, 5);
      solid(dye.lining, `M${c - 10}-132L${c}-104 ${c + 12}-132Z`, 4);
      for (const y of [-78, -48]) for (const x of [-15, 13]) ring(metals.brass, c + x, y, 6.4, 3.4);
      solid(leather, 'M-50-20Q0-6 49-20L48-2Q0 12-48-2Z', 5);
      solid(metals.brass, `M${c - 10}-19H${c + 12}V7H${c - 10}Z`, 5);
      solid(coat, 'M-34-124L-32-160Q-6-144 30-162L40-124Q4-108-34-124Z', 7);
    });
    // Scarf end, flying from the back of the collar.
    ribbon(dye.scarf, r.neck[0] - 7, r.neck[1] - 1, PI * 0.82 - clamp(r.wx * 0.01, -0.3, 0.3), H * 0.27, 8, r.t, 3.4, 11 + r.wy * 0.5);
    head(r, 'marlow', [-64, -136, 146, 160], ['M-34-50C-38-20-24 8 4 14 32 16 52-4 50-30L54-46 48-74H-34Z', 'M-46-82C-56-112-22-128 10-126 46-126 68-108 58-84L72-58 14-64-36-66Z'], () => {
      solid(dye.beard, 'M-34-60C-40-20-26 2-6 8L-2-60Z', 6);
      solid(dye.skin, 'M-26-74C-30-30-14-6 14-4 38-4 48-24 46-46L56-42Q60-52 48-62L47-78Z', 8);
      ring(dye.skin, -17, -48, 9, 4);
      eyes(r.look, dye.skin, 13, 38, -52, 0.86, dye.beard[0], 9);
      // Whiskers all the way round, and a mouth in the middle of them.
      solid(dye.beard, 'M-26-54C-32-14-14 14 12 18 38 18 54 0 52-24 46-34 36-30 28-34 16-36 8-32 0-28-10-32-14-44-16-58Z', 8);
      curve(dye.beard[1], 4, 'M-14-22Q-10-4 2 6M6-20Q8-4 18 6M42-16Q40-2 32 6');
      mouth(r.look, 27, -14, 0.8);
      solid(dye.beard, 'M4-26Q16-42 30-34 44-40 56-26 44-22 30-26 16-20 4-26Z', 5);
      ring(dye.skin, 47, -40, 7, 4);
      // Cap.
      solid(dye.cap, 'M-46-80C-56-112-22-128 10-126 46-126 68-108 58-84 20-100-14-98-46-80Z', 9);
      solid(coat, 'M-40-84Q8-104 56-86L52-68Q8-84-38-64Z', 6);
      solid(black, 'M10-76Q44-82 74-58 74-52 64-53 36-64 6-62Z', 5);
      solid(metals.brass, 'M20-104L30-92 44-94 38-80 42-70 26-74 14-66 14-80 6-90 18-92Z', 4);
    });
      at(r.neck[0], r.neck[1], r.body * 0.6 + r.f.spin * 0.4, 1, 1, () => stamp('scarf', [-50, -30, 100, 60], ['M-34-8Q0-24 36-12L38 6Q2 22-36 8Z'], () => {
      solid(dye.scarf, 'M-34-8Q0-24 36-12L38 6Q2 22-36 8Z', 6);
      curve(dye.scarf[1], 4, 'M-26 4Q0 12 26 0M-10-12Q6-14 20-10');
    }));
    arm(r, 'near', coat, 7.4, 6.2, 5.8);
    hand(dye.skin, r.nh[0], r.nh[1], r.nha, 1.06, r.open, 's');
    cuff(dye.scarf, r.ne, r.nh, 0.9, 5, 6.8);
    shutter(r);
  },
  shine(r) {
    if (r.pose === 'finished') return;
    const [q] = lampAt(r), hot = (r.pose === 'special1' && r.p > 0.3 && r.p < 0.75) || (r.pose === 'super' && r.p < 0.75) || (r.pose === 'finisher' && r.p > 0.14 && r.p < 0.62) ? 1 : 0.5 + sin(r.t * 11) * 0.03;
    halo('#ffd66a', q[0], q[1] - 1, 24 + hot * 22, hot);
    if (hot === 1) {
      halo('#ffffff', q[0], q[1], 22);
      glint(q[0], q[1], 34, '#fffbe2', r.t * 2);
      glint(q[0], q[1], 22, STRAW, r.t * -3 + 0.7);
    }
  },
};

// Bo Anvil: a door with arms. The hammer does the talking.
const HAMMER = 'M-34-138H44V-88H-34Z', HAFT = 'M-7-96H8L9 40H-8Z';
function hammer(r: Rig, x: number, y: number, a: number, s: number) {
  at(x, y, a, s, s, () => stamp('hammer', [-52, -152, 118, 204], [HAMMER, HAFT, 'M40-144H58V-82H40Z'], () => {
    solid(wood, HAFT, 5);
    line(leather[1], 6, -6, 8, 8, 14);
    line(leather[1], 6, -6, 22, 8, 28);
    solid(metals.brass, 'M-12-88H13V-74H-12Z', 4);
    solid(metals.iron, HAMMER, 13);
    solid(['#ff8a3a', '#d43d1c', '#ffe08a'], 'M40-144H58V-82H40Z', 7);
    solid(metals.steel, 'M-42-142H-28V-84H-42Z', 6);
    curve(metals.iron[2], 5, 'M-16-126H26');
    cut(GOLD, 'M4-128L10-114 24-113 13-104 17-91 4-99-9-91-5-104-16-113-2-114Z');
  }));
}
const bo: Cast = {
  build: { torso: 0.335, upper: 0.165, fore: 0.17, thigh: 0.18, shin: 0.18, sh: 0.17, hw: 0.105, ankle: 0.06, hand: 1.4 },
  stance: { hy: 0.36, lean: 0.12, nx: 0.07, ny: 0.55, np: -0.72, fx: 0.33, fy: 0.55, nfx: -0.24, ffx: 0.2 },
  low: { hy: 0.22, nx: 0.07, ny: 0.38, fx: 0.36, fy: 0.36, nfx: -0.27, ffx: 0.23, lean: 0.3, np: -0.75 },
  air: { hy: 0.45, nx: -0.04, ny: 0.66, fx: 0.34, fy: 0.68, np: -0.9 },
  moves: {
    // Arms as wide as a barn door, and then shut.
    special3: { stops: [
      [0, {}],
      [0.2, { hx: -0.03, hy: 0.38, lean: -0.1, turn: -0.9, nx: -0.4, ny: 0.92, fx: 0.46, fy: 0.98, nod: -0.14 }],
      [0.34, { hx: 0.03, hy: 0.36, lean: 0.06, turn: -0.9, nx: -0.36, ny: 0.98, fx: 0.52, fy: 0.98, nod: -0.16, nfx: -0.26, nfa: 0.3 }],
      [0.42, { hx: 0.1, hy: 0.32, lean: 0.44, turn: 0.3, nx: 0.46, ny: 0.5, fx: 0.42, fy: 0.42, nod: -0.16, nfx: -0.3, nfa: 0.6, ffx: 0.26 }, snap],
      [0.66, { hx: 0.1, hy: 0.32, lean: 0.42, turn: 0.3, nx: 0.44, ny: 0.5, fx: 0.4, fy: 0.42, nod: -0.16, nfx: -0.3, nfa: 0.6, ffx: 0.26 }],
      [1, {}, ease]] },
    super: { stops: [
      [0, { hy: 0.4, lean: -0.08, turn: -0.9, nx: -0.3, ny: 1.02, np: 0.44, fx: 0.32, fy: 0.98, nod: -0.24, nfx: -0.2, ffx: 0.2, windy: 0.3 }],
      [0.32, { hx: -0.08, hy: 0.39, lean: -0.32, turn: -0.4, nx: -0.2, ny: 1.02, np: -1.3, fx: 0.0, fy: 1.02, nod: -0.1, nfx: -0.24, ffx: 0.24 }],
      [0.4, { hx: 0.06, hy: 0.22, lean: 0.8, turn: 0.6, nx: 0.46, ny: 0.22, np: 1.95, fx: 0.36, fy: 0.2, nod: -0.5, nfx: -0.32, nfa: 0.5, ffx: 0.28, windy: -0.3 }, snap],
      [0.7, { hx: 0.05, hy: 0.23, lean: 0.74, turn: 0.6, nx: 0.45, ny: 0.23, np: 1.95, fx: 0.36, fy: 0.2, nod: -0.5, nfx: -0.32, nfa: 0.5, ffx: 0.28 }],
      [1, {}, ease]] },
    punch: { stops: [
      [0, {}],
      [0.25, { hx: -0.08, hy: 0.33, lean: -0.1, turn: -1.1, nx: -0.26, ny: 0.62, np: -1.1, fx: 0.28, fy: 0.6 }],
      [0.32, { hx: -0.08, hy: 0.33, lean: -0.12, turn: -1.15, nx: -0.28, ny: 0.63, np: -1.25, fx: 0.28, fy: 0.6 }],
      [0.38, { hx: 0.04, hy: 0.33, lean: 0.34, turn: 1, nx: 0.33, ny: 0.62, np: 1.5, fx: -0.06, fy: 0.46, nod: -0.14, nfa: 0.4, ffx: 0.25, windx: -0.2 }, snap],
      [0.64, { hx: 0.04, hy: 0.33, lean: 0.32, turn: 1, nx: 0.32, ny: 0.61, np: 1.56, fx: -0.06, fy: 0.46, nod: -0.14, nfa: 0.4, ffx: 0.25 }],
      [1, {}, ease]] },
    kick: { stops: [
      [0, {}],
      [0.3, { hx: 0, hy: 0.38, lean: -0.24, nfx: 0.12, nfy: 0.3, nfa: 0.1, ffx: 0.04, nx: -0.16, ny: 0.5, np: -1.4 }],
      [0.38, { hx: 0.17, hy: 0.38, coil: 1.14, lean: -0.3, turn: -0.2, nfx: 0.62, nfy: 0.38, nfa: -1.1, ffx: 0.04, nx: -0.26, ny: 0.46, np: -2.1, fx: 0.24, fy: 0.62, nod: 0.24, windx: -0.18 }, snap],
      [0.64, { hx: 0.17, hy: 0.38, coil: 1.14, lean: -0.28, turn: -0.2, nfx: 0.61, nfy: 0.38, nfa: -1.1, ffx: 0.04, nx: -0.26, ny: 0.46, np: -2.1, fx: 0.24, fy: 0.62, nod: 0.24 }],
      [1, {}, ease]] },
    lowpunch: { from: 'low', stops: [
      [0, {}],
      [0.3, { hx: -0.08, turn: -1.1, lean: 0.1, nx: -0.2, ny: 0.4, np: -1.4 }],
      [0.38, { hx: 0.0, turn: 1, lean: 0.5, nx: 0.32, ny: 0.32, np: 1.55, fx: 0.04, fy: 0.3, nod: -0.4 }, snap],
      [0.64, { hx: 0.0, turn: 1, lean: 0.48, nx: 0.31, ny: 0.31, np: 1.6, fx: 0.04, fy: 0.3, nod: -0.4 }],
      [1, {}, ease]] },
    sweep: { from: 'low', stops: [
      [0, {}],
      [0.3, { hx: -0.08, lean: 0.3, turn: -1.1, nx: -0.26, ny: 0.34, np: -1.4 }],
      [0.38, { hx: 0.0, hy: 0.2, turn: 1, lean: 0.62, nx: 0.32, ny: 0.15, np: 1.66, fx: 0.0, fy: 0.3, nod: -0.5, windx: -0.16 }, snap],
      [0.64, { hx: 0.0, hy: 0.2, turn: 1, lean: 0.6, nx: 0.32, ny: 0.15, np: 1.66, fx: 0.0, fy: 0.3, nod: -0.5 }],
      [1, {}, ease]] },
    airpunch: { from: 'air', stops: [
      [0, {}],
      [0.3, { lean: -0.24, turn: -1, nx: -0.12, ny: 1.0, np: -0.5 }],
      [0.38, { lean: 0.5, turn: 1, nx: 0.38, ny: 0.5, np: 2.15, fx: -0.02, fy: 0.6, windy: -0.16 }, snap],
      [0.7, { lean: 0.48, turn: 1, nx: 0.37, ny: 0.49, np: 2.2, fx: -0.02, fy: 0.6, windy: -0.2 }],
      [1, {}, ease]] },
    uppercut: { stops: [
      [0, LOW],
      [0.3, { ...LOW, hy: 0.2, lean: 0.4, turn: -1, nx: -0.26, ny: 0.24, np: -2.2, fx: 0.28, fy: 0.42 }],
      [0.4, { hx: 0.05, hy: 0.42, lean: -0.14, turn: 1, nx: 0.25, ny: 0.95, np: 0.25, fx: -0.08, fy: 0.5, nfx: -0.14, nfa: 0.7, ffx: 0.16, nod: -0.4, windy: 0.3, sy: 1.03, sx: 0.98 }, snap],
      [0.64, { hx: 0.05, hy: 0.41, lean: -0.14, turn: 1, nx: 0.24, ny: 0.93, np: 0.1, fx: -0.08, fy: 0.5, nfx: -0.14, nfa: 0.6, ffx: 0.16, nod: -0.4 }],
      [1, {}, ease]] },
    special1: { stops: [
      [0, {}],
      [0.24, { hx: -0.05, hy: 0.41, lean: -0.24, turn: -0.4, nx: -0.05, ny: 1.05, np: -0.9, fx: 0.08, fy: 1.02, nod: -0.1 }],
      [0.32, { hx: -0.06, hy: 0.42, lean: -0.3, turn: -0.4, nx: -0.08, ny: 1.06, np: -1.2, fx: 0.05, fy: 1.03, nod: -0.1 }],
      [0.39, { hx: 0.02, hy: 0.23, lean: 0.74, turn: 0.5, nx: 0.42, ny: 0.24, np: 1.95, fx: 0.34, fy: 0.24, nod: -0.4, nfx: -0.28, ffx: 0.24, windy: -0.2 }, snap],
      [0.7, { hx: 0.02, hy: 0.24, lean: 0.7, turn: 0.5, nx: 0.42, ny: 0.24, np: 1.95, fx: 0.34, fy: 0.24, nod: -0.4, nfx: -0.28, ffx: 0.24 }],
      [1, {}, ease]] },
    special2: { stops: [
      [0, {}],
      [0.3, { hx: -0.1, hy: 0.28, lean: 0.4, turn: -0.6, nx: -0.3, ny: 0.4, np: -1.9, fx: 0.2, fy: 0.5, nfx: -0.3 }],
      [0.4, { hx: 0.12, hy: 0.33, lean: 0.82, turn: 0.95, nx: 0.0, ny: 0.36, np: -1.9, fx: -0.1, fy: 0.3, nod: -0.4, nfx: -0.34, nfa: 0.8, ffx: 0.3, ffy: 0.06, ffa: -0.3, windx: -0.26 }, snap],
      [0.7, { hx: 0.12, hy: 0.33, lean: 0.8, turn: 0.95, nx: 0.0, ny: 0.36, np: -1.9, fx: -0.1, fy: 0.3, nod: -0.4, nfx: -0.24, nfy: 0.08, nfa: 0.7, ffx: 0.16, windx: -0.24 }],
      [1, {}, ease]] },
    win: { stops: [
      [0, {}],
      [0.3, { hy: 0.34, lean: 0.1, nx: 0.0, ny: 0.4, np: -0.8 }],
      [0.42, { hy: 0.395, lean: -0.1, turn: -0.8, nx: -0.26, ny: 0.92, np: 0.15, fx: 0.25, fy: 0.42, nod: -0.16, nfx: -0.17, ffx: 0.17 }, snap],
      [1, { hy: 0.39, lean: -0.1, turn: -0.8, nx: -0.26, ny: 0.9, np: 0.2, fx: 0.25, fy: 0.42, nod: -0.16, nfx: -0.17, ffx: 0.17 }]] },
  },
  dyes: [
    { skin: skins.tan, shirt: ['#4f5a68', '#2d3040', '#8b9aa2'], apron: ['#9c4526', '#5f2326', '#dc7f42'], beard: ['#ef7d2e', '#a33d22', '#ffc26a'], glove: leather, boot: black, legs: ['#5b4a45', '#362a30', '#8f7a68'] },
    { skin: skins.clay, shirt: ['#d8b04a', '#94682c', '#ffe79a'], apron: ['#2f6b62', '#1a3d42', '#6fc0a0'], beard: ['#3c3038', '#20141e', '#7c6a70'], glove: ['#c9893e', '#7d4a2a', '#f3c477'], boot: leather, legs: ['#4a4d5c', '#2a2a3a', '#808698'] },
  ],
  draw(r) {
    const { dye, H } = r, held = r.np, behind = r.f.np < -0.3;
    arm(r, 'far', dye.skin, 9.4, 7.6, 7, 9.6);
    hand(dye.glove, r.fh[0], r.fh[1], r.fha, 1.34, r.open, 'g');
    cuff(dim(dye.glove), r.fe, r.fh, 0.8, 9, 8.6);
    // Both hands wanted: it rides on his back.
    if (r.pose === 'special3') hammer(r, r.neck[0] - 12, r.neck[1] + 32, r.body - 0.5, 1.24);
    else if (r.pose !== 'finished' && behind) hammer(r, r.nh[0] + cos(r.nha) * 6, r.nh[1] + sin(r.nha) * 6, held, 1.24);
    leg(r, 'far', dye.legs, 9.4, 8, 7);
    boot(r, 'far', 'boboot', [-44, -54, 122, 92], 'M-30-38H26L28-16Q56-12 64 8 66 29 56 29H-28Q-36 28-34 6Z', (q) => boBoot(q, dye.boot));
    leg(r, 'near', dye.legs, 10, 8.6, 7.4);
    boot(r, 'near', 'boboot', [-44, -54, 122, 92], 'M-30-38H26L28-16Q56-12 64 8 66 29 56 29H-28Q-36 28-34 6Z', (q) => boBoot(q, dye.boot));
    const body = 'M-56 14C-70-28-92-78-90-122-84-152-48-168 0-168 48-168 84-152 92-120 94-78 70-28 58 14 20 26-20 26-56 14Z';
    torso(r, 'bo', [-108, -182, 216, 216], [body], (c) => {
      solid(dye.shirt, body, 18);
      curve(dye.shirt[1], 6, 'M-58-128Q-52-90-60-60M66-124Q62-90 68-64');
    });
    skirt(r, dye.apron, { back: 7, front: 14, len: H * 0.25, fb: 8, ff: 16, up: 6, hang: 0.4, folds: 1, hem: 1.5 });
    torso(r, 'bib', [-108, -182, 216, 216], [], (c) => {
      const x = c * 0.6;
      curve(INK, 17, `M${x - 26}-112L-44-160M${x + 28}-112L44-160`);
      curve(dye.apron[1], 11, `M${x - 26}-112L-44-160M${x + 28}-112L44-160`);
      solid(dye.apron, `M${x - 34}-118H${x + 36}L58-22 57 16Q0 28-55 16L-56-22Z`, 11);
      ring(metals.brass, x - 24, -108, 6, 4);
      ring(metals.brass, x + 26, -108, 6, 4);
      // An anvil, stitched on by someone who loves him.
      cut(dye.apron[1], `M${x - 22}-74H${x + 14}Q${x + 26}-74 ${x + 32}-70 ${x + 18}-58 ${x + 10}-56L${x + 8}-46 ${x + 18}-38H${x - 18}L${x - 8}-46-${0} -56Z`.replace('-0 -56', `${x - 10} -56`));
      solid(leather, 'M-62-22Q0-4 62-22L60 0Q0 18-60 0Z', 6);
      solid(metals.brass, `M${x - 13}-20H${x + 15}V9H${x - 13}Z`, 6);
    });
    head(r, 'bo', [-66, -118, 136, 190], ['M-38-58C-38-94-14-106 10-106 40-106 52-84 50-58L54-20C54 14 36 58 18 66-2 60-30 20-34-10Z'], () => {
      solid(dye.skin, 'M-38-54C-38-94-14-106 10-106 40-106 52-84 50-58L58-44Q60-34 50-34L46-6H-28Z', 9);
      ring(dye.skin, -25, -42, 10, 5);
      ring(metals.brass, -25, -28, 5, 3.4);
      cut(dye.skin[2], 'M-10-94Q8-100 24-92 8-94-10-84Z');
      eyes(r.look, dye.skin, 11, 37, -50, 0.86, dye.beard[0], 12);
      // The beard, in two plaits with a ring on each.
      solid(dye.beard, 'M-30-38C-38-6-30 14-12 26L-4 60Q8 72 16 56L20 36 28 58Q38 68 44 52L46 22C56 6 58-14 53-30 44-22 40-26 28-28 14-32 2-22-8-20-20-22-24-34-24-46Z', 9);
      curve(dye.beard[1], 4, 'M-20-8Q-12 10-2 20M8-6Q8 10 14 24M46-8Q42 8 34 18');
      solid(metals.brass, 'M-8 36H16V48H-8Z', 4);
      solid(metals.brass, 'M24 36H46V46H24Z', 4);
      mouth(r.look, 30, -10, 0.82);
      solid(dye.beard, 'M2-20Q14-38 30-31 46-38 60-20 46-14 31-22 16-12 2-20Z', 6);
      solid(dye.skin, 'M34-52Q54-48 54-36 48-28 34-32Z', 5);
      // Goggles pushed up on the forehead.
      curve(INK, 14, 'M-36-72Q6-88 50-76');
      curve(leather[0], 8, 'M-36-72Q6-88 50-76');
      ring(metals.brass, 12, -80, 13, 4.6);
      ring(['#ffb347', '#c9541f', '#fff0a8'], 12, -80, 8, 3);
      ring(metals.brass, 38, -80, 11, 4.6);
      ring(['#ffb347', '#c9541f', '#fff0a8'], 38, -80, 6.6, 3);
    });
    if (!behind && r.pose !== 'special3' && r.pose !== 'finished') hammer(r, r.nh[0] + cos(r.nha) * 6, r.nh[1] + sin(r.nha) * 6, held, 1.24);
    arm(r, 'near', dye.skin, 10.4, 8.4, 7.4, 10.8);
    hand(dye.glove, r.nh[0], r.nh[1], r.nha, 1.42, r.pose === 'special3' || r.pose === 'finished', 'g');
    cuff(dye.glove, r.ne, r.nh, 0.78, 10, 9.6);
    cuff(metals.brass, r.ne, r.nh, 0.62, 3, 10);
  },
  shine(r) {
    if (r.pose === 'special3' || r.pose === 'finished') return;
    const a = r.np - PI / 2, k = (r.pose === 'special1' && r.p > 0.3 && r.p < 0.7) || (r.pose === 'super' && r.p < 0.7) ? 1 : 0.42;
    const x = r.nh[0] + cos(r.nha) * 6 + cos(a) * 34 - sin(a) * 14, y = r.nh[1] + sin(r.nha) * 6 + sin(a) * 34 + cos(a) * 14;
    halo('#ff8a3a', x, y, 26, k);
  },
};
function boBoot(q: (x: Paint) => Paint, p: Paint) {
  solid(q(p), 'M-30-38H26L28-16Q56-12 64 8 66 29 56 29H-28Q-36 28-34 6Z', 10);
  solid(q(metals.iron), 'M34-8Q56-4 63 10L64 22H34Z', 6);
  cut(INK, 'M-34 22H62L58 30H-30Z');
  line(q(leather)[0], 7, -30, -22, 26, -22);
}

// Tika: all ribbon. The kite lives on her back until she wants it.
const KITE = 'M0-152L96-8 0 134-96-8Z';
function kite(r: Rig, x: number, y: number, a: number, s: number, tail: number) {
  const d = r.dye;
  const foot: Pt = [x - sin(a) * 33 * s, y + cos(a) * 33 * s];
  ribbon(d.trim, foot[0], foot[1], a + PI / 2 + 0.5 - clamp(r.wx * 0.03, -0.9, 0.9), tail, 5.4, r.t, 5, 6, 5.4);
  ribbon(d.gold, foot[0], foot[1], a + PI / 2 + 0.95 - clamp(r.wx * 0.03, -0.9, 0.9), tail * 0.72, 4.6, r.t + 2, 5, 6, 6.2);
  at(x, y, a, s, s, () => stamp('kite', [-104, -160, 208, 304], [KITE], () => {
    solid(d.jacket, KITE, 10);
    cut(d.trim[0], 'M0-152L96-8 0-8Z');
    cut(d.trim[0], 'M0 134L-96-8H0Z');
    cut(d.trim[1], 'M0 134L-40 76 0-8Z');
    cut(PAPER, 'M0-84L52-8 0 66-52-8Z');
    cut(d.gold[0], 'M0-50L30-8 0 32-30-8Z');
    cut(d.jacket[0], 'M0-26L14-8 0 10-14-8Z');
    line(INK, 5, 0, -152, 0, 134);
    line(INK, 5, -96, -8, 96, -8);
    cut('#ffffff66', 'M-6-138L-88-14-70-14-6-112Z');
    g.lineWidth = 6;
    g.strokeStyle = INK;
    g.stroke(P(KITE));
  }));
}
const tika: Cast = {
  build: { torso: 0.265, upper: 0.16, fore: 0.16, thigh: 0.23, shin: 0.225, sh: 0.09, hw: 0.065, ankle: 0.045, hand: 0.82 },
  stance: { hy: 0.45, lean: 0.06, turn: -0.85, nx: -0.27, ny: 0.9, fx: 0.31, fy: 0.62, nfx: -0.17, nfa: 0.5, ffx: 0.15 },
  low: { hy: 0.25, nx: -0.3, ny: 0.64, fx: 0.33, fy: 0.42, nfa: 0.7, lean: 0.3 },
  air: { hy: 0.52, nx: -0.22, ny: 0.84, fx: 0.32, fy: 0.84, nfx: -0.24, nfy: 0.12, ffx: 0.1, ffy: 0.3 },
  moves: {
    // Over backwards, one foot first.
    special3: { stops: [
      [0, { hy: 0.36, lean: 0.24, nx: -0.24, ny: 0.4, fx: 0.24, fy: 0.42 }],
      [0.32, { hy: 0.3, lean: 0.36, nx: -0.3, ny: 0.3, fx: 0.24, fy: 0.3, nfa: 0.3, ffa: 0.3 }],
      [0.41, { hx: 0.02, hy: 0.52, spin: -0.8, coil: 1.1, lean: -0.3, nfx: 0.62, nfy: 0.5, nfa: -0.4, ffx: 0.02, ffy: 0.24, ffa: 0.8, nx: -0.34, ny: 0.86, fx: 0.06, fy: 1.02, nod: 0.3, windx: 0.3 }, snap],
      [0.53, { hy: 0.52, spin: -3.5, lean: 0, nfx: 0.34, nfy: 0.2, nfa: 0.6, ffx: -0.26, ffy: 0.26, ffa: 0.9, nx: -0.24, ny: 1.0, fx: 0.24, fy: 1.0, windx: 0.3 }, (k) => k],
      [0.64, { hy: 0.5, spin: -TAU + 0.2, lean: 0.3, nfx: -0.06, nfy: 0.24, nfa: 0.8, ffx: 0.18, ffy: 0.28, nx: -0.36, ny: 0.8, fx: 0.34, fy: 0.8, windy: -0.3 }, (k) => k],
      [0.72, { hy: 0.36, spin: -TAU, lean: 0.3, nx: -0.4, ny: 0.6, fx: 0.38, fy: 0.56, windy: -0.2 }, ease],
      [1, { spin: -TAU }, ease]] },
    super: { stops: [
      [0, { hy: 0.5, lean: -0.06, turn: -0.4, nx: -0.12, ny: 1.12, fx: 0.16, fy: 1.12, nfx: -0.02, nfa: 0.9, ffx: 0.1, ffy: 0.24, ffa: 0.7, nod: -0.24, windy: 0.3 }],
      [0.32, { hx: -0.06, hy: 0.36, lean: 0.3, turn: -1.1, nx: -0.36, ny: 0.7, fx: -0.1, fy: 0.62, nod: 0, windy: 0.2 }],
      [0.4, { hx: 0.06, hy: 0.46, lean: 0.16, turn: 0.4, nx: -0.36, ny: 0.92, fx: 0.52, fy: 0.76, nfx: -0.3, nfa: 0.9, ffx: 0.2, nod: -0.1, windx: -0.5 }, snap],
      [0.68, { hx: 0.05, hy: 0.45, lean: 0.14, turn: 0.4, nx: -0.36, ny: 0.94, fx: 0.52, fy: 0.78, nfx: -0.3, nfa: 0.9, ffx: 0.2, nod: -0.1, windx: -0.4 }],
      [1, {}, ease]] },
    kick: { stops: [
      [0, {}],
      [0.3, { hy: 0.47, lean: -0.1, turn: -0.4, nfx: 0.05, nfy: 0.4, nfa: 0.6, ffx: 0.04, nx: -0.18, ny: 0.7, fx: 0.22, fy: 0.8 }],
      [0.38, { hx: 0.08, hy: 0.5, coil: 1.12, lean: -0.66, turn: 0.2, nfx: 0.64, nfy: 0.62, nfa: -0.5, ffx: 0.04, ffa: 0.3, nx: -0.4, ny: 0.56, fx: 0.06, fy: 0.98, nod: 0.5, windx: -0.24 }, snap],
      [0.64, { hx: 0.08, hy: 0.5, coil: 1.12, lean: -0.64, turn: 0.2, nfx: 0.63, nfy: 0.62, nfa: -0.5, ffx: 0.04, ffa: 0.3, nx: -0.4, ny: 0.56, fx: 0.06, fy: 0.98, nod: 0.5 }],
      [1, {}, ease]] },
    special1: { stops: [
      [0, {}],
      [0.3, { hx: -0.1, hy: 0.32, lean: 0.5, turn: -0.6, nx: -0.3, ny: 0.5, fx: -0.05, fy: 0.45, nfx: -0.26, nfa: 0.6, ffx: 0.1, nod: -0.3 }],
      [0.4, { hx: 0.0, hy: 0.44, lean: 1.15, turn: 0.9, nx: 0.62, ny: 0.6, fx: 0.52, fy: 0.5, nod: -0.95, nfx: -0.42, nfy: 0.34, nfa: 1.3, ffx: -0.3, ffy: 0.2, ffa: 1.2, windx: -0.4 }, snap],
      [0.7, { hx: 0.0, hy: 0.43, lean: 1.12, turn: 0.9, nx: 0.6, ny: 0.58, fx: 0.5, fy: 0.48, nod: -0.95, nfx: -0.42, nfy: 0.32, nfa: 1.3, ffx: -0.3, ffy: 0.18, ffa: 1.2, windx: -0.36 }],
      [1, {}, ease]] },
    special2: { from: 'air', stops: [
      [0, {}],
      [0.3, { hy: 0.5, lean: 0.1, nx: -0.1, ny: 1.12, fx: 0.18, fy: 1.14, nfx: -0.04, nfy: 0.3, ffx: 0.12, ffy: 0.34, nod: -0.2 }],
      [0.4, { hy: 0.46, hx: -0.08, lean: -0.55, turn: 0.1, nx: -0.36, ny: 1.0, fx: -0.12, fy: 1.1, nfx: 0.3, nfy: 0.03, nfa: 0.4, ffx: 0.02, ffy: 0.26, ffa: 0.7, nod: 0.6, windx: -0.3, windy: -0.24 }, snap],
      [0.7, { hy: 0.46, hx: -0.08, lean: -0.55, turn: 0.1, nx: -0.36, ny: 1.0, fx: -0.12, fy: 1.1, nfx: 0.3, nfy: 0.03, nfa: 0.4, ffx: 0.02, ffy: 0.26, ffa: 0.7, nod: 0.6, windx: -0.3, windy: -0.24 }],
      [1, {}, ease]] },
    win: { stops: [
      [0, {}],
      [0.3, { hy: 0.4, lean: 0.2, nx: 0.1, ny: 0.5, fx: 0.2, fy: 0.5 }],
      [0.44, { hy: 0.5, lean: -0.12, turn: -0.5, nx: -0.24, ny: 1.08, fx: 0.3, fy: 0.98, nod: -0.2, nfx: -0.02, nfa: 0.6, ffx: 0.12, ffy: 0.22, ffa: 0.6 }, snap],
      [1, { hy: 0.5, lean: -0.12, turn: -0.5, nx: -0.24, ny: 1.06, fx: 0.3, fy: 0.96, nod: -0.2, nfx: -0.02, nfa: 0.6, ffx: 0.12, ffy: 0.22, ffa: 0.6 }]] },
  },
  dyes: [
    { jacket: ['#e2476f', '#95254d', '#ff9fae'], trim: ['#6fcfba', '#2a8580', '#c8fff0'], gold: ['#ffcf56', '#cf8128', '#fff0a8'], pants: ['#fff0d6', '#d0a898', '#ffffff'], skin: skins.clay, hair: ['#432740', '#251228', '#8a5670'], shoe: ['#2a8580', '#174b54', '#6fcfba'] },
    { jacket: ['#3f8f5c', '#1e5548', '#9fdc8e'], trim: ['#ff9a4a', '#c2502a', '#ffd9a0'], gold: ['#fff0c0', '#cfa86a', '#ffffff'], pants: ['#4a4d66', '#2a2a42', '#8a90aa'], skin: skins.olive, hair: ['#7a3a26', '#47201f', '#c97a48'], shoe: ['#c2502a', '#7a2a24', '#ff9a4a'] },
  ],
  draw(r) {
    const { dye, H } = r, s1 = r.pose === 'special1' && r.p > 0.3 && r.p < 0.75, s2 = r.pose === 'special2' && r.p > 0.18 && r.p < 0.78;
    if (r.pose === 'finished') { /* left leaning in the wings */ } else if (s2) kite(r, (r.nh[0] + r.fh[0]) / 2 - 3, min(r.nh[1], r.fh[1]) - 15, -0.62, 1.2, 46);
    else if (s1) kite(r, r.neck[0] - 26, r.neck[1] - 4, -1.35, 1, 62);
    else if (r.body < -1.15 && ground < 12 && r.pose !== 'special3') kite(r, r.neck[0] - 6, ground - 25, -1.42, 1, 40);
    else kite(r, r.neck[0] - 14, r.neck[1] + 4, r.body - 0.5 + sin(r.t * 1.7) * 0.04, 1.04, 40);
    arm(r, 'far', dye.skin, 4.2, 3.7, 3.2);
    ribbon(dye.trim, r.fh[0], r.fh[1], PI * 0.72 - clamp(r.wx * 0.02, -0.6, 0.6), 34, 4.6, r.t + 1, 5, 10 + r.wy * 0.4);
    hand(dye.skin, r.fh[0], r.fh[1], r.fha, 0.78, r.pose === 'idle' || r.open, 't');
    cuff(dim(dye.trim), r.fe, r.fh, 0.78, 5, 4.2);
    leg(r, 'far', dye.pants, 6.4, 6, 3.6, 7.2);
    const shoe = 'M-13-16H11L15-6Q40-6 46 8 52 4 54 12 52 20 38 19H-13Q-18 6-13-16Z';
    const slip = (q: (x: Paint) => Paint) => { solid(q(dye.shoe), shoe, 6); cut(q(dye.gold)[0], 'M-15-18H13V-10H-15Z', 4); };
    boot(r, 'far', 'slip', [-26, -28, 90, 56], shoe, slip);
    leg(r, 'near', dye.pants, 7, 6.6, 3.8, 8);
    boot(r, 'near', 'slip', [-26, -28, 90, 56], shoe, slip);
    // Sash, two loose ends and a short skirt of petals.
    skirt(r, dye.jacket, { back: 7, front: 8, len: H * 0.13, fb: 11, ff: 12, up: 3, hang: 0.5, folds: 2, hem: 1.4, trim: dye.gold[0], ragged: 1.8 });
    ribbon(dye.gold, r.hip[0] - 5, r.hip[1] - 4, PI * 0.66 - clamp(r.wx * 0.03, -0.7, 0.7), 28, 5, r.t, 3, 4);
    const body = 'M-32 6C-36-20-42-50-44-78-40-98-22-106 0-106 24-106 40-98 44-80 42-50 36-20 33 6 14 14-14 14-32 6Z';
    torso(r, 'tika', [-56, -130, 112, 156], [body], (c) => {
      solid(dye.jacket, body, 11);
      solid(dye.pants, `M${c - 16}-106L${c - 2}-46 ${c + 12}-106Z`, 6);
      curve(dye.gold[0], 6, `M${c - 18}-106L${c - 2}-42 ${c + 14}-104M${c - 2}-42L${c - 6} 0`);
      solid(dye.gold, 'M-37-18Q0-6 38-18L36 4Q0 16-35 4Z', 6);
      curve(dye.gold[1], 3.6, 'M-30-6Q0 4 30-6');
    });
    // The tail of hair goes behind the head.
    const crown: Pt = [r.neck[0] + sin(r.head - 0.34) * 23, r.neck[1] - cos(r.head - 0.34) * 23];
    mane(dye.hair, crown[0], crown[1], PI * 0.86 - clamp(r.wx * 0.015, -0.5, 0.4), 34, 13, r.t, 12 + r.wy * 0.8);
    head(r, 'tika', [-60, -128, 126, 142], ['M-36-52C-38-92-16-106 10-106 38-106 52-86 48-58L50-34C46-8 26 2 14 2-8 0-30-20-36-52Z', 'M-28-104C-34-122-8-126-6-108Z'], () => {
      solid(dye.hair, 'M-36-46C-42-92-16-108 10-108 40-108 54-84 48-56L20-20-26-20Z', 9);
      solid(dye.skin, 'M-26-62C-24-20-8 4 14 4 34 2 46-14 48-38L55-42Q58-50 48-56L46-72Q10-84-26-62Z', 8);
      ring(dye.skin, -22, -44, 8, 4);
      ring(dye.gold, -22, -30, 4.6, 3);
      eyes(r.look, dye.skin, 11, 37, -46, 0.96, dye.hair[0], 6, true, '#2a8580');
      oval(fade(dye.jacket[0], 0.45), 2, -28, 7, 4.4);
      mouth(r.look, 28, -18, 0.72);
      // Fringe, swept to the front, and the band that holds it.
      solid(dye.hair, 'M-38-52C-42-92-16-110 10-110 42-110 56-84 50-60 42-74 32-80 20-82 22-74 14-68 6-68 8-74 2-80-8-80-18-74-24-60-24-46Z', 9);
      curve(INK, 13, 'M-36-72Q2-104 48-84');
      curve(dye.trim[0], 7.4, 'M-36-72Q2-104 48-84');
      solid(dye.trim, 'M-34-106C-38-122-6-126-6-110-10-100-30-96-34-106Z', 4);
    });
    arm(r, 'near', dye.skin, 4.8, 4.2, 3.5);
    tube(dye.jacket, r.ns[0], r.ns[1], 6, mix(r.ns[0], r.ne[0], 0.34), mix(r.ns[1], r.ne[1], 0.34), 5.6);
    ribbon(dye.trim, r.nh[0], r.nh[1], PI * 0.78 - clamp(r.wx * 0.02, -0.6, 0.6), 46, 5.4, r.t, 6, 12 + r.wy * 0.5);
    hand(dye.skin, r.nh[0], r.nh[1], r.nha, 0.84, r.pose === 'idle' || r.pose === 'win' || r.open, 't');
    cuff(dye.trim, r.ne, r.nh, 0.74, 7, 4.8);
  },
  shine(r) {
    // The hoop her ribbons leave as she goes over.
    if (r.pose !== 'special3' || r.p < 0.38 || r.p > 0.74) return;
    const on = clamp((r.p - 0.38) / 0.2), off = clamp((r.p - 0.5) / 0.24);
    for (const [R, ink, lag] of [[60, r.dye.trim[0], 0], [50, r.dye.gold[0], 0.5]] as const) {
      const from = -1.1 - lag - off * 5.6, to = -1.1 - lag - on * 5.6, q = new Path2D();
      if (from - to < 0.1) continue;
      for (let i = 0; i <= 26; i++) { const a = mix(from, to, i / 26), d = R + sin(a * 5 + r.t * 9) * 2.4; q[i ? 'lineTo' : 'moveTo'](r.hip[0] + cos(a) * d, r.hip[1] + sin(a) * d); }
      cord(ink, 5.4, q, 1.7);
    }
  },
};

// Sister Yew: a hive with a hat on.
const SMOKER = 'M-20-6H18V46H-20Z';
const yew: Cast = {
  build: { torso: 0.285, upper: 0.16, fore: 0.155, thigh: 0.22, shin: 0.22, sh: 0.1, hw: 0.075, ankle: 0.05, hand: 0.92 },
  stance: { hy: 0.44, lean: 0.05, nx: 0.13, ny: 0.55, fx: 0.33, fy: 0.5, nfx: -0.13, ffx: 0.13 },
  low: { hy: 0.26, nx: 0.14, ny: 0.38, fx: 0.32, fy: 0.32, nfx: -0.2, ffx: 0.17 },
  moves: {
    // The pot tipped out at arm's length.
    special3: { stops: [
      [0, {}],
      [0.3, { hx: -0.05, hy: 0.43, lean: -0.1, turn: -0.8, nx: -0.16, ny: 0.78, np: -0.5, fx: 0.24, fy: 0.5 }],
      [0.41, { hx: 0.05, hy: 0.36, lean: 0.34, turn: 0.8, nx: 0.46, ny: 0.6, np: 2.1, fx: 0.06, fy: 0.46, nod: -0.16, nfx: -0.22, nfa: 0.5, ffx: 0.2, windx: -0.18 }, snap],
      [0.68, { hx: 0.05, hy: 0.36, lean: 0.32, turn: 0.8, nx: 0.45, ny: 0.62, np: 2.3, fx: 0.06, fy: 0.46, nod: -0.16, nfx: -0.22, nfa: 0.5, ffx: 0.2 }],
      [1, {}, ease]] },
    super: { stops: [
      [0, { hy: 0.46, lean: -0.1, turn: -0.2, nx: -0.24, ny: 1.02, fx: 0.32, fy: 1.0, nod: -0.24, windy: 0.3 }],
      [0.32, { hx: -0.06, hy: 0.42, lean: -0.2, turn: -0.9, nx: -0.32, ny: 0.92, fx: -0.02, fy: 0.96, nod: -0.1, windy: 0.2 }],
      [0.4, { hx: 0.07, hy: 0.4, lean: 0.32, turn: 0.9, nx: 0.54, ny: 0.8, fx: 0.46, fy: 0.58, nod: -0.2, nfx: -0.26, nfa: 0.6, ffx: 0.22, windx: -0.36 }, snap],
      [0.7, { hx: 0.06, hy: 0.4, lean: 0.28, turn: 0.9, nx: 0.53, ny: 0.86, fx: 0.45, fy: 0.62, nod: -0.2, nfx: -0.26, nfa: 0.6, ffx: 0.22, windx: -0.24 }],
      [1, {}, ease]] },
    special1: { stops: [
      [0, {}],
      [0.3, { hx: -0.06, lean: -0.08, turn: -0.9, nx: -0.24, ny: 0.8, fx: 0.18, fy: 0.5 }],
      [0.4, { hx: 0.05, lean: 0.22, turn: 0.8, nx: 0.5, ny: 0.78, fx: 0.44, fy: 0.56, nod: -0.1, windx: -0.18 }, snap],
      [0.7, { hx: 0.05, lean: 0.2, turn: 0.8, nx: 0.49, ny: 0.84, fx: 0.43, fy: 0.55, nod: -0.1, windx: -0.1 }],
      [1, {}, ease]] },
    special2: { stops: [
      [0, {}],
      [0.3, { hy: 0.3, lean: 0.1, turn: 0.2, nx: 0.14, ny: 0.5, fx: 0.16, fy: 0.46, nod: 0.3, sx: 0.9 }],
      [0.5, { hy: 0.38, lean: 0, turn: 0.2, nx: 0.1, ny: 0.55, fx: 0.12, fy: 0.5, nod: 0.3, sx: 0.5, sy: 1.2, windy: 0.2 }],
      [0.7, { hy: 0.42, lean: 0, turn: -0.4, nx: -0.24, ny: 0.8, fx: 0.32, fy: 0.76, sx: 1.05, sy: 0.96, windy: -0.2 }],
      [1, {}, ease]] },
    win: { stops: [
      [0, {}],
      [0.4, { hy: 0.465, lean: -0.04, turn: -0.4, nx: 0.3, ny: 0.94, fx: 0.2, fy: 0.46, nod: -0.12, nfx: -0.09, ffx: 0.09 }, ease],
      [1, { hy: 0.465, lean: -0.04, turn: -0.4, nx: 0.3, ny: 0.96, fx: 0.2, fy: 0.46, nod: -0.12, nfx: -0.09, ffx: 0.09 }]] },
  },
  dyes: [
    { robe: ['#e0ab35', '#94601f', '#ffe68a'], band: ['#5f3a26', '#3a2020', '#94603e'], straw: ['#eccb78', '#a87a3c', '#fff0b4'], veil: ['#fff1b8', '#d9c48c', '#ffffff'], skin: skins.rose, hair: ['#e9e2d4', '#a89c98', '#ffffff'], boot: leather },
    { robe: ['#e9e2cc', '#a7977e', '#ffffff'], band: ['#4f7a52', '#2a4a3c', '#8fbc7c'], straw: ['#b98a4e', '#7a502c', '#e6bd7c'], veil: ['#d8f0e4', '#9cbfae', '#ffffff'], skin: skins.clay, hair: ['#4a3340', '#2a1826', '#8a6470'], boot: black },
  ],
  draw(r) {
    const { dye, H } = r;
    arm(r, 'far', dye.robe, 5, 6, 7.4, 6.6);
    // Smoker: bellows, can and spout. Put by when there is a finisher on.
    const a = clamp(r.fha, -0.5, 0.6) * 0.4 + r.f.spin;
    if (r.pose !== 'finished' && r.pose !== 'finisher') at(r.fh[0] + 4, r.fh[1] - 2, a, 1, 1, () => stamp('smoker', [-50, -52, 118, 108], [SMOKER, 'M-18-6L-8-34 34-46 38-32 14-6Z', 'M-42 0L-20 4V42L-42 46Z'], () => {
      solid(leather, 'M-42 0L-20 4V42L-42 46Z', 6);
      curve(INK, 4, 'M-36 4V42M-28 5V41');
      solid(metals.steel, 'M-18-6L-8-34 34-46 38-32 14-6Z', 7);
      solid(metals.steel, SMOKER, 9);
      cut(metals.copper[0], 'M-20 6H18V14H-20Z', 4);
      cut(metals.copper[0], 'M-20 34H18V42H-20Z', 4);
    }));
    hand(dye.skin, r.fh[0], r.fh[1], r.fha, 0.84, false, 'y');
    leg(r, 'far', dye.band, 5.4, 4.8, 4);
    boot(r, 'far', 'yb', [-34, -50, 96, 86], BOOT, tallBoot(dye.boot, dye.band));
    leg(r, 'near', dye.band, 5.8, 5.2, 4.4);
    boot(r, 'near', 'yb', [-34, -50, 96, 86], BOOT, tallBoot(dye.boot, dye.band));
    skirt(r, dye.robe, { back: 8.5, front: 8.5, len: H * 0.335, fb: 17, ff: 16, up: 6, hang: 0.5, folds: 2, bands: dye.band[0] });
    const body = 'M-38 12C-42-20-48-60-50-88-46-114-24-122 0-122 26-122 46-114 50-88 50-60 42-20 38 12 16 20-16 20-38 12Z';
    torso(r, 'yew', [-66, -146, 132, 182], [body], (c) => {
      solid(dye.robe, body, 11);
      g.save();
      g.clip(P(body));
      for (const y of [-92, -62, -32]) curve(dye.band[0], 12, `M-64 ${y + 4}Q${c - 6} ${y + 16} 64 ${y}`);
      g.restore();
      g.lineWidth = LINE * 4;
      g.strokeStyle = INK;
      g.stroke(P(body));
      solid(dye.band, 'M-42-12Q0 2 42-12L40 8Q0 20-40 8Z', 5);
      // A key on a cord: she locks up the hives at night.
      curve(INK, 5, `M${c - 14}-118Q${c - 8}-84 ${c} -70 ${c + 10}-84 ${c + 16}-118`);
      ring(metals.brass, c, -62, 8, 4);
      curve(metals.brass[0], 6, `M${c}-54V-34M${c}-36H${c + 10}M${c}-44H${c + 8}`);
    });
    head(r, 'yew', [-140, -150, 290, 176], ['M-118-64Q-90-84-44-84-34-138 6-140 46-138 56-84 104-82 134-58 130-48 90-52 8-54-86-50-114-54-122-58T-118-64Z', 'M-58-60L-64 8Q0 26 70 8L68-60Z'], () => {
      solid(dye.hair, 'M-34-50C-36-10-28 2-14 6L0-60Z', 6);
      solid(dye.skin, 'M-24-70C-26-26-8 0 14 0 36-2 46-18 47-40L53-42Q57-50 48-56V-70Z', 7);
      eyes(r.look, dye.skin, 11, 36, -42, 0.88, dye.hair[1], 6, true, '#7a5a1e');
      curve(dye.skin[1], 3, 'M-6-32L-14-30M46-32L50-30');
      mouth(r.look, 27, -16, 0.66);
      solid(dye.hair, 'M-30-50C-34-74-18-84 8-84 32-84 48-74 48-62 30-70 14-72 4-70-10-66-20-58-22-46Z', 6);
      // The veil: net you can see her through.
      const net = 'M-58-60L-64 8Q0 26 70 8L68-60Z';
      g.fillStyle = fade(dye.veil[0], 0.22);
      g.fill(P(net));
      g.save();
      g.clip(P(net));
      for (let i = -9; i < 10; i++) {
        curve(fade(dye.veil[2], 0.34), 1.8, `M${i * 14 - 70}-66L${i * 14 + 10} 30`);
        curve(fade(dye.veil[2], 0.34), 1.8, `M${i * 14 + 70}-66L${i * 14 - 10} 30`);
      }
      curve(fade(dye.veil[2], 0.75), 9, 'M-54-56L-58 12');
      g.restore();
      g.lineWidth = 5.4;
      g.strokeStyle = INK;
      g.stroke(P(net));
      curve(dye.veil[0], 6, 'M-60 4Q0 22 66 4');
      // A straw hat wide enough for the bees as well.
      solid(dye.straw, 'M-118-64Q-90-84-44-84-34-138 6-140 46-138 56-84 104-82 134-58 130-48 90-52 8-54-86-50-114-54-122-58T-118-64Z', 9);
      curve(dye.straw[1], 3.4, 'M-96-62Q0-78 112-58M-30-100Q8-112 46-100M-24-116Q8-126 40-116');
      cut(dye.band[0], 'M-45-88Q6-104 57-88L58-76Q6-92-47-76Z', 4);
      ring(dye.robe, 44, -88, 9, 4);
      oval(dye.band[0], 44, -88, 3);
    });
    if (r.pose === 'special3' && r.p > 0.05 && r.p < 0.94) honeyPot(r.nh[0] + cos(r.nha) * 9, r.nh[1] + sin(r.nha) * 9, r.np, 0.6);
    arm(r, 'near', dye.robe, 5.8, 7, 8.8, 7.6);
    hand(dye.skin, r.nh[0] + cos(r.nha) * 2, r.nh[1] + sin(r.nha) * 2, r.nha, 0.9, !STRIKES.has(r.pose) || r.pose === 'special1' || r.pose === 'super', 'y');
    cuff(dye.band, r.ne, r.nh, 0.92, 4, 9.4);
  },
  shine(r) {
    // Smoke from the spout, and four who never leave her side.
    if (r.pose !== 'finished' && r.pose !== 'finisher') for (let i = 0; i < 4; i++) {
      const u = loop(r.t * 0.5 + i / 4, 1);
      oval(`#fff6df${round((1 - u) * 90).toString(16).padStart(2, '0')}`, r.fh[0] + 13 + sin(u * 5 + i) * 4 - r.wx * u * 0.4, r.fh[1] - 13 - u * 28, 2.4 + u * 6);
    }
    if (r.pose === 'special3' && r.p > 0.37 && r.p < 0.8) {
      // One long golden string, from the lip of the pot to the floor.
      const run = clamp((r.p - 0.37) / 0.08), dry = clamp((r.p - 0.62) / 0.18), q = new Path2D();
      const x0 = r.nh[0] + cos(r.nha) * 9 + sin(r.np) * 21, y0 = r.nh[1] + sin(r.nha) * 9 - cos(r.np) * 21;
      const point = (u: number): Pt => [mix(x0, 90, 1 - (1 - u) ** 1.7) + sin(u * 9 + r.t * 16) * 1.4, mix(y0, -2, u * u)];
      for (let i = 0; i <= 12; i++) q[i ? 'lineTo' : 'moveTo'](...point(mix(dry, run, i / 12)));
      cord('#f2a91e', 6 - dry * 3, q, 1.8);
      g.lineWidth = 1.8;
      g.strokeStyle = '#ffe9a0';
      g.stroke(q);
    }
    if (r.pose === 'special2') {
      const k = sin(clamp((r.p - 0.12) / 0.7) * PI);
      for (let i = 0; i < 11; i++) {
        const w = i * 2.4 + r.t * 2, d = 10 + grain(i) * 20;
        oval(fade(i % 3 ? '#fff6df' : '#e2cfae', k * 0.8), cos(w) * d, r.hip[1] + 26 - (i / 11) * 92 + sin(w) * 5, (8 + grain(i + 9) * 9) * k);
      }
    }
    if (r.pose === 'down' || r.pose === 'finished') return;
    for (let i = 0; i < 4; i++) {
      const w = r.t * (1.5 + i * 0.22) + i * 1.7;
      bee(r.neck[0] + 4 + cos(w) * (30 + i * 3), r.neck[1] - 16 + sin(w * 1.7 + i) * 13 - i * 2, 0.8, r.t + i, -sin(w) >= 0 ? 1 : -1);
    }
  },
};

// The same blow with a longer arm behind it.
const further = (m: Move, x: number, y = 0): Move => ({ ...m, stops: m.stops.map(([when, to, how]) => [when, (to.nx ?? 0) > 0.5 ? { ...to, nx: (to.nx ?? 0) + x, ny: (to.ny ?? 0) + y } : to, how] as Stop) });

// Rook: a station porter, wound every morning. Everything about him extends.
const rook: Cast = {
  build: { torso: 0.3, upper: 0.2, fore: 0.2, thigh: 0.205, shin: 0.205, sh: 0.135, hw: 0.065, ankle: 0.055, hand: 1.2 },
  stance: { hy: 0.43, lean: 0.06, nx: 0.12, ny: 0.5, fx: 0.36, fy: 0.62, nfx: -0.17, ffx: 0.15 },
  low: { hy: 0.24, nx: 0.12, ny: 0.32, fx: 0.38, fy: 0.42, lean: 0.24 },
  moves: {
    // Bowled out along the floor, from an arm that goes on arriving.
    special3: { stops: [
      [0, {}],
      [0.3, { hx: -0.08, hy: 0.38, lean: -0.08, turn: -1.1, nx: -0.36, ny: 0.5, fx: 0.32, fy: 0.62 }],
      [0.4, { hx: 0.06, hy: 0.27, lean: 0.62, turn: 1, nx: 0.96, ny: 0.13, reach: 1.7, fx: -0.1, fy: 0.42, nod: -0.5, nfx: -0.32, nfa: 0.6, ffx: 0.26, windx: -0.2 }, snap],
      [0.6, { hx: 0.06, hy: 0.27, lean: 0.6, turn: 1, nx: 0.94, ny: 0.14, reach: 1.7, fx: -0.1, fy: 0.42, nod: -0.5, nfx: -0.32, nfa: 0.6, ffx: 0.26 }],
      [0.84, { hx: 0.02, hy: 0.36, lean: 0.24, turn: 0.4, nx: 0.42, ny: 0.44, reach: 1.1 }, ease],
      [1, {}, ease]] },
    // Wound two turns too many.
    super: { stops: [
      [0, { hy: 0.24, lean: 0.3, turn: -0.2, nx: 0.08, ny: 0.4, fx: 0.24, fy: 0.42, nfx: -0.18, ffx: 0.16, coil: 0.7, nod: 0.24 }],
      [0.32, { hy: 0.2, lean: 0.36, turn: -0.4, nx: -0.06, ny: 0.34, fx: 0.18, fy: 0.36, nfx: -0.2, ffx: 0.18, coil: 0.62, nod: 0.3 }],
      [0.4, { hy: 0.56, lean: 0.12, turn: 0.9, nx: 0.86, ny: 0.94, reach: 1.7, fx: -0.24, fy: 0.98, nfx: -0.2, nfy: 0, nfa: 0.4, ffx: 0.18, ffa: 0.2, coil: 1.5, nod: -0.24, windy: 0.3 }, snap],
      [0.5, { hy: 0.5, lean: 0.16, turn: 0.9, nx: 0.8, ny: 0.86, reach: 1.6, fx: -0.28, fy: 0.86, nfx: -0.2, ffx: 0.18, coil: 1.3, nod: -0.2 }, ease],
      [0.68, { hy: 0.54, lean: 0.12, turn: 0.9, nx: 0.84, ny: 0.92, reach: 1.68, fx: -0.24, fy: 0.96, nfx: -0.2, ffx: 0.18, coil: 1.44, nod: -0.24 }, ease],
      [1, {}, ease]] },
    punch: further(COMMON.punch, 0.13, 0.02),
    lowpunch: further(COMMON.lowpunch, 0.11),
    airpunch: further(COMMON.airpunch, 0.08, -0.04),
    special1: { stops: [
      [0, {}],
      [0.3, { hx: -0.08, hy: 0.4, lean: -0.16, turn: -1.1, nx: -0.2, ny: 0.7, fx: 0.32, fy: 0.62 }],
      [0.4, { hx: 0.05, hy: 0.4, lean: 0.24, turn: 1, nx: 1.6, ny: 0.7, reach: 2.98, fx: -0.06, fy: 0.5, nod: -0.1, nfx: -0.24, nfa: 0.4, ffx: 0.22, windx: -0.2 }, snap],
      [0.62, { hx: 0.05, hy: 0.4, lean: 0.24, turn: 1, nx: 1.6, ny: 0.7, reach: 3.02, fx: -0.06, fy: 0.5, nod: -0.1, nfx: -0.24, nfa: 0.4, ffx: 0.22 }],
      [0.84, { hx: 0.02, lean: 0.12, turn: 0.4, nx: 0.4, ny: 0.62, reach: 1.1 }, ease],
      [1, {}, ease]] },
    special2: { stops: [
      [0, LOW],
      [0.3, { ...LOW, hy: 0.2, lean: 0.3, nx: -0.1, ny: 0.2, fx: 0.24, fy: 0.24, coil: 0.8 }],
      [0.42, { hy: 0.66, lean: 0.1, turn: 0.4, nx: -0.24, ny: 1.02, fx: 0.3, fy: 1.06, nfx: -0.06, nfy: 0.02, nfa: 0.6, ffx: 0.1, ffy: 0.06, ffa: 0.4, coil: 1.75, windy: 0.2 }, snap],
      [0.72, { hy: 0.6, lean: 0.24, turn: 0.4, nx: -0.24, ny: 1.0, fx: 0.32, fy: 1.0, nfx: 0.06, nfy: -0.02, nfa: 0.1, ffx: 0.2, ffy: 0.04, ffa: 0.1, coil: 1.5, windy: -0.2 }],
      [1, {}, ease]] },
  },
  dyes: [
    { brass: metals.brass, coat: ['#34768e', '#1c4257', '#8fd0dc'], cap: ['#c2432f', '#7a2530', '#f28a5c'], glass: ['#7ec8e3', '#2f7f9c', '#e8fbff'], shoe: black, bone: metals.iron },
    { brass: metals.steel, coat: ['#a53a3a', '#65222f', '#e88668'], cap: ['#3f4a72', '#252a48', '#8290c0'], glass: ['#ffb347', '#c9541f', '#fff0a8'], shoe: leather, bone: metals.bronze },
  ],
  draw(r) {
    const { dye, H } = r;
    // The key in his back, still turning.
    const down = r.pose === 'down' || r.pose === 'dizzy', k = down ? 0.9 : cos(r.t * 3.4), kx = r.neck[0] - cos(r.body) * 17 + sin(r.body) * -14, ky = min(ground - 12, r.neck[1] - sin(r.body) * 17 + cos(r.body) * 14);
    tube(dim(dye.brass), kx + 10, ky, 2.6, kx - 6, ky - 1, 2.6);
    at(kx - 7, ky - 1, r.body, 1, k >= 0 ? max(0.18, k) : min(-0.18, k), () => stamp('key', [-52, -58, 62, 116], ['M4-8C-8-20-2-50-24-52-46-52-48-20-26-8L-26 8C-48 20-46 52-24 52-2 50-8 20 4 8Z'], () => {
      solid(dye.brass, 'M4-8C-8-20-2-50-24-52-46-52-48-20-26-8L-26 8C-48 20-46 52-24 52-2 50-8 20 4 8Z', 7);
      oval(INK, -24, -32, 9, 9);
      oval(INK, -24, 32, 9, 9);
    }));
    pistons(r, 'far');
    hand(dim(dye.brass), r.fh[0], r.fh[1], r.fha, 1.16, r.open, 'r');
    springs(r, 'far');
    springs(r, 'near');
    const tails: Skirt = { back: 9, front: 2, len: H * 0.17, fb: 15, ff: 0, up: 4, hang: 0.4, folds: 1, hem: 1.4, trim: metals.brass[0], split: true };
    skirt(r, dye.coat, tails);
    const body = 'M-36 14C-52-10-66-50-64-92-58-128-34-142 0-142 36-142 60-128 66-92 68-50 54-10 38 14 14 24-14 24-36 14Z';
    torso(r, 'rook', [-84, -168, 168, 206], [body], (c) => {
      solid(dye.brass, body, 14);
      solid(dye.coat, `M-36 14C-52-10-66-50-64-92-58-128-34-142 0-142L${c - 10}-138Q${c - 24}-60 ${c - 14} 18-14 24-36 14Z`, 12);
      solid(dye.coat, `M38 14C54-10 68-50 66-92 60-128 50-136 ${c + 24}-140Q${c + 34}-60 ${c + 12} 18Z`, 7);
      for (const y of [-108, -14, 6]) cut(dye.brass[1], `M${c - 13} ${y}H${c + 22}V${y + 5}H${c - 13}Z`);
      // A gauge where a heart would be.
      ring(dye.brass, c + 4, -62, 24, 5);
      ring(dye.glass, c + 4, -62, 17, 4);
      line(INK, 4, c + 4, -62, c + 13, -72);
      for (const y of [-112, -84, -36, -10]) ring(dye.brass, c - 26, y, 5, 3);
      curve(dye.brass[0], 6, 'M-62-104Q-50-116-34-120M64-104Q56-118 44-122');
    });
    head(r, 'rook', [-62, -140, 128, 152], ['M-38-10C-46-66-28-92 8-92 44-92 56-64 50-10Q6 8-38-10Z', 'M-34-82L-30-124Q8-138 46-124L50-82Q8-98-34-82Z'], () => {
      solid(dye.bone, 'M-18-14H28V8H-18Z', 5);
      solid(dye.brass, 'M-38-10C-46-66-28-92 8-92 44-92 56-64 50-10Q6 8-38-10Z', 11);
      curve(dye.brass[1], 5, 'M-20-6Q-28-56-10-84');
      // Lamps for eyes, shutters for lids.
      const off = r.look === 'shut' || r.look === 'hurt';
      for (const [x, s] of [[8, 1], [36, 0.86]] as const) {
        ring(dye.bone, x, -52, 15 * s, 4);
        ring(off ? dye.bone : dye.glass, x, -52, 11 * s, 3);
        if (r.look === 'hurt') { line(INK, 4.6, x - 7 * s, -58, x + 7 * s, -46); line(INK, 4.6, x + 7 * s, -58, x - 7 * s, -46); }
        else if (r.look === 'shut') line(INK, 4.6, x - 9 * s, -50, x + 9 * s, -50);
        else if (r.look === 'glad') { cut(dye.brass[0], `M${x - 13 * s}-48H${x + 13 * s}V-38H${x - 13 * s}Z`); line(INK, 4, x - 11 * s, -48, x + 11 * s, -48); }
        else if (r.look === 'daze') oval(INK, x + (x > 20 ? 4 : -3), -48, 4);
        else {
          oval('#ffffff', x + 3, -54, 5 * s, 6 * s);
          const n = x > 20 ? -1 : 1;
          if (!inking) { g.fillStyle = dye.brass[1]; g.beginPath(); g.moveTo(x - 14 * n, -70); g.lineTo(x + 14 * n, -66); g.lineTo(x + 14 * n, -55); g.lineTo(x - 14 * n, -64); g.fill(); }
          line(INK, 4.6, x - 14 * n, -64, x + 14 * n, -55);
        }
      }
      // Mouth: a speaking grille, open when he strikes.
      const loud = r.look === 'shout' || r.look === 'glad' || r.look === 'daze';
      cut(loud ? '#7a1626' : INK, loud ? 'M4-32H42L38-10Q22-4 8-10Z' : 'M4-28H42L40-14Q22-10 6-14Z', 4);
      for (const x of [13, 22, 31]) line(dye.brass[2], 3.4, x, loud ? -29 : -26, x, loud ? -9 : -15);
      ring(dye.brass, -28, -44, 9, 4);
      // A pillbox cap, strap under the chin.
      solid(dye.cap, 'M-34-82L-30-124Q8-138 46-124L50-82Q8-98-34-82Z', 9);
      curve(INK, 14, 'M-35-86Q8-104 51-86');
      curve(metals.brass[0], 8, 'M-35-86Q8-104 51-86');
      oval(dye.cap[2], 4, -124, 26, 4);
      ring(metals.brass, 20, -110, 8, 4);
      curve(INK, 4, 'M-32-80Q-40-30-20-4');
    });
    if (r.pose === 'special3' && r.p < 0.39) cuckooBox(r.nh[0] + 2, r.nh[1] - 16 * clamp(r.p * 6), 0.46 * clamp(r.p * 8), r.t, 0, 0);
    pistons(r, 'near');
    hand(dye.brass, r.nh[0], r.nh[1], r.nha, 1.3, r.open, 'r');
    cuff(dye.coat, r.ne, r.nh, 0.93, 5, 7);
  },
  shine(r) {
    if (r.look === 'shut' || r.look === 'hurt') return;
    const c = cos(r.head), s = sin(r.head);
    for (const x of [2.4, 9.2]) halo(r.dye.glass[0], r.neck[0] + x * c + 13 * s, r.neck[1] + x * s - 13 * c, 7, 0.8);
  },
};
// Arms in sections: each slides out of the last.
function pistons(r: Rig, side: Side) {
  const near = side === 'near', q = (p: Paint) => (near ? p : dim(p));
  const [s, e, h] = near ? [r.ns, r.ne, r.nh] : [r.fs, r.fe, r.fh], long = near ? r.f.reach : 1;
  const joinAt = (a: Pt, b: Pt, k: number): Pt => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
  tube(q(r.dye.bone), s[0], s[1], 3.4, e[0], e[1], 3.2);
  tube(q(r.dye.bone), e[0], e[1], 3.2, h[0], h[1], 3.6);
  const pipes = long > 1.3 ? 4 : 2, wide = near ? 1 : 0.92;
  for (let i = 0; i < pipes; i++) {
    const a = joinAt(s, e, 0.14 + (i / pipes) * 0.8), b = joinAt(s, e, 0.14 + ((i + (long > 1.3 ? 0.62 : 0.8)) / pipes) * 0.8), w = (5.6 - i * (3 / pipes)) * wide;
    tube(q(i % 2 ? r.dye.coat : r.dye.brass), a[0], a[1], w, b[0], b[1], w);
  }
  for (let i = 0; i < pipes; i++) {
    const a = joinAt(e, h, 0.12 + (i / pipes) * 0.84), b = joinAt(e, h, 0.12 + ((i + (long > 1.3 ? 0.62 : 0.8)) / pipes) * 0.84), w = (4.4 + i * (1.8 / pipes)) * wide;
    tube(q(i % 2 ? r.dye.coat : r.dye.brass), a[0], a[1], w, b[0], b[1], w);
  }
  ring(q(r.dye.brass), e[0], e[1], 5.2 * wide);
  ring(q(r.dye.brass), s[0], s[1], 7.6 * wide);
  if (!inking) oval(INK, s[0], s[1], 1.8), oval(INK, e[0], e[1], 1.4);
}
// Legs with a coil below the knee.
function springs(r: Rig, side: Side) {
  const near = side === 'near', q = (p: Paint) => (near ? p : dim(p));
  const [s, k, a] = near ? [r.nhip, r.nk, r.na] : [r.fhip, r.fk, r.fa];
  tube(q(r.dye.coat), s[0], s[1], 5.8, k[0], k[1], 4.6);
  const n = 7, dx = a[0] - k[0], dy = a[1] - k[1], d = max(0.01, hypot(dx, dy)), nx = -dy / d, ny = dx / d;
  tube(q(r.dye.bone), k[0], k[1], 2, a[0], a[1], 2);
  const q2 = new Path2D();
  q2.moveTo(k[0], k[1]);
  for (let i = 1; i <= n; i++) {
    const u = i / (n + 1), w = (i % 2 ? 1 : -1) * 4.6;
    q2.lineTo(k[0] + dx * u + nx * w, k[1] + dy * u + ny * w);
  }
  q2.lineTo(a[0], a[1]);
  g.strokeStyle = INK;
  g.lineWidth = inking ? 2.6 + KEY * 2 : 4.8;
  g.stroke(q2);
  if (!inking) {
    g.strokeStyle = q(r.dye.brass)[0];
    g.lineWidth = 2.3;
    g.stroke(q2);
  }
  ring(q(r.dye.brass), k[0], k[1], 5.6);
  boot(r, side, 'rk', [-40, -40, 112, 76], 'M-22-26H18L22-12Q56-10 60 10 62 26 50 26H-24Q-34 24-30 4Z', (z) => {
    solid(z(r.dye.shoe), 'M-22-26H18L22-12Q56-10 60 10 62 26 50 26H-24Q-34 24-30 4Z', 8);
    solid(z(r.dye.brass), 'M32-7Q54-6 59 10V19H32Z', 5);
    cut(INK, 'M-28 19H58L52 27H-26Z');
  });
}

// Pepper: a toque with a temper, and a pan.
const PAN = 'M-7 8H8L10-44H-9Z', DISH = 'M-40-86C-40-112-22-128 1-128S42-112 42-86 24-44 1-44-40-60-40-86Z';
function pan(r: Rig, x: number, y: number, a: number) {
  if (r.pose === 'finished') return;
  const full = r.pose === 'special3' && r.p < 0.39;
  at(x, y, a, 1, 1, () => stamp(full ? 'panfull' : 'pan', [-52, -140, 106, 160], [PAN, DISH], () => {
    solid(wood, PAN, 5);
    solid(metals.iron, 'M-10-50H11V-30H-10Z', 5);
    solid(metals.iron, DISH, 11);
    oval('#3a3040', 2, -84, 29, 30);
    oval('#574c5c', 4, -86, 24, 25);
    if (full) {
      oval('#f3c67a', 2, -85, 26, 26, 4);
      oval('#dd9546', 2, -85, 21);
      cut('#fff0a0', 'M-6-92L10-95 12-80-3-77Z', 3);
    } else curve('#a89aa0', 5, 'M-14-98Q-4-112 12-110');
  }));
}
const pepper: Cast = {
  build: { torso: 0.28, upper: 0.16, fore: 0.155, thigh: 0.215, shin: 0.21, sh: 0.115, hw: 0.085, ankle: 0.05, hand: 0.95 },
  stance: { hy: 0.42, nx: 0.13, ny: 0.44, np: 0.98, fx: 0.29, fy: 0.7 },
  low: { nx: 0.14, ny: 0.28, np: 0.9, fx: 0.3, fy: 0.5 },
  air: { nx: -0.12, ny: 0.72, np: -0.6 },
  moves: {
    // One pancake, from the pan to the rafters.
    special3: { stops: [
      [0, {}],
      [0.3, { hx: -0.02, hy: 0.33, lean: 0.24, turn: 0.5, nx: 0.3, ny: 0.36, np: 1.35, fx: -0.1, fy: 0.5, nod: 0 }],
      [0.4, { hx: 0.04, hy: 0.47, lean: -0.12, turn: 0.8, nx: 0.36, ny: 0.88, np: 0.75, fx: -0.2, fy: 0.62, nod: -0.44, nfa: 0.7, windy: 0.26 }, snap],
      [0.68, { hx: 0.03, hy: 0.45, lean: -0.1, turn: 0.8, nx: 0.37, ny: 0.8, np: 1.05, fx: -0.2, fy: 0.6, nod: -0.46, nfa: 0.4, windy: -0.06 }],
      [1, {}, ease]] },
    super: { stops: [
      [0, { hy: 0.45, lean: -0.1, turn: 0.2, nx: 0.0, ny: 1.02, np: 0.24, fx: 0.24, fy: 0.98, nod: -0.24, windy: 0.24 }],
      [0.32, { hx: -0.08, hy: 0.38, lean: -0.16, turn: -1.1, nx: -0.34, ny: 0.7, np: -1.2, fx: 0.26, fy: 0.72, nod: -0.04 }],
      [0.4, { hx: 0.08, hy: 0.39, lean: 0.36, turn: 1, nx: 0.46, ny: 0.74, np: 1.2, fx: -0.24, fy: 0.78, nod: -0.26, nfx: -0.3, nfa: 0.6, ffx: 0.26, windx: -0.36 }, snap],
      [0.68, { hx: 0.07, hy: 0.39, lean: 0.32, turn: 1, nx: 0.45, ny: 0.74, np: 1.3, fx: -0.24, fy: 0.8, nod: -0.26, nfx: -0.3, nfa: 0.6, ffx: 0.26, windx: -0.24 }],
      [1, {}, ease]] },
    punch: { stops: [
      [0, {}],
      [0.3, { hx: -0.07, hy: 0.39, lean: -0.08, turn: -1.15, nx: -0.26, ny: 0.64, np: -1.3, fx: 0.28, fy: 0.68 }],
      [0.38, { hx: 0.05, hy: 0.4, lean: 0.3, turn: 1, nx: 0.42, ny: 0.68, np: 1.35, fx: 0, fy: 0.56, nod: -0.14, nfa: 0.5, ffx: 0.24, windx: -0.2 }, snap],
      [0.64, { hx: 0.05, hy: 0.4, lean: 0.28, turn: 1, nx: 0.41, ny: 0.67, np: 1.5, fx: 0, fy: 0.56, nod: -0.14, nfa: 0.5, ffx: 0.24 }],
      [1, {}, ease]] },
    lowpunch: { from: 'low', stops: [
      [0, {}],
      [0.3, { hx: -0.08, turn: -1.1, lean: 0.12, nx: -0.18, ny: 0.4, np: -1.4 }],
      [0.38, { hx: 0.02, turn: 1, lean: 0.5, nx: 0.42, ny: 0.36, np: 1.5, fx: 0.04, fy: 0.34, nod: -0.4 }, snap],
      [0.64, { hx: 0.02, turn: 1, lean: 0.48, nx: 0.41, ny: 0.35, np: 1.6, fx: 0.04, fy: 0.34, nod: -0.4 }],
      [1, {}, ease]] },
    airpunch: { from: 'air', stops: [
      [0, {}],
      [0.3, { lean: -0.1, turn: -1.1, nx: -0.2, ny: 0.92, np: -0.8, fx: 0.26, fy: 0.7 }],
      [0.38, { lean: 0.46, turn: 1, nx: 0.38, ny: 0.5, np: 2.1, fx: -0.06, fy: 0.72, nfx: -0.22, nfy: 0.22, ffx: 0.02, ffy: 0.28, windy: -0.16 }, snap],
      [0.7, { lean: 0.46, turn: 1, nx: 0.37, ny: 0.49, np: 2.2, fx: -0.06, fy: 0.72, nfx: -0.22, nfy: 0.22, ffx: 0.02, ffy: 0.28, windy: -0.2 }],
      [1, {}, ease]] },
    uppercut: { stops: [
      [0, LOW],
      [0.32, { ...LOW, hy: 0.24, lean: 0.4, turn: -1, nx: -0.24, ny: 0.24, np: -2.2, fx: 0.26, fy: 0.5 }],
      [0.4, { hx: 0.06, hy: 0.49, lean: -0.14, turn: 1, nx: 0.24, ny: 0.98, np: 0.3, fx: -0.08, fy: 0.5, nfx: -0.1, nfa: 0.8, ffx: 0.13, ffa: 0.3, nod: -0.4, windy: 0.3, sy: 1.03, sx: 0.98 }, snap],
      [0.64, { hx: 0.06, hy: 0.48, lean: -0.14, turn: 1, nx: 0.22, ny: 0.96, np: 0.1, fx: -0.08, fy: 0.5, nfx: -0.1, nfa: 0.7, ffx: 0.13, ffa: 0.2, nod: -0.4 }],
      [1, {}, ease]] },
    // Round and round with the pan out: hands and feet go through a full turn and more.
    special1: { stops: [
      [0, {}],
      [0.3, { hx: -0.04, hy: 0.36, lean: 0.1, turn: -1.2, nx: -0.36, ny: 0.56, np: -1.5, fx: 0.24, fy: 0.62 }],
      [0.38, { hy: 0.42, lean: 0.05, turn: 1, nx: 0.42, ny: 0.62, np: 1.5, fx: -0.3, fy: 0.64, nfx: -0.06, nfa: 0.7, ffx: 0.08, windx: -0.3 }],
      [0.46, { hy: 0.43, lean: -0.05, turn: -1.2, nx: -0.42, ny: 0.6, np: -1.5, fx: 0.3, fy: 0.62, nfx: 0.06, nfa: 0.7, ffx: -0.04, windx: 0.3 }],
      [0.54, { hy: 0.43, lean: 0.05, turn: 1, nx: 0.42, ny: 0.62, np: 1.5, fx: -0.3, fy: 0.64, nfx: -0.06, nfa: 0.7, ffx: 0.08, windx: -0.3 }],
      [0.62, { hy: 0.43, lean: -0.05, turn: -1.2, nx: -0.42, ny: 0.6, np: -1.5, fx: 0.3, fy: 0.62, nfx: 0.06, nfa: 0.7, ffx: -0.04, windx: 0.3 }],
      [0.7, { hy: 0.42, lean: 0.1, turn: 1, nx: 0.4, ny: 0.62, np: 1.5, fx: -0.24, fy: 0.6, windx: -0.2 }],
      [1, {}, ease]] },
    special2: { stops: [
      [0, {}],
      [0.3, { hx: -0.06, hy: 0.42, lean: -0.2, turn: -0.5, fx: 0.14, fy: 0.74, nx: -0.2, ny: 0.46, np: -1, nod: -0.24 }],
      [0.4, { hx: 0.06, hy: 0.4, lean: 0.38, turn: -0.3, fx: 0.34, fy: 0.72, nx: -0.26, ny: 0.5, np: -1.3, nod: -0.2, nfa: 0.4, windx: -0.2 }, snap],
      [0.72, { hx: 0.06, hy: 0.4, lean: 0.36, turn: -0.3, fx: 0.33, fy: 0.72, nx: -0.26, ny: 0.5, np: -1.3, nod: -0.2, nfa: 0.4, windx: -0.14 }],
      [1, {}, ease]] },
    win: { stops: [
      [0, {}],
      [0.3, { hy: 0.36, lean: 0.2, nx: 0.0, ny: 0.4, np: 0 }],
      [0.44, { hy: 0.46, lean: -0.08, turn: -0.7, nx: -0.2, ny: 0.98, np: 0.2, fx: 0.18, fy: 0.42, nod: -0.16, nfx: -0.12, ffx: 0.13 }, snap],
      [1, { hy: 0.455, lean: -0.08, turn: -0.7, nx: -0.2, ny: 0.96, np: 0.3, fx: 0.18, fy: 0.42, nod: -0.16, nfx: -0.12, ffx: 0.13 }]] },
  },
  dyes: [
    { jacket: white, red: ['#c93226', '#7d1e2b', '#ff7a58'], pants: ['#56505e', '#322c3e', '#8f8898'], skin: skins.milk, hair: ['#d9582a', '#8f2f22', '#ff9c5a'], shoe: ['#3e3442', '#241826', '#7a7084'], toque: white },
    { jacket: ['#3f4654', '#242636', '#7f8a98'], red: ['#e8a42e', '#9a5c20', '#ffe07a'], pants: ['#d8c9b0', '#9a8878', '#fff0dc'], skin: skins.tan, hair: ['#33242e', '#1c1018', '#6e5260'], shoe: leather, toque: ['#ffe9b8', '#c9a878', '#ffffff'] },
  ],
  draw(r) {
    const { dye, H } = r, behind = r.f.np < -0.2 || r.f.turn < -1;
    const grip: Pt = [r.nh[0] + cos(r.nha) * 5, r.nh[1] + sin(r.nha) * 5];
    arm(r, 'far', dye.skin, 5, 4.2, 3.8);
    tube(dim(dye.jacket), r.fs[0], r.fs[1], 5.8, mix(r.fs[0], r.fe[0], 0.9), mix(r.fs[1], r.fe[1], 0.9), 5.6);
    hand(dye.skin, r.fh[0], r.fh[1], r.fha, 0.88, r.open || r.pose === 'special2', 'p');
    if (behind) pan(r, grip[0], grip[1], r.np);
    leg(r, 'far', dye.pants, 6.4, 5.6, 5);
    const clog = 'M-20-20H14L20-14Q46-12 50 8 52 23 42 23H-18Q-26 22-24 4Z';
    const shoe = (q: (x: Paint) => Paint) => { solid(q(dye.shoe), clog, 7); cut(q(dye.red)[0], 'M-22-22H16V-13H-22Z', 4); cut(INK, 'M-22 17H48L42 24H-18Z'); };
    boot(r, 'far', 'clog', [-34, -32, 96, 64], clog, shoe);
    leg(r, 'near', dye.pants, 7, 6, 5.4);
    boot(r, 'near', 'clog', [-34, -32, 96, 64], clog, shoe);
    skirt(r, dye.red, { back: 8, front: 10.5, len: H * 0.24, fb: 10, ff: 14, up: 5, hang: 0.45, folds: 1, hem: 1.5 });
    const body = 'M-42 10C-46-24-54-60-54-88-50-112-28-120 0-120 30-120 50-112 54-88 56-60 46-24 42 10 16 18-16 18-42 10Z';
    torso(r, 'pepper', [-68, -146, 136, 180], [body], (c) => {
      solid(dye.jacket, body, 12);
      curve(INK, 4, `M${c + 20}-118Q${c + 28}-60 ${c + 14} 12`);
      for (const y of [-84, -58, -32]) for (const x of [-12, 10]) ring(dye.red, c + x, y, 5.6, 3.2);
      solid(dye.red, 'M-44-14Q0 0 44-14L43 6Q0 20-43 6Z', 6);
      solid(dye.red, `M-34-112Q0-88 38-112L34-130H-30Z`, 7);
      solid(dye.red, `M${c - 4}-104L${c - 14}-74 ${c + 2}-82 ${c + 12}-70 ${c + 10}-104Z`, 5);
    });
    mane(dye.hair, r.neck[0] + sin(r.head - 0.9) * 13, r.neck[1] - cos(r.head - 0.9) * 13, PI * 0.8 - clamp(r.wx * 0.02, -0.5, 0.5), 25, 14, r.t, 6 + r.wy * 0.6);
    head(r, 'pepper', [-74, -216, 152, 236], ['M-36-50C-38-84-16-96 10-96 38-96 50-80 48-56L50-34C46-8 28 2 14 2-8 0-30-20-36-50Z', 'M-40-84L-46-134C-74-146-66-190-34-184-22-210 22-212 32-188 66-198 76-152 52-138L50-84Q6-98-40-84Z'], () => {
      solid(dye.hair, 'M-38-40C-42-84-16-96 10-96 40-96 52-76 48-52L20-20-24-10Q-36-18-38-40Z', 8);
      solid(dye.skin, 'M-24-66C-24-22-8 4 14 4 36 2 47-14 48-38L55-44Q60-54 48-58L46-72Z', 8);
      ring(dye.skin, -21, -44, 8.6, 4);
      eyes(r.look, dye.skin, 11, 37, -48, 0.94, dye.hair[0], 9, true, '#4f8a4a');
      oval('#e8604a66', 2, -30, 8, 5);
      for (const [x, y] of [[-3, -34], [4, -30], [-2, -27], [44, -33]]) oval(dye.skin[1], x, y, 1.9);
      mouth(r.look, 28, -18, 0.82);
      solid(dye.hair, 'M-38-50C-40-86-14-92 8-92 34-92 50-82 50-66 38-78 26-80 14-78 20-68 8-62 0-66-8-60-18-58-20-44Q-24-30-30-26-38-34-38-50Z', 7);
      solid(dye.toque, 'M-40-84L-46-134C-74-146-66-190-34-184-22-210 22-212 32-188 66-198 76-152 52-138L50-84Q6-98-40-84Z', 13);
      curve(dye.toque[1], 5, 'M-26-104V-140M-6-108V-150M16-108V-146M36-104V-138M-34-182Q-20-180-16-166M32-186Q20-182 18-168');
      cut(dye.toque[0], 'M-42-86Q6-102 52-86L51-104Q6-120-44-104Z', 4.6);
      cut(dye.red[0], 'M-42-86Q6-102 52-86L51-92Q6-108-43-92Z');
    });
    if (!behind) pan(r, grip[0], grip[1], r.np);
    arm(r, 'near', dye.skin, 5.4, 4.6, 4.2);
    tube(dye.jacket, r.ns[0], r.ns[1], 6.6, mix(r.ns[0], r.ne[0], 0.92), mix(r.ns[1], r.ne[1], 0.92), 6.2);
    cuff(dye.jacket, r.ns, r.ne, 0.98, 4.4, 7);
    hand(dye.skin, r.nh[0], r.nh[1], r.nha, 0.98, false, 'p');
  },
  shine(r) {
    if (r.pose !== 'special1' || r.p < 0.34 || r.p > 0.72) return;
    // The pan's path, edge on.
    const y = r.hip[1] - 24;
    for (const [w, ink, a] of [[7, r.dye.red[0], 0.5], [3, '#fffdf0', 0.8]] as const) {
      g.globalAlpha = a;
      g.lineWidth = w;
      g.strokeStyle = ink;
      g.beginPath();
      g.ellipse(0, y, 66, 11, 0, r.p * 40, r.p * 40 + 4.4);
      g.stroke();
    }
    g.globalAlpha = 1;
  },
};

// Nils: mostly parka. Has waited out better storms than you.
function gaff(r: Rig, x: number, y: number, a: number) {
  if (r.pose === 'finished') return;
  at(x, y, a, 1, 1, () => stamp('gaff', [-26, -262, 84, 420], ['M-7-216H7V150H-7Z', 'M-9-206C-12-254 44-262 48-214L36-198C34-232 8-232 9-206Z'], () => {
    solid(wood, 'M-7-216H7V150H-7Z', 5);
    for (const y0 of [-60, -46, -32, 26, 40]) line(['#d8f3ff', '#e8762c'][y0 > 0 ? 1 : 0], 7, -7, y0, 7, y0 + 5);
    solid(metals.steel, 'M-9-206C-12-254 44-262 48-214L36-198C34-232 8-232 9-206Z', 6);
    solid(metals.brass, 'M-11-214H11V-186H-11Z', 5);
  }));
}
const nils: Cast = {
  build: { torso: 0.29, upper: 0.16, fore: 0.155, thigh: 0.205, shin: 0.2, sh: 0.135, hw: 0.09, ankle: 0.06, hand: 1.1 },
  stance: { hy: 0.4, nx: 0.05, ny: 0.53, np: -0.5, fx: 0.31, fy: 0.62, nfx: -0.2, ffx: 0.18 },
  low: { nx: 0.05, ny: 0.36, np: -0.7, fx: 0.34, fy: 0.42 },
  air: { nx: -0.06, ny: 0.66, np: -0.7 },
  moves: {
    // Into the hole, and up with whatever is on the end.
    special3: { stops: [
      [0, {}],
      [0.3, { hx: 0.05, hy: 0.28, lean: 0.56, turn: 0.6, nx: 0.24, ny: 0.4, np: 2.3, fx: 0.38, fy: 0.3, nod: -0.3, nfx: -0.22, nfa: 0.4, ffx: 0.24 }],
      [0.4, { hx: -0.08, hy: 0.42, lean: -0.36, turn: 0.2, nx: 0.12, ny: 0.86, np: 0.1, fx: 0.24, fy: 0.98, nod: -0.06, nfx: -0.26, ffx: 0.2, ffa: -0.4, windy: 0.24 }, snap],
      [0.68, { hx: -0.07, hy: 0.42, lean: -0.32, turn: 0.2, nx: 0.12, ny: 0.84, np: 0.2, fx: 0.24, fy: 0.96, nod: -0.06, nfx: -0.26, ffx: 0.2, ffa: -0.3 }],
      [1, {}, ease]] },
    // A breath in that takes most of the winter with it.
    super: { stops: [
      [0, { hx: -0.04, hy: 0.42, lean: -0.24, turn: -0.5, nx: -0.2, ny: 0.7, np: -0.1, fx: 0.16, fy: 0.9, nod: -0.34, windy: 0.2, sx: 1.05 }],
      [0.32, { hx: -0.07, hy: 0.42, lean: -0.36, turn: -0.6, nx: -0.24, ny: 0.68, np: -0.3, fx: 0.08, fy: 0.9, nod: -0.4, sx: 1.1 }],
      [0.4, { hx: 0.08, hy: 0.36, lean: 0.46, turn: -0.4, nx: -0.12, ny: 0.5, np: -0.7, fx: 0.4, fy: 0.68, nod: -0.4, nfx: -0.3, nfa: 0.6, ffx: 0.24, windx: -0.36 }, snap],
      [0.68, { hx: 0.07, hy: 0.36, lean: 0.42, turn: -0.4, nx: -0.12, ny: 0.5, np: -0.7, fx: 0.4, fy: 0.68, nod: -0.38, nfx: -0.3, nfa: 0.6, ffx: 0.24, windx: -0.3 }],
      [1, {}, ease]] },
    getup: rise({ nx: 0.12, ny: 0.3, np: 0.1 }, { nx: 0.2, ny: 0.42, np: 0.06 }),
    punch: { stops: [
      [0, {}],
      [0.3, { hx: -0.08, hy: 0.38, lean: -0.04, turn: -1.15, nx: -0.3, ny: 0.6, np: 1.4, fx: 0.24, fy: 0.62 }],
      [0.38, { hx: 0.05, hy: 0.38, lean: 0.3, turn: 1, nx: 0.24, ny: 0.62, np: 1.5, fx: -0.02, fy: 0.54, nod: -0.14, nfa: 0.45, ffx: 0.24, windx: -0.18 }, snap],
      [0.64, { hx: 0.05, hy: 0.38, lean: 0.28, turn: 1, nx: 0.23, ny: 0.62, np: 1.5, fx: -0.02, fy: 0.54, nod: -0.14, nfa: 0.45, ffx: 0.24 }],
      [1, {}, ease]] },
    lowpunch: { from: 'low', stops: [
      [0, {}],
      [0.3, { hx: -0.08, turn: -1.1, lean: 0.12, nx: -0.28, ny: 0.34, np: 1.4 }],
      [0.38, { hx: 0.02, turn: 1, lean: 0.48, nx: 0.22, ny: 0.34, np: 1.62, fx: 0.04, fy: 0.3, nod: -0.4 }, snap],
      [0.64, { hx: 0.02, turn: 1, lean: 0.46, nx: 0.21, ny: 0.34, np: 1.62, fx: 0.04, fy: 0.3, nod: -0.4 }],
      [1, {}, ease]] },
    sweep: { from: 'low', stops: [
      [0, {}],
      [0.3, { hx: -0.08, turn: -1.1, lean: 0.2, nx: -0.26, ny: 0.3, np: -1.2 }],
      [0.38, { hx: 0.02, hy: 0.21, turn: 1, lean: 0.6, nx: 0.24, ny: 0.15, np: 1.76, fx: 0.04, fy: 0.24, nod: -0.5 }, snap],
      [0.64, { hx: 0.02, hy: 0.21, turn: 1, lean: 0.58, nx: 0.23, ny: 0.15, np: 1.78, fx: 0.04, fy: 0.24, nod: -0.5 }],
      [1, {}, ease]] },
    airpunch: { from: 'air', stops: [
      [0, {}],
      [0.3, { lean: -0.14, turn: -1.1, nx: -0.16, ny: 0.94, np: -0.7, fx: 0.24, fy: 0.76 }],
      [0.38, { lean: 0.46, turn: 1, nx: 0.24, ny: 0.56, np: 2.0, fx: -0.06, fy: 0.7, nfx: -0.22, nfy: 0.22, ffx: 0.02, ffy: 0.28, windy: -0.16 }, snap],
      [0.7, { lean: 0.46, turn: 1, nx: 0.24, ny: 0.55, np: 2.05, fx: -0.06, fy: 0.7, nfx: -0.22, nfy: 0.22, ffx: 0.02, ffy: 0.28, windy: -0.2 }],
      [1, {}, ease]] },
    uppercut: { stops: [
      [0, LOW],
      [0.32, { ...LOW, hy: 0.24, lean: 0.4, turn: -1, nx: -0.22, ny: 0.26, np: 2.3, fx: 0.24, fy: 0.5 }],
      [0.4, { hx: 0.05, hy: 0.46, lean: -0.12, turn: 1, nx: 0.2, ny: 0.76, np: 0.42, fx: -0.02, fy: 0.5, nfx: -0.12, nfa: 0.7, ffx: 0.14, ffa: 0.3, nod: -0.36, windy: 0.24, sy: 1.02 }, snap],
      [0.64, { hx: 0.05, hy: 0.45, lean: -0.12, turn: 1, nx: 0.18, ny: 0.75, np: 0.3, fx: -0.02, fy: 0.5, nfx: -0.12, nfa: 0.6, ffx: 0.14, nod: -0.36 }],
      [1, {}, ease]] },
    // Overhead, then out: a cast.
    special1: { stops: [
      [0, {}],
      [0.3, { hx: -0.06, hy: 0.42, lean: -0.2, turn: -0.9, nx: -0.16, ny: 0.94, np: -1.25, fx: 0.02, fy: 0.9, nod: -0.1 }],
      [0.4, { hx: 0.06, hy: 0.38, lean: 0.34, turn: 0.8, nx: 0.36, ny: 0.68, np: 1.15, fx: 0.2, fy: 0.56, nod: -0.16, nfa: 0.5, ffx: 0.24, windx: -0.2 }, snap],
      [0.7, { hx: 0.0, hy: 0.38, lean: 0.14, turn: 0.4, nx: 0.28, ny: 0.66, np: 0.85, fx: 0.14, fy: 0.54, nod: -0.04, ffx: 0.24 }],
      [1, {}, ease]] },
    // Down on one knee, palm to the floor.
    special2: { stops: [
      [0, {}],
      [0.3, { hx: -0.04, hy: 0.42, lean: -0.1, fx: 0.1, fy: 1.0, nx: -0.16, ny: 0.5, np: -0.2, nod: -0.1 }],
      [0.4, { hx: 0.0, hy: 0.2, lean: 0.62, turn: -0.6, fx: 0.42, fy: 0.07, nx: -0.14, ny: 0.4, np: -0.3, nod: -0.36, nfx: -0.26, nfa: 0.7, ffx: 0.2, windy: -0.2 }, snap],
      [0.72, { hx: 0.0, hy: 0.2, lean: 0.6, turn: -0.6, fx: 0.42, fy: 0.07, nx: -0.14, ny: 0.4, np: -0.3, nod: -0.36, nfx: -0.26, nfa: 0.7, ffx: 0.2 }],
      [1, {}, ease]] },
    win: { stops: [
      [0, {}],
      [0.4, { hy: 0.43, lean: -0.05, turn: -0.6, nx: -0.12, ny: 0.62, np: 0.04, fx: 0.22, fy: 0.96, nod: -0.16, nfx: -0.13, ffx: 0.13 }, ease],
      [1, { hy: 0.43, lean: -0.05, turn: -0.6, nx: -0.12, ny: 0.62, np: 0.04, fx: 0.22, fy: 0.98, nod: -0.16, nfx: -0.13, ffx: 0.13 }]] },
  },
  dyes: [
    { parka: ['#2f7d8c', '#1a4658', '#86ccc8'], trim: ['#f08434', '#a8431f', '#ffc478'], fur: ['#f4ead8', '#b3a59c', '#ffffff'], mitt: ['#f08434', '#a8431f', '#ffc478'], pants: ['#5a5148', '#352c32', '#94866e'], skin: skins.rose, hair: ['#eef6f4', '#a3b6bc', '#ffffff'], boot: ['#8f6a44', '#553a32', '#cda06a'] },
    { parka: ['#a84a34', '#662430', '#ea8a62'], trim: ['#8fd4d8', '#3d8494', '#e0ffff'], fur: ['#cdb48e', '#84664e', '#f3e2bd'], mitt: ['#3d8494', '#214c60', '#8fd4d8'], pants: ['#4a4d5c', '#2a2a3a', '#808698'], skin: skins.olive, hair: ['#6a4434', '#3c2228', '#a87a5a'], boot: black },
  ],
  draw(r) {
    const { dye, H } = r, grip: Pt = [r.nh[0] + cos(r.nha) * 5, r.nh[1] + sin(r.nha) * 5];
    const behind = r.f.turn < -0.15 && r.pose !== 'win';
    if (behind) gaff(r, grip[0], grip[1], r.np);
    arm(r, 'far', dye.parka, 7.4, 7, 6.6);
    hand(dye.mitt, r.fh[0], r.fh[1], r.fha, 1.02, r.open || r.pose === 'special2' || r.pose === 'win', 'n');
    cuff(dim(dye.fur), r.fe, r.fh, 0.9, 5.4, 7.6);
    const snow = 'M-28-34H22L26-14Q52-12 58 8 62 27 50 27H-26Q-34 26-32 6Z';
    const pac = (q: (x: Paint) => Paint) => { solid(q(dye.boot), snow, 9); solid(q(dye.fur), 'M-34-42Q-4-50 28-42L28-24Q-4-32-32-24Z', 5); cut(INK, 'M-32 20H56L50 28H-28Z'); curve(q(dye.trim)[0], 5, 'M-20-14L14-4M14-16L-18-4'); };
    leg(r, 'far', dye.pants, 7.6, 6.6, 6);
    boot(r, 'far', 'pac', [-44, -58, 114, 92], snow, pac);
    leg(r, 'near', dye.pants, 8.2, 7.2, 6.6);
    boot(r, 'near', 'pac', [-44, -58, 114, 92], snow, pac);
    skirt(r, dye.parka, { back: 13, front: 13.5, len: H * 0.15, fb: 17, ff: 17.5, up: 6, hang: 0.4, folds: 2, hem: 4.2, trim: dye.fur[0], ragged: 0.7 });
    const body = 'M-54 14C-62-20-68-60-66-92-60-122-34-132 0-132 36-132 62-122 68-92 70-60 64-20 56 14 20 24-20 24-54 14Z';
    torso(r, 'nils', [-84, -160, 168, 198], [body], (c) => {
      solid(dye.parka, body, 14);
      curve(INK, 5, `M${c + 2}-128Q${c + 8}-60 ${c + 2} 18`);
      curve(dye.trim[0], 9, `M-70-38Q0-20 70-38`);
      curve(dye.trim[1], 3, `M-70-34Q0-16 70-34`);
      // Horn toggles on loops.
      for (const y of [-100, -72, -8]) { curve(dye.hair[0], 4.6, `M${c - 14} ${y}H${c + 20}`); solid(dye.fur, `M${c - 6} ${y - 6}H${c + 14}Q${c + 18} ${y} ${c + 14} ${y + 6}H${c - 6}Q${c - 10} ${y} ${c - 6} ${y - 6}Z`, 3, 3.6); }
    });
    head(r, 'nils', [-84, -146, 172, 178], ['M-62-54C-68-108-32-136 8-134 54-134 80-100 74-52 72-10 48 16 10 18-34 18-60-10-62-54Z'], () => {
      solid(dye.parka, 'M-62-54C-68-108-32-136 8-134 54-134 80-100 74-52 72-10 48 16 10 18-34 18-60-10-62-54Z', 13);
      curve(dye.trim[0], 6, 'M-48-24Q-60-90-10-128');
      // The ruff: a ring of tufts round the face.
      const tufts: string[] = [];
      for (let i = 0; i < 14; i++) {
        // Each tuft swells and then flicks round to a point.
        const u = (k: number, d: number) => `${(18 + cos(((i + k) / 14) * TAU) * d).toFixed(1)} ${(-53 + sin(((i + k) / 14) * TAU) * d * 1.08).toFixed(1)}`;
        tufts.push(`${i ? '' : `M${u(0, 42)}`}Q${u(0.24, 58 + (i % 2) * 5)} ${u(1.08, 54)}L${u(1, 42)}`);
      }
      solid(dye.fur, tufts.join('') + 'Z', 8, 5.4);
      oval(dye.parka[1], 19, -52, 33, 37, 5);
      solid(dye.skin, 'M-10-54C-10-82 6-84 22-84 42-84 50-74 50-56L56-46Q58-38 49-37C46-22 34-16 22-16 2-16-10-30-10-54Z', 7);
      eyes(r.look, dye.skin, 14, 38, -54, 0.84, dye.hair[0], 10);
      oval('#e8604a77', 4, -40, 7, 4.6);
      mouth(r.look, 29, -23, 0.66);
      solid(dye.hair, 'M4-30Q16-46 30-39 44-46 56-28 48-18 44-22 38-30 30-32 22-30 14-18 6-22 4-30Z', 5);
      solid(dye.skin, 'M34-54Q56-50 56-42 48-34 34-38Z', 4);
    });
    if (!behind) gaff(r, grip[0], grip[1], r.np);
    arm(r, 'near', dye.parka, 8.6, 8, 7.2);
    hand(dye.mitt, r.nh[0], r.nh[1], r.nha, 1.14, false, 'n');
    cuff(dye.fur, r.ne, r.nh, 0.9, 6, 8.6);
    cuff(dye.trim, r.ns, r.ne, 0.62, 3, 8.6);
  },
  shine(r) {
    if (r.pose !== 'super' || r.p > 0.36) return;
    // Every flake in reach, drawn in.
    for (let i = 0; i < 16; i++) {
      const u = 1 - loop(r.t * 1.6 + grain(i), 1), a = grain(i + 30) * TAU, d = 16 + u * 74;
      g.globalAlpha = 1 - u * 0.8;
      oval('#ffffff', r.neck[0] + 9 + cos(a + u * 1.6) * d, r.neck[1] - 8 + sin(a + u * 1.6) * d * 0.8, 1.4 + grain(i + 7) * 1.8);
    }
    g.globalAlpha = 1;
  },
};

// The Bellwarden: the hill got up. Its right hand is a bell.
const BELL = 'M-15-8C-36-6-47 8-49 32-51 64-53 86-64 104-72 116-83 121-83 131Q0 147 83 131C83 121 72 116 64 104 53 86 51 64 49 32 47 8 36-6 15-8Z';
function greatBell(key: string, metal: Paint, glow: string) {
  stamp(key, [-104, -44, 208, 206], [BELL, 'M-16-30H16V-4H-16Z', 'M-14 126H14V148H-14Z'], () => {
    solid(metals.iron, 'M-14 126H14V148H-14Z', 6);
    solid(metal, 'M-16-30H16V-4H-16Z', 6);
    solid(metal, BELL, 17);
    curve(metal[1], 6, 'M-49 34Q0 46 49 34M-50 46Q0 58 50 46M-66 108Q0 124 66 108');
    curve(metal[2], 4, 'M-30 12Q0 20 30 12M-49 38Q0 50 49 38');
    // Cast into it: a mountain and a sun.
    cut(metal[1], 'M-36 98L-10 66 2 78 12 70 36 98Q0 107-36 98Z');
    oval(glow, 16, 66, 7);
  });
}
const stone: Paint = ['#8f9482', '#53594f', '#cfd2b4'], mossy: Paint = ['#6d8a4a', '#3d5638', '#b4c86c'];
const warden: Cast = {
  build: { torso: 0.35, upper: 0.18, fore: 0.17, thigh: 0.165, shin: 0.16, sh: 0.2, hw: 0.115, ankle: 0.07, hand: 1.7 },
  stance: { hy: 0.35, lean: 0.12, nx: -0.24, ny: 0.45, np: 0.08, fx: 0.4, fy: 0.5, nfx: -0.24, ffx: 0.2 },
  low: { hy: 0.24, nx: -0.3, ny: 0.36, fx: 0.42, fy: 0.36, nfx: -0.27, ffx: 0.23, lean: 0.3 },
  air: { hy: 0.42, nx: -0.06, ny: 0.55, fx: 0.38, fy: 0.62 },
  moves: {
    special3: { stops: [
      [0, {}],
      [0.26, { hx: -0.06, hy: 0.38, lean: -0.18, turn: -0.1, nx: -0.4, ny: 0.62, np: 0.5, fx: 0.42, fy: 0.84, nod: 0.06, nfx: -0.14, ffx: 0.22, ffy: 0.24, ffa: -0.1 }],
      [0.33, { hx: -0.07, hy: 0.39, lean: -0.24, turn: -0.1, nx: -0.42, ny: 0.66, np: 0.6, fx: 0.42, fy: 0.9, nod: 0.06, nfx: -0.14, ffx: 0.24, ffy: 0.32, ffa: -0.1 }],
      [0.4, { hx: 0.05, hy: 0.28, lean: 0.32, turn: 0.1, nx: -0.36, ny: 0.4, np: 0.4, fx: 0.48, fy: 0.3, nod: -0.24, nfx: -0.24, ffx: 0.3, sx: 1.05, sy: 0.94, windy: -0.3 }, snap],
      [0.68, { hx: 0.05, hy: 0.29, lean: 0.3, turn: 0.1, nx: -0.35, ny: 0.4, np: 0.3, fx: 0.47, fy: 0.32, nod: -0.24, nfx: -0.24, ffx: 0.3 }],
      [1, {}, ease]] },
    super: { stops: [
      [0, { hy: 0.4, lean: -0.06, turn: -0.8, nx: -0.36, ny: 0.98, np: 0.5, fx: 0.42, fy: 0.94, nod: -0.24, nfx: -0.22, ffx: 0.2 }],
      [0.32, { hx: -0.08, hy: 0.36, lean: -0.24, turn: -0.9, nx: -0.4, ny: 0.86, np: 1.3, fx: 0.3, fy: 0.7, nod: -0.04 }],
      [0.4, { hx: 0.07, hy: 0.31, lean: 0.36, turn: 1, nx: 0.44, ny: 0.64, np: -1.1, fx: -0.16, fy: 0.5, nod: -0.24, nfx: -0.28, nfa: 0.3, ffx: 0.28, windx: -0.3 }, snap],
      [0.68, { hx: 0.06, hy: 0.31, lean: 0.32, turn: 1, nx: 0.42, ny: 0.62, np: -0.9, fx: -0.16, fy: 0.5, nod: -0.24, nfx: -0.28, nfa: 0.3, ffx: 0.28 }],
      [1, {}, ease]] },
    getup: rise({ nx: -0.26, ny: 0.3 }, { nx: -0.24, ny: 0.34 }),
    punch: { stops: [
      [0, {}],
      [0.3, { hx: -0.08, hy: 0.33, lean: -0.12, turn: -1.1, nx: -0.34, ny: 0.5, np: 0.9, fx: 0.32, fy: 0.56 }],
      [0.38, { hx: 0.05, hy: 0.32, lean: 0.36, turn: 1, nx: 0.36, ny: 0.56, np: -1.4, fx: -0.04, fy: 0.42, nod: -0.16, nfa: 0.3, ffx: 0.26 }, snap],
      [0.64, { hx: 0.05, hy: 0.32, lean: 0.34, turn: 1, nx: 0.35, ny: 0.55, np: -1.5, fx: -0.04, fy: 0.42, nod: -0.16, nfa: 0.3, ffx: 0.26 }],
      [1, {}, ease]] },
    kick: { stops: [
      [0, {}],
      [0.3, { hx: 0.0, hy: 0.37, lean: -0.2, nfx: 0.12, nfy: 0.26, ffx: 0.02 }],
      [0.38, { hx: 0.18, hy: 0.36, lean: -0.24, turn: -0.4, nfx: 0.52, nfy: 0.3, nfa: -0.9, ffx: 0.08, nx: -0.24, ny: 0.4, np: 0.5, fx: 0.3, fy: 0.6, nod: 0.2 }, snap],
      [0.64, { hx: 0.18, hy: 0.36, lean: -0.22, turn: -0.4, nfx: 0.51, nfy: 0.3, nfa: -0.9, ffx: 0.08, nx: -0.24, ny: 0.4, np: 0.4, fx: 0.3, fy: 0.6, nod: 0.2 }],
      [1, {}, ease]] },
    lowpunch: { from: 'low', stops: [
      [0, {}],
      [0.3, { hx: -0.07, turn: -1.1, lean: 0.1, nx: -0.3, ny: 0.36, np: 0.8 }],
      [0.38, { hx: 0.02, turn: 1, lean: 0.52, nx: 0.36, ny: 0.3, np: -1.5, fx: 0.0, fy: 0.3, nod: -0.4 }, snap],
      [0.64, { hx: 0.02, turn: 1, lean: 0.5, nx: 0.35, ny: 0.3, np: -1.5, fx: 0.0, fy: 0.3, nod: -0.4 }],
      [1, {}, ease]] },
    sweep: { from: 'low', stops: [
      [0, {}],
      [0.3, { hx: -0.07, turn: -1.1, lean: 0.2, nx: -0.34, ny: 0.3, np: 1.0 }],
      [0.38, { hx: 0.02, hy: 0.22, turn: 1, lean: 0.62, nx: 0.38, ny: 0.2, np: -1.62, fx: 0.02, fy: 0.26, nod: -0.5 }, snap],
      [0.64, { hx: 0.02, hy: 0.22, turn: 1, lean: 0.6, nx: 0.37, ny: 0.2, np: -1.62, fx: 0.02, fy: 0.26, nod: -0.5 }],
      [1, {}, ease]] },
    airpunch: { from: 'air', stops: [
      [0, {}],
      [0.3, { lean: -0.2, turn: -1, nx: -0.24, ny: 0.8, np: 1.4 }],
      [0.38, { lean: 0.5, turn: 1, nx: 0.34, ny: 0.42, np: -0.9, fx: 0, fy: 0.5 }, snap],
      [0.7, { lean: 0.48, turn: 1, nx: 0.33, ny: 0.41, np: -0.9, fx: 0, fy: 0.5 }],
      [1, {}, ease]] },
    uppercut: { stops: [
      [0, LOW],
      [0.3, { ...LOW, lean: 0.4, turn: -1, nx: -0.24, ny: 0.26, np: 0.6, fx: 0.3, fy: 0.4 }],
      [0.4, { hx: 0.04, hy: 0.4, lean: -0.14, turn: 1, nx: 0.26, ny: 0.92, np: -2.7, fx: -0.06, fy: 0.42, nfx: -0.16, nfa: 0.4, ffx: 0.18, nod: -0.3, sy: 1.02 }, snap],
      [0.64, { hx: 0.04, hy: 0.39, lean: -0.14, turn: 1, nx: 0.24, ny: 0.9, np: -2.6, fx: -0.06, fy: 0.42, nfx: -0.16, nfa: 0.3, ffx: 0.18, nod: -0.3 }],
      [1, {}, ease]] },
    // The bell held out, and the other fist brought down on it.
    special1: { stops: [
      [0, {}],
      [0.3, { hx: -0.06, hy: 0.36, lean: -0.16, turn: -0.3, nx: 0.22, ny: 0.72, np: -0.7, fx: -0.02, fy: 0.9, nod: -0.1 }],
      [0.4, { hx: 0.03, hy: 0.31, lean: 0.2, turn: 0.4, nx: 0.36, ny: 0.62, np: -1.3, fx: 0.3, fy: 0.54, nod: -0.1 }, snap],
      [0.7, { hx: 0.03, hy: 0.31, lean: 0.18, turn: 0.4, nx: 0.35, ny: 0.62, np: -1.3 , fx: 0.28, fy: 0.52, nod: -0.1 }],
      [1, {}, ease]] },
    special2: { stops: [
      [0, {}],
      [0.3, { hx: -0.03, hy: 0.39, lean: -0.24, turn: -0.3, nx: -0.12, ny: 1.0, np: 0.4, fx: 0.24, fy: 1.02, nod: -0.4 }],
      [0.4, { hx: 0.02, hy: 0.25, lean: 0.5, turn: 0.2, nx: 0.24, ny: 0.3, np: -0.2, fx: 0.42, fy: 0.12, nod: -0.3, nfx: -0.27, ffx: 0.23 }, snap],
      [0.7, { hx: 0.02, hy: 0.25, lean: 0.48, turn: 0.2, nx: 0.24, ny: 0.3, np: -0.2, fx: 0.42, fy: 0.12, nod: -0.3, nfx: -0.27, ffx: 0.23 }],
      [1, {}, ease]] },
    win: { stops: [
      [0, {}],
      [0.4, { hy: 0.38, lean: -0.08, turn: -0.4, nx: -0.24, ny: 0.86, np: 0.1, fx: 0.32, fy: 0.42, nod: -0.16 }, ease],
      [1, { hy: 0.38, lean: -0.08, turn: -0.4, nx: -0.24, ny: 0.88, np: -0.1, fx: 0.32, fy: 0.42, nod: -0.16 }]] },
  },
  dyes: [
    { stone, moss: mossy, bronze: metals.bronze, glow: ['#ffb52e', '#d9641c', '#fff3b0'] },
    { stone: ['#8d7f8a', '#4c4252', '#d2c2c4'], moss: ['#c9803a', '#84462a', '#f3bd6a'], bronze: ['#4f9a8a', '#25586a', '#a8e4c0'], glow: ['#7ff0dc', '#2c9c9c', '#eafff8'] },
  ],
  draw(r) {
    const { dye, H } = r;
    boulders(r, 'far');
    hand(dim(dye.stone), r.fh[0], r.fh[1], r.fha, 1.7, r.open, 'w');
    pillars(r, 'far');
    pillars(r, 'near');
    skirt(r, dye.moss, { back: 17, front: 18, len: H * 0.17, fb: 21, ff: 22, up: 5, hang: 0.45, folds: 3, ragged: 3.4 });
    const body = 'M-60 20C-88-20-118-84-116-140-112-178-74-206-14-206 60-208 116-184 122-140 126-84 92-20 64 20 24 34-24 34-60 20Z';
    torso(r, 'warden', [-150, -272, 300, 330], [body], (c) => {
      const x = c * 0.7;
      solid(dye.stone, body, 24);
      // Courses of stone, and the light that leaks between them.
      curve(dye.stone[1], 7, 'M-112-110Q-70-96-50-60M118-104Q80-92 66-58M-86-44Q-60-30-40 10M94-40Q72-26 52 8');
      curve(dye.glow[0], 5, `M${x - 48}-150L${x - 34}-118 ${x - 50}-88M${x + 52}-148L${x + 44}-120 ${x + 58}-92`);
      ring(dye.bronze, x + 2, -92, 42, 7);
      ring(dye.glow, x + 2, -92, 25, 5);
      cut(dye.glow[2], `M${x + 2}-114L${x + 9}-98 ${x + 24}-92 ${x + 9}-86 ${x + 2}-70 ${x - 5}-86 ${x - 20}-92 ${x - 5}-98Z`);
      for (let i = 0; i < 8; i++) oval(dye.bronze[1], x + 2 + cos(i * 0.785 + 0.4) * 34, -92 + sin(i * 0.785 + 0.4) * 34, 3.4);
      // Moss over the shoulders, and a sapling that took.
      solid(dye.moss, 'M-122-134C-124-184-74-214-14-212 62-214 122-190 126-134 116-118 108-140 96-134 90-112 78-136 64-140 54-120 44-146 26-150 12-134 0-152-20-150-34-128-44-146-60-142-72-114-84-138-96-136Q-108-116-122-134Z', 13);
      curve(leather[0], 7, 'M-84-206Q-88-232-80-250M-86-228L-98-242');
      solid(dye.moss, 'M-80-272Q-60-262-66-246-80-238-94-248-104-262-80-272Z', 6);
      // Rope round the middle.
      solid(['#e6c98a', '#a07a45', '#fff0c4'], 'M-72-14Q0 14 74-14L72 12Q0 40-70 12Z', 7);
      curve('#a07a45', 4, 'M-56-6L-46 14M-34 0L-24 20M-10 4L0 24M14 4L24 22M38 0L48 18M58-6L66 10');
    });
    head(r, 'warden', [-90, -140, 186, 168], ['M-58-6C-64-60-40-112 6-116 54-114 78-62 76-6 40 12-20 12-58-6Z'], () => {
      solid(dye.bronze, 'M-58-6C-64-60-40-112 6-116 54-114 78-62 76-6 40 12-20 12-58-6Z', 14);
      solid(dye.stone, 'M-34-12C-34-50-14-62 20-62 56-62 66-46 66-10 40 2-8 2-34-12Z', 9);
      solid(dye.bronze, 'M14-114L24-138 34-112 32-60 46-28 24-20 14-28 22-60Z', 6);
      const slit = r.look === 'shut' ? 2 : r.look === 'hurt' ? 4.5 : r.look === 'shout' ? 9 : 7.5;
      for (const [x, n] of [[-2, 1], [52, -1]] as const) {
        oval(INK, x, -38, 16, 12);
        oval(r.look === 'shut' ? dye.stone[1] : dye.glow[0], x, -37, 12, slit);
        if (r.look !== 'shut') oval(dye.glow[2], x + 2, -37, 6, slit * 0.5);
        cut(dye.bronze[1], n > 0 ? 'M-24-56L16-44 16-34-24-48Z' : 'M76-56L36-44 36-34 76-48Z', 4.4);
      }
      if (r.look === 'shout' || r.look === 'glad') cut(dye.glow[1], 'M4-16H50L44 0Q26 6 10 0Z', 5);
      else line(INK, 6, 8, -10, 48, -10);
      curve(dye.bronze[1], 6, 'M-54-24Q-48-86-6-108');
      solid(dye.moss, 'M-40-10Q-28 4-16-2-6 14 6 2 16 18 28 2 40 16 48 2 60 8 68-8 66 24 46 30 30 46 14 32-8 40-18 22-38 20-40-10Z', 7);
    });
    boulders(r, 'near');
    const [x, y] = r.nh;
    at(x + cos(r.nha) * 5, y + sin(r.nha) * 5, r.np + (r.pose === 'idle' ? sin(r.t * 2.3) * 0.07 : 0), 1.06, 1.06, () => greatBell('greatbell', dye.bronze, dye.glow[0]));
    hand(dye.stone, x, y, r.nha, 1.66, false, 'w');
  },
  shine(r) {
    if (r.look === 'shut') return;
    const c = cos(r.head), s = sin(r.head), k = 0.7 + sin(r.t * 2.2) * 0.15;
    for (const x of [-0.5, 13]) halo(r.dye.glow[0], r.neck[0] + x * c + 9.2 * s, r.neck[1] + x * s - 9.2 * c, 9, k);
    const f = r.H * 0.155, off = placket(r) * 0.17;
    halo(r.dye.glow[0], r.hip[0] + sin(r.body) * f + cos(r.body) * off, r.hip[1] - cos(r.body) * f + sin(r.body) * off, 22, k * 0.8);
  },
};
function boulders(r: Rig, side: Side) {
  const near = side === 'near', p = near ? r.dye.stone : dim(r.dye.stone), m = near ? r.dye.moss : dim(r.dye.moss);
  const [s, e, h] = near ? [r.ns, r.ne, r.nh] : [r.fs, r.fe, r.fh];
  tube(near ? metals.iron : dim(metals.iron), s[0], s[1], 7, e[0], e[1], 6, h[0], h[1], 6);
  tube(p, mix(s[0], e[0], 0.2), mix(s[1], e[1], 0.2), 12, mix(s[0], e[0], 0.72), mix(s[1], e[1], 0.72), 10);
  tube(p, mix(e[0], h[0], 0.2), mix(e[1], h[1], 0.2), 10.5, mix(e[0], h[0], 0.82), mix(e[1], h[1], 0.82), 12.6);
  cuff(near ? r.dye.bronze : dim(r.dye.bronze), e, h, 0.86, 6, 13);
  tube(m, s[0] - 5, s[1] - 3, 10, s[0] + 6, s[1] - 2, 10);
}
function pillars(r: Rig, side: Side) {
  const near = side === 'near', p = near ? r.dye.stone : dim(r.dye.stone);
  const [s, k, a] = near ? [r.nhip, r.nk, r.na] : [r.fhip, r.fk, r.fa];
  tube(p, s[0], s[1], 12, k[0], k[1], 10.6);
  tube(p, k[0], k[1], 10.4, a[0], a[1], 12);
  cuff(near ? r.dye.bronze : dim(r.dye.bronze), k, a, 0.6, 5, 12.4);
  boot(r, side, 'paw', [-64, -52, 164, 104], 'M-46-30H40L46-14Q80-8 86 14 88 42 72 42H-46Q-58 40-54 8Z', (q) => {
    solid(q(r.dye.stone), 'M-46-30H40L46-14Q80-8 86 14 88 42 72 42H-46Q-58 40-54 8Z', 12);
    curve(q(r.dye.stone)[1], 6, 'M50 42Q46 20 52 8M68 42Q66 24 70 14');
    curve(q(r.dye.moss)[0], 9, 'M-44-24Q-10-14 34-24');
  });
}

// ── Six places to stand ─────────────────────────────────────────────────────
// Nothing in the scenery wears a key line: ink belongs to the fighters. Scenery is cut paper in
// a handful of close tones, palest just behind the fight, so a figure always stands clear of it.
// What never moves is printed once on wide plates that slide past each other; what does move
// (crowd, lanterns, water, weather) is drawn over them every frame.
// Plate coordinates: x runs from the middle of the stage, y from the floor, down is plus.

interface View { w: number; h: number; floor: number; t: number; cheer: number; off: number; z: number }
let V: View = { w: 340, h: 700, floor: 440, t: 0, cheer: 0, off: 0, z: 2 };
const at0 = (x: number, k: number) => V.w / 2 + x - V.off * k; // screen x of plate x

interface Plate { s: HTMLCanvasElement; L: number; scale: number }
const plates = new Map<string, Plate>();
let showing = '';
function plate(key: string, k: number, top: number, foot: number, cap: number, draw: (L: number) => void) {
  const reach = (w: number) => w / 2 + max(0, STAGE_W / 2 + 46 - w / 2) * k;
  const need = max(reach(V.w), V.w / 2 + abs(V.off) * k) + 4;
  let p = plates.get(key);
  if (!p || p.L < need || p.scale < min(cap, V.z) * 0.58) {
    const L = ceil(max(need, reach(min(V.w * 1.8, 640))) / 40) * 40, scale = min(cap, step(V.z));
    const s = sheet(L * 2 * scale, (top + foot) * scale), was = g;
    pen({ g: s.getContext('2d')!, unit: 1, inking: false });
    g.lineJoin = g.lineCap = 'round';
    g.scale(scale, scale);
    g.translate(L, top);
    draw(L);
    pen({ g: was });
    plates.set(key, (p = { s, L, scale }));
  }
  g.drawImage(p.s, at0(-p.L, k), -top, p.s.width / p.scale, p.s.height / p.scale);
}
function sky(...stops: [number, string][]) {
  const w = g.createLinearGradient(0, -V.floor, 0, 0);
  for (const [k, ink] of stops) w.addColorStop(k, ink);
  g.fillStyle = w;
  g.fillRect(0, -V.floor - 2, V.w, V.floor + 4);
}
function deep(from: number, ...inks: string[]) {
  const foot = V.h - V.floor;
  if (foot <= from) return;
  g.fillStyle = wash(from, max(from + 1, foot), ...inks);
  g.fillRect(0, from, V.w, foot - from + 2);
}
const rect = (ink: Ink, x: number, y: number, w: number, h: number) => {
  g.fillStyle = ink;
  g.fillRect(x, y, w, h);
};
const poly = (ink: Ink, ...pts: number[]) => {
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.fill();
};
// Slots across a plate: the same thing at the same place whatever the width.
function along(L: number, gap: number, draw: (x: number, i: number) => void, wander = 0) {
  const n = ceil(L / gap) + 1;
  for (let i = -n; i <= n; i++) draw(i * gap + (grain(i * 3.1 + gap) - 0.5) * wander, i);
}
// Paper tooth: loose dots, denser at the bottom.
function tooth(ink: string, L: number, top: number, foot: number, n: number, seed = 0, size = 1) {
  g.fillStyle = ink;
  for (let i = 0; i < n; i++) {
    const y = mix(top, foot, sqrt(grain(i + seed))), r = (0.4 + grain(i + seed + 40) * 0.9) * size;
    g.fillRect((grain(i * 1.7 + seed + 9) * 2 - 1) * L, y, r, r);
  }
}
function ridge(ink: Ink, L: number, y: number, rise: number, gap: number, seed: number, foot = 20, snow?: string) {
  const pts: number[] = [], n = ceil(L / gap) + 1;
  for (let i = -n; i <= n; i++) pts.push(i * gap + (grain(i + seed) - 0.5) * gap * 0.6, y - rise * (i & 1 ? 0.55 + grain(i * 2.3 + seed) * 0.45 : grain(i * 1.9 + seed) * 0.32));
  poly(ink, -L - gap * 2, foot, ...pts, L + gap * 2, foot);
  if (!snow) return;
  for (let i = 2; i < pts.length - 2; i += 2) {
    if (pts[i + 1] > pts[i - 1] || pts[i + 1] > pts[i + 3]) continue;
    const [x, top] = [pts[i], pts[i + 1]], a = 0.36, lx = mix(x, pts[i - 2], a), ly = mix(top, pts[i - 1], a), rx = mix(x, pts[i + 2], a), ry = mix(top, pts[i + 3], a), d = (rx - lx) / 5;
    poly(snow, x, top, rx, ry, rx - d, ry - d * 0.5, rx - d * 2, ry + d * 0.5, lx + d * 2, ly - d * 0.2, lx + d, ly + d * 0.6, lx, ly);
  }
}
function pine(ink: string, x: number, y: number, h: number, light?: string) {
  const s = h / 100;
  g.fillStyle = ink;
  g.fillRect(x - 3 * s, y - 14 * s, 6 * s, 15 * s);
  for (let i = 0; i < 5; i++) {
    const w = (30 - i * 5) * s, b = y - (10 + i * 16) * s;
    poly(ink, x - w, b, x - w * 0.6, b - 3 * s, x - w * 0.3, b + 1 * s, x, b - 2 * s, x + w * 0.4, b + 2 * s, x + w, b - 1 * s, x + 1 * s, b - 34 * s, x - 2 * s, b - 34 * s);
    if (light) poly(light, x - w, b, x - w * 0.55, b - 3 * s, x - 3 * s, b - 27 * s);
  }
}
// The tower on the mountain: every stage can see it, the last one is it.
function farTower(ink: string, lamp: string, x: number, y: number, s: number) {
  poly(ink, x - 7 * s, y, x - 5 * s, y - 44 * s, x + 5 * s, y - 44 * s, x + 7 * s, y);
  rect(ink, x - 8 * s, y - 48 * s, 16 * s, 5 * s);
  poly(ink, x - 7 * s, y - 48 * s, x - 7 * s, y - 62 * s, x - 5 * s, y - 62 * s, x - 5 * s, y - 48 * s);
  poly(ink, x + 7 * s, y - 48 * s, x + 7 * s, y - 62 * s, x + 5 * s, y - 62 * s, x + 5 * s, y - 48 * s);
  poly(ink, x - 12 * s, y - 60 * s, x, y - 80 * s, x + 12 * s, y - 60 * s);
  halo(lamp, x, y - 54 * s, 26 * s, 0.9);
  oval(lamp, x, y - 53 * s, 3.4 * s, 4 * s);
}

// ── Festival-goers ──
interface Crowd { cloth: readonly string[]; hats: readonly number[]; tint: string; k: number; lamp?: string }
const FACES = ['#e8b48c', '#c98a5c', '#8f573a', '#f2c9a4', '#b06a48'];
function person(v: number, up: boolean, c: Crowd) {
  const top = c.cloth[v % c.cloth.length], trim = c.cloth[(v + 2) % c.cloth.length], face = FACES[v % 5], hat = c.hats[v % c.hats.length], dark = inks(top, INK, 0.3);
  const child = v % 5 === 3, s = child ? 0.76 : 0.94 + grain(v) * 0.16;
  at(0, 0, 0, s, s, () => {
    if (up) {
      for (const d of [-1, 1]) {
        line(dark, 5, d * 8, -27, d * 13, -40, d * 11, -52);
        oval(face, d * 11, -54, 3);
      }
    }
    poly(top, -11, 4, -9.5, -25, -5, -31, 5, -31, 9.5, -25, 11, 4);
    poly(dark, 3, -31, 5, -31, 9.5, -25, 11, 4, 5, 4);
    rect(trim, -4, -31, 8, 4);
    if (!up) line(dark, 4.6, -9, -24, -10, -10);
    // Behind the head first.
    const hair = ['#4a2a2a', '#d8c4a4', '#8a4426', '#2c2028', '#b8763a'][(v * 3) % 5];
    if (hat === 2) oval(hair, 0, -46, 4.4), oval(hair, 0, -39, 7.6, 7.4);
    if (hat === 4) oval(trim, 0, -38, 8, 8.6), poly(trim, -8, -38, 8, -38, 10, -28, -10, -28);
    oval(face, 0, -37, 6.6, 7);
    oval(INK, -2.2, -37, 0.95, 1.2);
    oval(INK, 3, -37, 0.95, 1.2);
    if (up) oval('#7a1626', 0.6, -33.2, 2, 1.9);
    else line('#7a3a34', 1, -1.6, -33.4, 0.6, -32.7, 2.8, -33.4);
    if (hat === 0) poly('#e6c37a', -13, -40, 0, -52, 13, -40, 0, -38), poly('#b98a48', 0, -52, 13, -40, 0, -38);
    else if (hat === 1) oval(trim, 0, -42, 7.4, 6), rect(dark, -7.4, -42, 14.8, 3), oval(PAPER, 0, -48.4, 2.6);
    else if (hat === 2) g.beginPath(), g.fillStyle = hair, g.arc(0, -38.6, 7, PI * 1.02, PI * 1.98), g.fill();
    else if (hat === 3) oval(trim, 0, -43, 8, 3.8), rect(trim, 0, -43, 10, 2.4);
    else if (hat === 4) g.beginPath(), g.fillStyle = trim, g.arc(0, -38.4, 7.4, PI, TAU), g.fill();
    else if (hat === 5) rect(dark, -6, -53, 12, 11), rect(dark, -10, -43, 20, 2.4), rect(trim, -6, -46, 12, 3);
    else g.beginPath(), g.fillStyle = hair, g.arc(0, -38.8, 7.2, PI * 0.95, PI * 2.05), g.fill();
  });
}
const people = new Map<string, HTMLCanvasElement>();
function crowd(id: string, c: Crowd, y: number, gap: number, seed: number, scale = 1) {
  const L = V.w / 2 + 30, from = floor((V.off * c.k - L) / gap), to = ceil((V.off * c.k + L) / gap), R = 2.5;
  for (let i = from; i <= to; i++) {
    const v = loop(i * 7 + floor(grain(i * 1.31 + seed) * 3), 20), beat = grain(i + seed * 2) * TAU, up = V.cheer * (0.75 + grain(i * 5) * 0.6) > 0.42;
    const key = `${id}${v}${up ? 'u' : ''}`;
    let s = people.get(key);
    if (!s) {
      s = sheet(40 * R, 70 * R);
      const was = g;
      pen({ g: s.getContext('2d')! });
      g.lineJoin = g.lineCap = 'round';
      g.scale(R, R);
      g.translate(20, 64);
      person(v, up, c);
      g.globalCompositeOperation = 'source-atop';
      rect(c.tint, -20, -64, 40, 70);
      pen({ g: was });
      if (people.size > 160) people.clear();
      people.set(key, s);
    }
    const hop = V.cheer * abs(sin(V.t * 9 + beat)) * 9 + sin(V.t * 1.7 + beat) * 0.9;
    const x = at0(i * gap + (grain(i * 7 + seed) - 0.5) * gap * 0.4, c.k);
    g.drawImage(s, x - 20 * scale, y - 64 * scale - hop, 40 * scale, 70 * scale);
    if (c.lamp && i % 4 === 0) {
      const lx = x + 13, ly = y - 46 * scale - hop + sin(V.t * 2 + beat) * 1.5;
      line('#5a3326', 1.2, lx, ly - 5, lx - 6, ly + 14);
      halo(c.lamp, lx, ly, 17, 0.8);
      oval(c.lamp, lx, ly, 3.2, 4);
    }
  }
}

// A paper lantern: ribs, caps, tassel. Lit from inside.
function lanternAt(x: number, y: number, r: number, inks3: readonly string[], sway: number, glowK = 1) {
  halo(inks3[2], x + sway * r, y + r, r * 3.4, 0.55 * glowK);
  at(x, y, -sway * 0.5, r / 10, r / 10, () => {
    rect('#4a2628', -3.4, -1.6, 6.8, 3.2);
    oval(inks3[0], 0, 11, 9.4, 9.8);
    oval(inks3[1], 0, 11.6, 6.4, 8.8);
    oval(inks3[2], 0, 12.4, 3.4, 6.6);
    rect('#4a2628', -3.4, 19.4, 6.8, 2.6);
    line(inks3[0], 1.4, 0, 22, 0.6, 30);
  });
}
const PAPERS = [['#d9452f', '#f47c3c', '#ffd98a'], ['#e08a2c', '#ffb84a', '#fff0b8'], ['#c8503c', '#f5945a', '#ffe0a0']] as const;
// Lanterns strung between posts, swinging a little out of step.
function garland(k: number, y: number, span: number, drop: number, r: number, seed: number, glowK = 1) {
  const L = V.w / 2 + span, from = floor((V.off * k - L) / span), to = ceil((V.off * k + L) / span);
  for (let i = from; i <= to; i++) {
    const x0 = at0(i * span, k), n = 5;
    g.strokeStyle = '#4a2628';
    g.lineWidth = max(0.7, r * 0.12);
    g.beginPath();
    g.moveTo(x0, y);
    g.quadraticCurveTo(x0 + span / 2, y + drop * 2, x0 + span, y);
    g.stroke();
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) / n, s = sin(V.t * 1.5 + i * 2 + j * 0.9 + seed) * 0.14 + V.cheer * sin(V.t * 8 + j) * 0.12;
      lanternAt(x0 + span * u, y + 4 * drop * u * (1 - u), r * (j % 2 ? 0.8 : 1), PAPERS[(i * 3 + j + seed + 60) % 3], s, glowK);
    }
  }
}

// ── Floors ──
// Flagstones seen at a slant: back edge at `y0`, front lip at `y1`.
function flags(L: number, y0: number, y1: number, tones: readonly string[], joint: string, gap: number) {
  rect(tones[0], -L, y0, L * 2, y1 - y0);
  const rows = [0, 0.24, 0.55, 1];
  for (let r = 0; r < 3; r++) {
    const a = mix(y0, y1, rows[r]), b = mix(y0, y1, rows[r + 1]), za = 1 + rows[r] * 0.5, zb = 1 + rows[r + 1] * 0.5;
    along(L * 1.2, gap, (x, i) => {
      const x0 = (i + (r % 2) / 2) * gap, x1 = x0 + gap;
      poly(tones[floor(grain(i * 3 + r * 17) * tones.length)], x0 * za, a, x1 * za, a, x1 * zb, b, x0 * zb, b);
      line(joint, 0.8 + r * 0.4, x0 * za, a, x0 * zb, b);
      line('#ffffff30', 0.8, x0 * za + 2, a + 1.2, x1 * za - 2, a + 1.2);
    });
    line(joint, 0.8 + r * 0.4, -L, b, L, b);
  }
}
// Coursed stone going down into the dark: big, quiet, for the thumbs to rest on.
function masonry(L: number, y0: number, foot: number, tones: readonly string[], joint: string, h: number, w: number) {
  rect(tones[0], -L, y0, L * 2, foot - y0);
  for (let r = 0, y = y0; y < foot; r++, y += h) {
    along(L, w, (x, i) => {
      const x0 = (i + (r % 2) / 2) * w, tone = tones[floor(grain(i * 3.7 + r * 11) * tones.length)];
      g.fillStyle = tone;
      g.beginPath();
      g.roundRect(x0 + 1.2, y + 1.2, w - 2.4, h - 2.4, 4);
      g.fill();
      line('#ffffff12', 1.4, x0 + 5, y + 3, x0 + w - 7, y + 3);
      line(joint, 1.4, x0 + 6, y + h - 2.4, x0 + w - 5, y + h - 2.4);
    });
  }
}
const lip = (L: number, y: number, h: number, light: string, body: string, shade: string) => {
  rect(body, -L, y, L * 2, h);
  rect(light, -L, y, L * 2, h * 0.2);
  rect(shade, -L, y + h * 0.72, L * 2, h * 0.28);
};
// The far end of the lower half always sinks to a quiet dark, whatever is down there.
const settleDown = (from: number, ink: string, k: number) => {
  const foot = V.h - V.floor;
  if (foot > from) rect(wash(from, foot, fade(ink, 0), fade(ink, k)), 0, from, V.w, foot - from + 2);
};

type Draw = () => void;
const STAGES: Record<StageId, Draw> = {
  // Dusk on the first night. Every string of lanterns in the valley.
  terrace() {
    sky([0, '#0f3442'], [0.34, '#2b6468'], [0.62, '#c77a5e'], [0.8, '#f7ab62'], [1, '#ffdf9c']);
    for (let i = 0; i < 26; i++) oval('#fff3d6', grain(i) * V.w, -V.floor + grain(i + 30) * max(64, V.floor - 300), 0.5 + grain(i + 60) * 0.8);
    const sunY = -118;
    halo('#ffe9a8', at0(40, 0.05), sunY, 190, 0.9);
    oval('#fff0bc', at0(40, 0.05), sunY, 44);
    plate('t1', 0.1, 340, 10, 2, (L) => {
      ridge('#d98a6a', L, -96, 150, 74, 5, 20, '#ffd9a6');
      farTower('#a65a54', '#fff0b0', -92, -204, 1);
      poly('#b8695c', -190, 0, -150, -120, -118, -190, -92, -212, -66, -188, -20, -110, 40, 0);
      poly('#c97b62', -150, -120, -118, -190, -92, -212, -96, -150, -128, -80);
      ridge('#b8695c', L, -40, 70, 58, 21);
    });
    // Sky lanterns, going up all evening.
    for (let i = 0; i < 9; i++) {
      const u = loop(V.t * 0.012 + grain(i) + i / 9, 1), y = -120 - u * (V.floor - 60), s = 3.4 - u * 1.6;
      const x = at0((grain(i + 4) * 2 - 1) * 190 + sin(V.t * 0.3 + i) * 12, 0.14);
      halo('#ffc76a', x, y, s * 5, 0.7 * (1 - u * 0.5));
      poly('#ffb84a', x - s, y - s * 1.3, x + s, y - s * 1.3, x + s * 0.7, y + s, x - s * 0.7, y + s);
      rect('#fff0b8', x - s * 0.5, y + s * 0.3, s, s * 0.7);
    }
    plate('t2', 0.3, 230, 10, 2.5, (L) => {
      // The village, climbing the hill in steps.
      for (const [y, tone, roof, seed, size] of [[-92, '#94545a', '#7c3f4e', 3, 0.8], [-52, '#7e4350', '#632f44', 13, 1], [-14, '#683444', '#4e243a', 29, 1.22]] as const) {
        along(L, 46 * size, (x, i) => {
          const w = (24 + grain(i + seed) * 12) * size, h = (22 + grain(i * 2 + seed) * 22) * size, top = y - h;
          if (grain(i * 5 + seed) > 0.8) return pine(roof, x, y + 4, 58 * size);
          rect(tone, x - w / 2, top, w, h + 30);
          poly(roof, x - w / 2 - 5, top + 2, x - w / 4, top - 13 * size, x + w / 4, top - 13 * size, x + w / 2 + 5, top + 2);
          rect('#ffffff18', x - w / 2 - 5, top + 1, w + 10, 1.4);
          for (let j = 0; j < 3; j++) if (grain(i * 7 + j + seed) > 0.32) rect(j % 2 ? '#ffd27a' : '#ffb95c', x - w / 2 + 4 * size + (j % 2) * w * 0.45, top + 6 * size + floor(j / 2) * 11 * size, 4.6 * size, 6.4 * size);
        }, 14);
        rect(inks(tone, roof, 0.5), -L, y, L * 2, 34);
      }
      tooth('#ffd9a614', L, -200, 0, 500, 2, 1.6);
    });
    garland(0.4, -min(330, V.floor * 0.7), 150, 17, 7, 5, 0.8);
    if (V.floor > 400) garland(0.36, -V.floor * 0.82, 120, 13, 5.4, 8, 0.7);
    plate('t3', 0.6, 250, 20, 3, (L) => {
      // Stalls under striped awnings, a great timber gate in the middle.
      rect('#5b2c3c', -L, -34, L * 2, 60);
      along(L, 176, (x0, i) => {
        const x = x0 + 88, w = 96, stripe = i % 2 ? ['#c24a38', '#f3cf96'] : ['#2f7a72', '#f3cf96'];
        rect('#3f1d30', x - w / 2, -92, 5, 96);
        rect('#3f1d30', x + w / 2 - 5, -92, 5, 96);
        rect('#4d2436', x - w / 2, -80, w, 80);
        halo('#ffb95c', x, -56, 54, 0.85);
        // Whatever they are selling.
        for (let j = 0; j < 6; j++) { const jx = x - 34 + j * 13.4; if (i % 2) oval(['#f0a24a', '#d9583a', '#ffd27a'][j % 3], jx, -38, 5, 5.6); else rect(['#f0a24a', '#e8c890', '#b9503c'][j % 3], jx - 4, -46 + (j % 2) * 3, 8, 13); }
        rect('#6d3644', x - w / 2 - 3, -33, w + 6, 36);
        rect('#8d4a4c', x - w / 2 - 3, -33, w + 6, 4);
        for (let j = 0; j < 8; j++) {
          const a = x - w / 2 - 8 + (j * (w + 16)) / 8, b = a + (w + 16) / 8;
          poly(stripe[j % 2], mix(a, x, 0.16), -112, mix(b, x, 0.16), -112, b, -84, a, -84);
          oval(stripe[j % 2], (a + b) / 2, -84, (b - a) / 2, 5);
        }
        poly('#3f1d3033', x - w / 2 - 8, -90, x + w / 2 + 8, -90, x + w / 2 + 8, -82, x - w / 2 - 8, -82);
      });
      for (const s of [-1, 1]) {
        rect('#7a2f34', s * 88 - 7, -196, 14, 200);
        rect('#a34438', s * 88 - 7, -196, 5, 200);
        rect('#3f1d30', s * 88 - 10, -10, 20, 14);
        rect('#d99a34', s * 88 - 9, -150, 18, 5);
      }
      poly('#6a2830', -134, -192, 134, -192, 126, -178, -126, -178);
      poly('#8f3a36', -134, -192, 134, -192, 132, -188, -132, -188);
      poly('#3b1c30', -160, -196, -140, -212, 140, -212, 160, -196, 128, -200, -128, -200);
      poly('#54283c', -140, -212, -20, -232, 20, -232, 140, -212);
      poly('#d99a34', -22, -178, 22, -178, 18, -154, 0, -148, -18, -154);
      at(0, -176, 0, 0.13, 0.13, () => cut('#6a2830', BELL));
      tooth('#ffd9a618', L, -230, 0, 420, 7, 1.6);
    });
    garland(0.6, -152, 176, 13, 9.4, 2);
    crowd('t', { cloth: ['#c24a38', '#2f7a72', '#e0a13e', '#7a3a52', '#e6c9a0', '#3f5a6e'], hats: [0, 2, 1, 6, 4, 3], tint: '#5b2c3c5c', k: 0.74, lamp: '#ffc76a' }, -10, 23, 3, 1.16);
    halo('#ffe3a0', V.w / 2, -70, V.w * 0.5, 0.3);
    plate('t4', 1, 40, 44, 4, (L) => {
      // A low rail, then the terrace itself.
      along(L, 60, (x) => { rect('#54283c', x - 3, -34, 6, 24); rect('#a34438', x - 3, -34, 2, 24); oval('#d99a34', x, -35, 4); });
      rect('#7a2f34', -L, -29, L * 2, 5);
      rect('#b2503c', -L, -29, L * 2, 1.6);
      flags(L, -14, 27, ['#d79a72', '#cc8c68', '#dfa67c', '#c5835f'], '#8f5548', 54);
      rect(wash(-14, 4, '#7a3f4666', '#7a3f4600'), -L, -14, L * 2, 18);
      oval('#b9745888', 0, 7, 74, 10.5);
      oval('#e2ae84', 0, 6.4, 68, 9);
      oval('#c5835f', 0, 6.4, 54, 7);
      g.save();
      g.translate(0, 2.4);
      g.scale(0.2, 0.06);
      cut('#e9bd8e', BELL);
      g.restore();
      lip(L, 27, 14, '#f3c795', '#b76f55', '#7d4448');
      tooth('#fff0c820', L, -12, 38, 500, 4, 1.2);
    });
    deep(41, '#6e3a45', '#2c1626');
    plate('t5', 1, -41, 480, 1.5, (L) => {
      masonry(L, 41, 480, ['#744049', '#6b3a45', '#7d464c', '#653642'], '#46223499', 42, 92);
      rect(wash(41, 60, '#2c132099', '#2c132000'), -L, 41, L * 2, 20);
      // Small lamps in niches, ivy over the edge.
      along(L, 184, (x) => {
        g.fillStyle = '#3d1c30';
        g.beginPath();
        g.roundRect(x - 13, 88, 26, 40, [13, 13, 3, 3]);
        g.fill();
        halo('#ffb95c', x, 112, 44, 0.75);
        oval('#ffb84a', x, 116, 4.6, 6.4);
        oval('#fff0b8', x, 118, 2.2, 3.6);
      });
      along(L, 61, (x, i) => { for (let j = 0; j < 5 + (i & 3); j++) oval(j % 2 ? '#3f6354' : '#557a5a', x + sin(j * 1.9 + i) * 6, 43 + j * 8, 5.4 - j * 0.4, 3.8); }, 40);
      tooth('#ffd9a610', L, 41, 460, 600, 6, 2);
    });
    settleDown(90, '#1f0e1c', 0.85);
  },

  // Boats in, moon up, somebody has brought fireworks.
  harbor() {
    sky([0, '#071c2b'], [0.42, '#0f3f52'], [0.74, '#2a7278'], [1, '#8ec4a8']);
    const top = -min(V.floor - 60, 330);
    for (let i = 0; i < 60; i++) oval(`#e8f6e4${i % 3 ? '99' : 'ee'}`, grain(i) * V.w, -grain(i + 30) * V.floor, 0.4 + grain(i + 60) * 0.8 * (0.8 + 0.3 * sin(V.t * 2 + i)));
    // Fireworks: three shells, turn and turn about.
    for (let i = 0; i < 3; i++) {
      const w = V.t * 0.27 + i * 0.37, n = floor(w), u = (w - n) * 1.5, seed = n * 7 + i * 13;
      if (u > 1) continue;
      const x = at0((grain(seed) * 2 - 1) * 150, 0.08), y = -190 - grain(seed + 2) * max(20, min(V.floor, 520) - 240), ink = ['#ffc83d', '#ff8a5c', '#a8f0d0', '#fff0c0'][seed % 4];
      if (u < 0.22) {
        line('#ffe9a8', 1.6, x, mix(-60, y, ease(u / 0.22)), x, mix(-60, y, ease(u / 0.22)) + 14);
        continue;
      }
      const k = (u - 0.22) / 0.78, r = 58 * (1 - pow(1 - k, 3)), fadeK = 1 - k * k;
      halo(ink, x, y, 90, 0.6 * (1 - k));
      g.globalAlpha = fadeK;
      for (let ringNo = 0; ringNo < 2; ringNo++) for (let j = 0; j < 14; j++) {
        const a = (j / 14) * TAU + ringNo * 0.22, q = r * (ringNo ? 0.58 : 1), fallY = k * k * 22;
        const px = x + cos(a) * q, py = y + sin(a) * q + fallY;
        line(ringNo ? '#fff6d8' : ink, 1.8 - k, x + cos(a) * q * 0.72, y + sin(a) * q * 0.72 + fallY * 0.6, px, py);
        oval('#fffbe8', px, py, 1.6 - k);
      }
      g.globalAlpha = 1;
    }
    const moonX = at0(-66, 0.04);
    halo('#e8f4d0', moonX, top * 0.72, 170, 0.75);
    oval('#f6f3cf', moonX, top * 0.72, 36);
    oval('#dfe3b8', moonX + 11, top * 0.72 - 8, 7);
    oval('#dfe3b8', moonX - 13, top * 0.72 + 9, 9.4);
    oval('#dfe3b8', moonX + 6, top * 0.72 + 17, 4);
    plate('h1', 0.1, 230, 6, 2, (L) => {
      for (const [x, y, w] of [[-150, -196, 90], [60, -168, 120], [190, -210, 80], [-40, -140, 100], [-260, -150, 90], [300, -160, 110]]) { oval('#4f9a94', x, y, w, 5); oval('#79b8a4', x + 10, y - 3, w * 0.6, 3.4); }
      ridge('#1d5664', L, -52, 74, 66, 12, 0);
      farTower('#16475a', '#ffe9a8', 128, -100, 0.62);
      poly('#174b5b', 70, -40, 104, -84, 128, -104, 156, -80, 200, -40);
      // Marlow's light, on its rock.
      poly('#123c4c', -240, -40, -196, -58, -150, -62, -112, -50, -84, -40);
      poly('#e9e2c4', -170, -58, -166, -106, -152, -106, -148, -58);
      rect('#b8483a', -168.6, -92, 19.2, 10);
      rect('#b8483a', -167.4, -72, 17, 10);
      rect('#123c4c', -168, -118, 18, 12);
      poly('#b8483a', -170, -118, -159, -128, -148, -118);
      rect('#fff3b8', -165, -116, 12, 8);
    });
    // Its beam, sweeping.
    const bx = at0(-159, 0.1), sweep = sin(V.t * 0.42);
    g.save();
    g.globalAlpha = 0.2 + 0.2 * abs(sweep);
    g.fillStyle = '#fff3b8';
    g.beginPath();
    g.moveTo(bx, -112);
    g.lineTo(bx + sweep * 900, -215);
    g.lineTo(bx + sweep * 900, -9);
    g.fill();
    g.restore();
    halo('#fff3b8', bx, -112, 26, 1);
    // The bay, and the moon laid across it.
    rect(wash(-46, 0, '#5aa89c', '#1c5a6a'), 0, -46, V.w, 50);
    for (let i = 0; i < 26; i++) {
      const u = i / 26, y = -45 + u * u * 40, w = (6 + u * 34) * (0.5 + 0.5 * grain(i)) * (0.8 + 0.3 * sin(V.t * 2.4 + i * 2));
      rect('#e8f4d0b0', moonX - w + sin(V.t * 1.1 + i * 1.3) * (4 + u * 12), y, w * 1.6, 0.8 + u * 1.6);
    }
    // Boats, riding.
    for (const [x, s, hull, seed] of [[-210, 0.86, '#8f3a36', 1], [-64, 0.66, '#2c5a50', 2], [96, 0.74, '#a5652e', 3], [236, 0.92, '#2f4a6a', 4]] as const) {
      const bob = sin(V.t * 1.1 + seed * 2), bxx = at0(x, 0.36);
      at(bxx, -26 + bob * 1.8, bob * 0.022, s, s, () => {
        line('#0f3040', 3.4, 0, -14, 0, -108);
        line('#0f3040', 1.4, 0, -106, 46, -18);
        line('#0f3040', 1.4, 0, -106, -48, -16);
        poly('#d8c69a', 3, -98, 34, -36, 3, -32);
        poly('#b09a76', 3, -60, 34, -36, 3, -32);
        poly('#c25a3a', 0, -108, 16, -104 + sin(V.t * 5 + seed) * 2, 0, -99);
        for (let j = 1; j < 6; j++) for (const d of [-1, 1]) { const u = j / 6, q = ['#ffc83d', '#ff8a5c', '#fff0c0'][(j + seed) % 3]; halo(q, d * 47 * u, -106 + 89 * u, 9, 0.8); oval(q, d * 47 * u, -106 + 89 * u, 2.2); }
        poly(hull, -52, -18, 54, -20, 42, 6, -40, 6);
        poly('#00000030', -46, -4, 48, -5, 42, 6, -40, 6);
        rect('#ffffff30', -51, -18, 104, 2.4);
        rect('#e4d3a4', -26, -34, 24, 16);
        rect('#ffcf6a', -22, -30, 6, 6);
        rect('#ffcf6a', -12, -30, 6, 6);
        g.globalAlpha = 0.35;
        poly(hull, -40, 8, 42, 8, 34, 22, -30, 22);
        g.globalAlpha = 1;
      });
    }
    plate('h2', 0.66, 210, 16, 3, (L) => {
      // Net posts, crates, barrels and a crane: the working end of the quay.
      along(L, 210, (x0, i) => {
        const x = x0 + 100, d = i % 2 ? -1 : 1;
        rect('#0d3040', x - 5, -170, 10, 176);
        rect('#2b6470', x - 5, -170, 3, 176);
        poly('#0d3040', x - 4, -168, x + d * 74, -196, x + d * 74, -190, x, -156);
        poly('#0d3040', x, -120, x + d * 40, -182, x + d * 46, -182, x + d * 5, -112);
        line('#0d3040', 1.6, x + d * 70, -192, x + d * 70, -138);
        oval('#0d3040', x + d * 70, -134, 4, 5);
        for (let j = 0; j < 7; j++) line('#3f7f82', 0.9, x - d * 4, -112 + j * 4, x - d * 70, -44 + j * 6);
        for (let j = 0; j < 8; j++) line('#3f7f82', 0.9, x - d * (4 + j * 9), -112 + j * 9, x - d * (6 + j * 9), -76 + j * 9.4);
        for (const [bx0, by, w, h, tone] of [[34, -30, 30, 30, '#7a5636'], [66, -26, 26, 26, '#8d6840'], [44, -56, 26, 26, '#94703f'], [-54, -34, 22, 34, '#6b4a34'], [-80, -28, 20, 28, '#5f4232']] as const) {
          const cx = x + d * bx0;
          rect(tone, cx - w / 2, by, w, h);
          rect('#ffffff1c', cx - w / 2, by, w, 3);
          rect('#0d304066', cx + w / 2 - 5, by, 5, h);
          line('#0d304077', 1.8, cx - w / 2, by + h * 0.34, cx + w / 2, by + h * 0.34);
          line('#0d304077', 1.8, cx - w / 2, by + h * 0.7, cx + w / 2, by + h * 0.7);
        }
      });
    });
    garland(0.66, -150, 105, 15, 8, 4, 1);
    if (V.floor > 360) garland(0.5, -232, 130, 15, 6.4, 7, 0.9);
    crowd('h', { cloth: ['#c8583c', '#2f6f7e', '#e0b04a', '#e4d3a4', '#3c5a4e', '#8f3a36'], hats: [3, 1, 4, 2, 6, 5], tint: '#0f3f5278', k: 0.76, lamp: '#ffd27a' }, -8, 27, 12, 1.14);
    halo('#bfe8d0', V.w / 2, -66, V.w * 0.5, 0.26);
    plate('h3', 1, 44, 40, 4, (L) => {
      along(L, 98, (x) => { rect('#1c3a42', x - 5, -36, 10, 26); rect('#4f7f80', x - 5, -36, 3, 26); oval('#3f6a6e', x, -36, 6.4, 2.6); });
      for (let i = -9; i < 9; i++) { g.lineWidth = 3; g.strokeStyle = '#c9a86a'; g.beginPath(); g.moveTo(i * 98 + 2, -30); g.quadraticCurveTo(i * 98 + 49, -16, (i + 1) * 98 - 2, -30); g.stroke(); }
      // Wet boards.
      rect('#5e6a5e', -L, -13, L * 2, 38);
      along(L * 1.3, 25, (x, i) => {
        const a = i * 25;
        poly(['#66746a', '#59675f', '#6f7c6e', '#526058'][floor(grain(i * 3) * 4)], a, -13, a + 24.2, -13, (a + 24.2) * 1.12, 25, a * 1.12, 25);
        poly('#bfe8d026', a + 3, -13, a + 9, -13, (a + 9) * 1.12, 25, (a + 3) * 1.12, 25);
        for (const y of [-7, 17]) oval('#21343a', (a + 12) * (1 + ((y + 13) / 38) * 0.12), y, 1.3, 0.9);
        line('#2a3f42', 1.1, a, -13, a * 1.12, 25);
      });
      rect(wash(-13, 8, '#0f304099', '#0f304000'), -L, -13, L * 2, 21);
      for (let i = 0; i < 9; i++) { const x = (grain(i + 3) * 2 - 1) * L; oval('#9fd8c84a', x, 2 + grain(i) * 16, 22 + grain(i + 5) * 16, 2.4); }
      lip(L, 25, 13, '#a8b89a', '#4a5a54', '#23363c');
      along(L, 98, (x) => { oval('#1c2f36', x + 40, 31.5, 2.6); });
    });
    deep(38, '#134556', '#071c2b');
    plate('h4', 1, -30, 130, 2, (L) => {
      along(L, 98, (x) => {
        rect('#223a3e', x - 9, 38, 18, 92);
        rect('#4a6a64', x - 9, 38, 5, 92);
        for (let j = 0; j < 4; j++) oval('#5f8a72', x - 4 + j * 3, 82 + (j % 2) * 5, 3, 2);
      });
      // Below the waterline they go soft, and then they go.
      g.globalCompositeOperation = 'destination-out';
      rect(wash(78, 128, '#00000000', '#000000'), -L, 78, L * 2, 60);
      g.globalCompositeOperation = 'source-over';
      rect(wash(38, 70, '#06182299', '#06182200'), -L, 38, L * 2, 32);
    });
    // Water round the piles, all the way down.
    for (let r = 0; r < 12; r++) {
      const y = 92 + r * (14 + r * 3), k = 1 + r * 0.05;
      if (y > V.h - V.floor) break;
      if (r === 0) rect('#17566633', 0, y - 6, V.w, 400);
      for (let i = -6; i <= 6; i++) {
        const w = 26 + grain(i + r * 9) * 34 + r * 3, x = at0(i * 74 + grain(i * 3 + r) * 60 + sin(V.t * 0.7 + r * 1.4 + i) * 7, k), warm = (i + r * 2) % 5 === 0;
        g.globalAlpha = 0.34 - r * 0.02;
        oval(warm ? '#ffcf7a' : '#7fc4b4', x, y + sin(V.t + i) * 1.2, w * (warm ? 0.5 : 1), 1.3 + r * 0.16);
        g.globalAlpha = 1;
      }
    }
    settleDown(120, '#051420', 0.75);
  },

  // The bells are cast here. It is never cold and never quiet.
  forge() {
    sky([0, '#1b0f18'], [0.5, '#3a1a20'], [0.85, '#7a2c20'], [1, '#c4552a']);
    plate('f1', 0.18, 880, 10, 1.75, (L) => {
      // The hall: brick, high windows with the last of the evening in them.
      rect(wash(-880, 0, '#1b0f18', '#2c151c', '#4a2020', '#7a3626'), -L, -880, L * 2, 890);
      for (let r = 0; r < 74; r++) along(L, 26, (x, i) => { const q = grain(i * 3.3 + r * 7.7); if (q > 0.52) rect(q > 0.8 ? '#ffb07a14' : '#00000024', (i + (r % 2) / 2) * 26 + 1, -880 + r * 12 + 1, 24, 10); });
      along(L, 132, (x) => {
        for (const y of [-300, -520, -740]) {
          g.fillStyle = '#2c6670';
          g.beginPath();
          g.roundRect(x + 40, y, 48, 92, [24, 24, 2, 2]);
          g.fill();
          poly('#4f94908a', x + 42, y + 90, x + 86, y + 20, x + 86, y + 60, x + 60, y + 90);
          for (const d of [15, 31]) rect('#241218', x + 40 + d, y, 3, 92);
          for (const d of [30, 60]) rect('#241218', x + 40, y + d, 48, 3);
          rect('#4a2424', x + 34, y + 92, 60, 7);
        }
        rect('#26121a', x - 13, -880, 26, 900);
        rect('#4a2222', x - 13, -880, 5, 900);
      });
      for (const y of [-196, -420, -640]) { rect('#200f16', -L, y, L * 2, 15); rect('#54281f', -L, y, L * 2, 3.4); along(L, 33, (x) => oval('#6e3622', x, y + 9, 1.8)); }
    });
    // Light through the glass, slanting in.
    for (let i = -2; i <= 2; i++) {
      const x = at0(i * 132 + 64, 0.18);
      g.globalAlpha = 0.1;
      poly('#7fc4b4', x - 22, -300, x + 22, -300, x + 104, -20, x + 20, -20);
      g.globalAlpha = 1;
    }
    // Gears, in mesh, unhurried.
    for (const [x, y, r, teeth, dir, tone] of [[-150, -176, 46, 14, 1, '#4a2622'], [-82, -218, 30, 9, -1.56, '#5a2e24'], [178, -204, 52, 16, -1, '#4a2622'], [112, -254, 26, 8, 2, '#5a2e24']] as const) {
      at(at0(x, 0.3), y, V.t * 0.28 * dir, r, r, () => {
        const q = P(cog(teeth));
        g.fillStyle = tone;
        g.fill(q);
        oval('#ffa04a26', 0, 0, 0.72);
        oval('#1f0f16', 0, 0, 0.56);
        for (let j = 0; j < 4; j++) at(0, 0, (j * PI) / 4, 1, 1, () => rect(tone, -0.08, -0.62, 0.16, 1.24));
        oval(tone, 0, 0, 0.24);
        oval('#1f0f16', 0, 0, 0.1);
      });
    }
    plate('f2', 0.42, 230, 12, 2.5, (L) => {
      // The furnace: a mouth in a wall of iron.
      poly('#2a141a', -112, 6, -104, -150, -62, -196, 62, -196, 104, -150, 112, 6);
      poly('#472022', -104, -150, -62, -196, 62, -196, 104, -150, 96, -148, 58, -186, -58, -186, -96, -148);
      rect('#2a141a', -30, -232, 60, 40);
      rect('#4c2422', -30, -232, 10, 40);
      for (const y of [-160, -116, -20]) along(100, 25, (x) => { if (abs(x) < 98) oval('#7a3a24', x, y, 2.4); });
      g.fillStyle = '#57261e';
      g.beginPath();
      g.arc(0, -52, 70, PI, 0);
      g.lineTo(70, 4);
      g.lineTo(-70, 4);
      g.fill();
      along(L, 236, (x0, i) => {
        // Bells waiting to be hung, and the moulds they came out of.
        const x = x0 + 118 + (i < 0 ? 0 : 0);
        rect('#26121a', x - 58, -128, 116, 8);
        rect('#5a2a20', x - 58, -128, 116, 2.4);
        rect('#26121a', x - 56, -128, 7, 134);
        rect('#26121a', x + 49, -128, 7, 134);
        for (const [dx, s] of [[-28, 0.3], [6, 0.36], [36, 0.24]]) at(x + dx, -112, 0, s, s, () => { cut('#8a4a26', BELL); cut('#c97a36', 'M-20-8C-22 6-34 14-42 40-50 70-52 110-74 132H-50C-34 100-30 40-10-8Z'); });
      });
    });
    const roar = 0.85 + sin(V.t * 7) * 0.05 + sin(V.t * 12.7) * 0.05, fx0 = at0(0, 0.42);
    g.fillStyle = wash(-120, 4, '#d9501c', '#ff9a2e', '#ffe28a');
    g.beginPath();
    g.arc(fx0, -50, 58, PI, 0);
    g.lineTo(fx0 + 58, 4);
    g.lineTo(fx0 - 58, 4);
    g.fill();
    for (let i = 0; i < 9; i++) {
      const w = i * 1.9 + floor(V.t * 9 + i) * 0.7, h = 40 + grain(floor(V.t * 8 + i * 3) + i) * 46, x = fx0 - 46 + i * 11.5;
      poly(i % 2 ? '#ffd35a' : '#ff7a2b', x - 10, 0, x - 5 + sin(w) * 4, -h * 0.6, x + sin(w) * 6, -h, x + 7, -h * 0.5, x + 10, 0);
    }
    for (let i = 0; i < 6; i++) { const x = fx0 - 34 + i * 13.6, h = 20 + grain(floor(V.t * 10 + i * 5)) * 22; poly('#fff3c0', x - 6, 0, x, -h, x + 6, 0); }
    halo('#ff9a3c', fx0, -44, 190 * roar, 0.75);
    // A ladle on a chain, pouring into the channel.
    const lx = at0(150, 0.5), tip = 0.32 + sin(V.t * 0.6) * 0.05;
    line('#1f0f16', 3, lx, -V.floor, lx, -158);
    at(lx, -140, tip, 1, 1, () => { line('#1f0f16', 3, -26, -18, 0, -44, 26, -18); poly('#5a2f2a', -26, -20, 26, -20, 19, 18, -19, 18); poly('#8a4a34', -26, -20, -14, -20, -10, 18, -19, 18); poly('#ff9a3c', 12, -20, 26, -20, 19, 18, 14, 18); rect('#a5602f', -29, -23, 58, 6); oval('#ffd98a', 4, -23, 20, 2.6); });
    g.globalAlpha = 0.95;
    poly('#ffb84a', lx + 24, -150, lx + 31, -146, lx + 30 + sin(V.t * 9), -14, lx + 22, -14);
    poly('#fff3c0', lx + 26, -148, lx + 29, -146, lx + 27.5, -14, lx + 24.5, -14);
    g.globalAlpha = 1;
    halo('#ffb84a', lx + 26, -20, 54 * roar, 0.8);
    // Chains, swinging from nowhere in particular.
    for (const [x, len] of [[-196, 210], [-108, 150], [70, 172], [240, 230]]) {
      const cx = at0(x, 0.55), a = sin(V.t * 0.8 + x) * 0.035, end = -len + 40;
      for (let y = -V.floor; y < end; y += 7) oval('#22101a', cx + (y + V.floor) * a, y, y % 2 ? 2.4 : 1.6, 4);
      curve0('#22101a', 4, cx + (end + V.floor) * a, end, 9);
    }
    crowd('f', { cloth: ['#7a4a2c', '#a5512c', '#5a4a48', '#c98a3c', '#6a3630', '#8a7a62'], hats: [3, 6, 4, 2, 1, 6], tint: '#4a1c1a70', k: 0.74 }, -10, 30, 21, 1.16);
    rect(wash(-200, -8, '#ff9a4a00', '#ff9c4c6e', '#ffb06866'), 0, -200, V.w, 192);
    halo('#ffd08a', V.w / 2, -66, V.w * 0.5, 0.4);
    plate('f3', 1, 44, 44, 4, (L) => {
      along(L, 74, (x) => { rect('#2a141a', x - 3.4, -38, 6.8, 28); rect('#8a4426', x - 3.4, -38, 2, 28); });
      for (const y of [-36, -24]) { rect('#2a141a', -L, y, L * 2, 4); rect('#a5562c', -L, y, L * 2, 1.4); }
      // Chequer plate, and a grating with the fire under it.
      rect('#5f4a48', -L, -14, L * 2, 41);
      along(L * 1.2, 66, (x, i) => {
        const a = i * 66;
        if (i % 3 === 0) {
          poly('#ff8a2e', a, -14, a + 64, -14, (a + 64) * 1.1, 27, a * 1.1, 27);
          poly('#ffd35a', a + 8, -4, a + 56, -4, (a + 58) * 1.08, 18, (a + 6) * 1.08, 18);
          for (let j = 0; j < 9; j++) line('#33191c', 3, a + j * 8, -14, (a + j * 8) * 1.1, 27);
          for (const y of [-6, 6, 19]) line('#33191c', 2.6, a * 1.1, y, (a + 64) * 1.1, y);
        } else {
          poly(i % 2 ? '#6b5450' : '#614b49', a, -14, a + 65, -14, (a + 65) * 1.1, 27, a * 1.1, 27);
          for (let r = 0; r < 4; r++) for (let j = 0; j < 5; j++) line('#8a6d62', 1.3, (a + 10 + j * 12) * (1 + r * 0.025) - 2, -8 + r * 9 + (j % 2) * 2, (a + 10 + j * 12) * (1 + r * 0.025) + 3, -10 + r * 9 + (j % 2) * 2);
          for (const [dx, y] of [[4, -11], [61, -11], [4, 23], [61, 23]]) oval('#3a2426', (a + dx) * (1 + ((y + 14) / 41) * 0.1), y, 1.7, 1.2);
        }
        line('#2a1418', 1.4, a, -14, a * 1.1, 27);
      });
      rect(wash(-14, 8, '#2a0f1488', '#2a0f1400'), -L, -14, L * 2, 22);
      lip(L, 27, 14, '#c98a5c', '#4c3336', '#24121a');
      along(L, 22, (x) => { oval('#24121a', x, 34.5, 2.2); oval('#a5704c', x - 0.5, 33.9, 1.1); });
    });
    deep(41, '#3a1a1e', '#170b14');
    plate('f4', 1, -41, 480, 1.5, (L) => {
      masonry(L, 41, 480, ['#42201f', '#3a1c1e', '#4b2521', '#361a1d'], '#20101899', 22, 58);
      along(L, 176, (x) => {
        // Fire holes, banked for the night.
        g.fillStyle = '#26121a';
        g.beginPath();
        g.arc(x + 40, 118, 34, PI, 0);
        g.lineTo(x + 74, 142);
        g.lineTo(x + 6, 142);
        g.fill();
        halo('#ff7a2b', x + 40, 136, 60, 0.7);
        for (let j = 0; j < 8; j++) oval(j % 3 ? '#c4461e' : '#ff9a3c', x + 14 + j * 7.4, 138 - (j % 2) * 4, 5.4, 4);
        rect('#4b2521', x + 2, 142, 76, 6);
      });
      rect(wash(41, 66, '#14080fbb', '#14080f00'), -L, 41, L * 2, 25);
    });
    settleDown(110, '#12080f', 0.85);
    // Sparks on the updraught.
    for (let i = 0; i < 34; i++) {
      const u = loop(V.t * (0.14 + grain(i) * 0.2) + grain(i + 50), 1), x = at0((grain(i + 9) * 2 - 1) * 260 + sin(u * 9 + i) * 14, 0.7), y = 20 - u * min(V.floor, 420) * (0.5 + grain(i + 3) * 0.6);
      g.globalAlpha = (1 - u) * 0.95;
      oval(i % 3 ? '#ffb84a' : '#fff0b0', x, y, 1.5 - u * 0.7 + (i % 7 === 0 ? 0.7 : 0));
      g.globalAlpha = 1;
    }
  },

  // Late summer, late afternoon, everything humming.
  orchard() {
    sky([0, '#4fa3a4'], [0.45, '#9fd4bc'], [0.78, '#ffeab0'], [1, '#fff3c8']);
    const sx = at0(-120, 0.04), sy = -min(V.floor * 0.62, 260);
    halo('#fffbe0', sx, sy, 210, 0.95);
    oval('#fffdf0', sx, sy, 30);
    plate('o1', 0.1, 420, 10, 2, (L) => {
      for (const [x, y, s] of [[-190, -350, 1], [70, -300, 1.2], [210, -390, 0.9], [-60, -400, 0.7], [320, -300, 1]]) for (const [dx, dy, r] of [[-34, 4, 15], [-14, -5, 21], [12, -9, 24], [36, 2, 16]]) { oval('#fff3d0', x + dx * s, y + dy * s, r * s * 1.2, r * s * 0.7); }
      ridge('#8cc0a4', L, -104, 110, 84, 31, 20, '#f4f6d8');
      farTower('#6fa88e', '#fff6c8', 96, -178, 0.9);
      poly('#7fb698', 20, -60, 62, -140, 96, -184, 128, -146, 180, -60);
      g.fillStyle = '#a9cf8c';
      g.beginPath();
      g.moveTo(-L, 10);
      for (let x = -L; x <= L; x += 20) g.lineTo(x, -72 - sin(x * 0.018) * 16 - sin(x * 0.041 + 2) * 6);
      g.lineTo(L, 10);
      g.fill();
      // Rows of trees, too far off to count.
      for (let r = 0; r < 4; r++) along(L, 17 + r * 3, (x, i) => { const y = -66 + r * 13 - sin(x * 0.018) * 14; oval('#86b773', x + r * 6, y, 6 + r, 5.4 + r); oval('#b9d98c', x + r * 6 - 1.6, y - 1.8, 3.6 + r * 0.6, 2.8 + r * 0.5); });
    });
    plate('o2', 0.34, 300, 10, 2.5, (L) => {
      g.fillStyle = '#8fbf68';
      g.beginPath();
      g.moveTo(-L, 20);
      for (let x = -L; x <= L; x += 16) g.lineTo(x, -36 - sin(x * 0.02 + 1) * 8);
      g.lineTo(L, 20);
      g.fill();
      along(L, 98, (x, i) => {
        const y = -34 - sin(x * 0.02 + 1) * 8, s = 0.85 + grain(i) * 0.3;
        poly('#8a6a44', x - 6 * s, y + 6, x - 3 * s, y - 40 * s, x + 4 * s, y - 40 * s, x + 7 * s, y + 6);
        for (const [dx, dy, r, tone] of [[-24, -58, 23, '#5f9a56'], [22, -60, 24, '#5f9a56'], [0, -82, 28, '#6da85c'], [-10, -66, 25, '#7db863'], [-14, -90, 15, '#a8d472'], [14, -74, 12, '#8cc468']] as const) oval(tone, x + dx * s, y + dy * s, r * s, r * s * 0.86);
        for (let j = 0; j < 9; j++) oval(j % 3 ? '#e2583c' : '#ffb84a', x + (grain(i * 9 + j) - 0.5) * 70 * s, y - (48 + grain(i * 5 + j * 2) * 46) * s, 2.8 * s);
      }, 22);
    });
    // Sun between the branches.
    g.globalAlpha = 0.16;
    for (let i = 0; i < 5; i++) { const a = 0.35 + i * 0.24 + sin(V.t * 0.2 + i) * 0.03, w = 0.05; poly('#fffbe0', sx, sy, sx + cos(a - w) * 560, sy + sin(a - w) * 560, sx + cos(a + w) * 560, sy + sin(a + w) * 560); }
    g.globalAlpha = 1;
    plate('o3', 0.62, 200, 14, 3, (L) => {
      rect('#6fa552', -L, -22, L * 2, 40);
      // Skeps on their benches, and a hedge behind.
      along(L, 22, (x, i) => { oval(i % 2 ? '#7fb25a' : '#74a955', x, -26 - grain(i) * 10, 17, 14); oval('#a5cf6a', x - 4, -31 - grain(i) * 10, 8, 5); }, 8);
      along(L, 168, (x0) => {
        const x = x0 + 84;
        for (const [dx, s] of [[-32, 1], [30, 1.16]]) {
          const cx = x + dx;
          at(cx, -36, 0, s, s, () => {
            const dome = 'M-25 0C-28-34-16-56 0-57 16-56 28-34 25 0Z';
            cut('#e2b257', dome);
            g.save();
            g.clip(P(dome));
            for (let j = 0; j < 8; j++) curve(j % 2 ? '#f4d07c' : '#c48f3c', 2.6, `M-30${-j * 7 - 1}Q0${-j * 7 + 6} 30${-j * 7 - 1}`);
            cut('#8a5a2a55', 'M8 4C18-20 16-44 6-60H40V4Z');
            cut('#fff0b055', 'M-20-4C-22-30-14-46-4-52-12-36-14-20-13-4Z');
            g.restore();
            oval('#5a3420', -1, -7, 5.6, 5.4);
          });
        }
        rect('#9a6a3c', x - 68, -36, 136, 7);
        rect('#d9a45c', x - 68, -36, 136, 2);
        for (const d of [-60, 54]) rect('#80542f', x + d, -30, 7, 34);
      });
    });
    crowd('o', { cloth: ['#e0704a', '#f0c25a', '#5f9a8c', '#fff0d0', '#c94f5a', '#8aa04a'], hats: [0, 0, 4, 2, 6, 0], tint: '#8fbf684c', k: 0.75 }, -10, 28, 31, 1.14);
    halo('#fffbe0', V.w / 2, -70, V.w * 0.52, 0.42);
    plate('o4', 1, 60, 60, 4, (L) => {
      // Fence, meadow, a worn path along the front.
      along(L, 46, (x, i) => { poly('#d8b684', x - 4, -8, x - 4, -40, x, -45, x + 4, -40, x + 4, -8); rect('#fff0cc', x - 4, -40, 2, 32); });
      rect('#c9a472', -L, -32, L * 2, 4.4);
      rect('#f0d8ac', -L, -32, L * 2, 1.4);
      rect('#c9a472', -L, -20, L * 2, 4.4);
      rect(wash(-14, 28, '#7fb552', '#a5cc5e', '#8dbb50'), -L, -14, L * 2, 42);
      for (let i = 0; i < 9; i++) oval('#d8c77a', (i - 4) * 96, 9 + sin(i * 2) * 2, 62, 8.4);
      for (let i = 0; i < 9; i++) oval('#e6d68c', (i - 4) * 96 - 8, 7.4 + sin(i * 2) * 2, 50, 5.4);
      along(L, 5, (x, i) => { const h = 5 + grain(i) * 6; poly(i % 3 ? '#6ba048' : '#8dc058', x - 1.6, -10, x + (grain(i + 5) - 0.5) * 5, -10 - h, x + 1.6, -10); }, 4);
      along(L, 29, (x, i) => { const y = [-9, 22, 20][i & 1 ? 0 : 1 + (i % 2)] ?? 21, ink = ['#fff6dc', '#ffcf4a', '#f07a5a'][abs(i) % 3]; for (let j = 0; j < 5; j++) oval(ink, x + cos(j * 1.257) * 2.3, y + sin(j * 1.257) * 1.8, 1.6, 1.3); oval('#d98a2e', x, y, 1.2); }, 20);
      // Turf over the front edge.
      along(L, 6, (x, i) => { const h = 6 + grain(i * 3) * 9; poly(i % 2 ? '#79ab47' : '#699a40', x - 4, 24, x + 4, 24, x + (grain(i) - 0.5) * 4, 27 + h); });
      rect('#9fca5c', -L, 22, L * 2, 3);
    });
    deep(26, '#7a5232', '#3a2420');
    g.save();
    plate('o5', 1, -24, 500, 1.5, (L) => {
      rect(wash(24, 500, '#80562f', '#5f3c2a', '#452a26', '#38211f'), -L, 24, L * 2, 480);
      for (let i = 0; i < 60; i++) { const x = (grain(i) * 2 - 1) * L, y = 40 + grain(i + 70) * 420, r = 3 + grain(i + 20) * 7; oval('#9a7048', x, y, r, r * 0.66); oval('#c09a68', x - r * 0.2, y - r * 0.2, r * 0.5, r * 0.26); }
      // Roots, and wild comb in the hollows between them.
      along(L, 118, (x, i) => { for (const d of [-1, 1, 0.3]) { g.strokeStyle = '#9a7048'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 22); g.bezierCurveTo(x + d * 8, 60, x + d * 40, 70, x + d * 34, 120 + grain(i) * 50); g.stroke(); } });
      along(L, 236, (x) => {
        const cx = x + 60, cy = 160;
        oval('#2f1a1a', cx, cy, 62, 40);
        for (let r = -2; r <= 2; r++) for (let q = -4; q <= 4; q++) {
          const hx = cx + (q + (r & 1) / 2) * 13, hy = cy + r * 11.4;
          if (((hx - cx) / 54) ** 2 + ((hy - cy) / 32) ** 2 > 1) continue;
          hex(['#c98a2e', '#b0741f', '#e0a63e'][abs(q * 3 + r) % 3], hx, hy, 6.6);
          hex(['#e8b04a', '#d1902e', '#ffcf6a'][abs(q * 3 + r) % 3], hx - 0.8, hy - 0.8, 4);
        }
      });
      tooth('#ffe0a014', L, 30, 480, 500, 3, 2);
      rect(wash(24, 52, '#2f1a1a99', '#2f1a1a00'), -L, 24, L * 2, 28);
    });
    g.restore();
    plate('o4b', 1, -18, 46, 4, (L) => { rect('#9fca5c', -L, 22, L * 2, 3); along(L, 6, (x, i) => { const h = 6 + grain(i * 3) * 9; poly(i % 2 ? '#79ab47' : '#699a40', x - 4, 24, x + 4, 24, x + (grain(i) - 0.5) * 4, 27 + h); }); });
    settleDown(110, '#241414', 0.72);
    // A bough overhead, nearer than everything.
    if (V.floor > 215) {
      const y0 = -V.floor + clamp((V.floor - 260) * 0.16, 0, 46);
      rect('#578f4a', 0, -V.floor - 2, V.w, y0 + V.floor + 4);
      at(0, y0 + sin(V.t * 0.5) * 1.5, 0, 1, 1, () => plateAt('o6', 0.86, 130, (L) => {
        g.strokeStyle = '#5f4430';
        g.lineWidth = 13;
        g.beginPath();
        g.moveTo(-L, 10);
        g.bezierCurveTo(-L * 0.5, 44, -L * 0.2, 6, 0, 22);
        g.bezierCurveTo(L * 0.3, 40, L * 0.6, 4, L, 24);
        g.stroke();
        along(L, 15, (x, i) => { const y = 12 + grain(i) * 40 + sin(x * 0.02) * 12; for (let j = 0; j < 3; j++) leaf(['#4f8a48', '#6da552', '#93c464'][(i + j + 60) % 3], x + j * 5, y + grain(i + j) * 16, 13, grain(i * 3 + j) * 3); });
        along(L, 13, (x, i) => { for (let j = 0; j < 3; j++) leaf(['#578f4a', '#64a052', '#4c8246'][(i + j + 60) % 3], x, 1 + j * 7, 15, grain(i * 5 + j) * 3); });
        along(L, 66, (x, i) => { const y = 50 + grain(i * 2) * 26; line('#5f4430', 1.6, x, y - 16, x, y - 4); oval('#d9482f', x, y + 4, 8.6, 8.2); oval('#f4814a', x - 2.4, y + 1.4, 3.6, 3); leaf('#93c464', x + 1, y - 7, 9, 0.4); });
      }));
    }
    // Petals and bees, crossing.
    for (let i = 0; i < 16; i++) {
      const u = loop(V.t * (0.05 + grain(i) * 0.05) + grain(i + 20), 1), x = loop(grain(i + 3) * V.w + V.t * 9 + sin(V.t + i) * 14, V.w + 20) - 10, y = -min(V.floor, 420) + u * (min(V.floor, 420) + 20);
      at(x, y, V.t * 1.4 + i, 1, 0.6 + 0.4 * sin(V.t * 3 + i), () => oval(i % 3 ? '#fff0dc' : '#ffc4a8', 0, 0, 2.6, 1.7));
    }
    for (let i = 0; i < 7; i++) {
      const w = V.t * (0.5 + grain(i) * 0.4) + i * 2.1, x = at0(sin(w) * 170 + (i - 3) * 40, 0.8), y = -96 - grain(i + 8) * 90 + sin(w * 2.7) * 16;
      bee(x, y, 0.72, V.t + i, cos(w) >= 0 ? 1 : -1);
    }
  },

  // The tarn froze a week early. They held the festival on it.
  frozen() {
    sky([0, '#154a60'], [0.4, '#4c9aa8'], [0.74, '#b9e0d8'], [1, '#ffe6c4']);
    for (let i = 0; i < 24; i++) oval('#f4ffff', grain(i) * V.w, -V.floor + grain(i + 30) * V.floor * 0.4, 0.5 + grain(i + 60) * 0.8);
    // Northern lights: three slow curtains, pale as breath.
    for (let c = 0; c < 3; c++) {
      const y0 = -min(V.floor * 0.94, 560) + c * 34;
      for (let i = 0; i < 40; i++) {
        const u = i / 40, x = u * V.w, w = V.w / 40 + 0.6, y = y0 + sin(u * 5 + V.t * 0.16 + c * 2) * 24 + sin(u * 11 - V.t * 0.23) * 8, h = 74 + sin(u * 17 + V.t * 0.5 + c) * 22;
        g.globalAlpha = 0.3 + 0.16 * sin(u * 13 + V.t * 0.7 + c * 2) + 0.08 * sin(u * 41 - V.t);
        g.drawImage(curtain(c === 1 ? '#fff0c8' : '#b4f0cc'), x - w * 0.7, y - 20, w * 2.4, h * 1.7);
        g.globalAlpha = 1;
      }
    }
    plate('i1', 0.1, 360, 10, 2, (L) => {
      ridge('#8cc4cc', L, -80, 190, 88, 41, 20, '#fdf6e4');
      poly('#7ab4c0', -20, -40, 30, -150, 74, -214, 112, -170, 170, -40);
      poly('#fdf6e4', 74, -214, 96, -188, 88, -180, 80, -186, 70, -172, 60, -184, 50, -178);
      farTower('#5f9cac', '#fff0b0', 74, -210, 0.8);
      ridge('#a8d6d6', L, -36, 96, 62, 55, 20, '#ffffff');
    });
    plate('i2', 0.34, 240, 10, 2.5, (L) => {
      poly('#d8eeea', -L, -44, -L * 0.6, -52, -L * 0.2, -40, L * 0.2, -50, L * 0.7, -42, L, -52, L, 20, -L, 20);
      along(L, 31, (x, i) => { if (grain(i * 3) > 0.42) { pine('#3f7f88', x, -36 + grain(i) * 8, 62 + grain(i + 7) * 60, '#e8f8f4'); } }, 16);
      // A waterfall that stopped mid-sentence.
      poly('#9fd4da', -168, -30, -160, -170, -118, -176, -104, -30);
      for (let j = 0; j < 9; j++) { const x = -160 + j * 6; poly(j % 2 ? '#e8fafa' : '#c4eaec', x, -170, x + 6, -172, x + 3 + (j - 4) * 1.4, -34 - grain(j) * 50); }
      poly('#6fa8b4', -196, -20, -178, -150, -156, -178, -158, -20);
      poly('#6fa8b4', -106, -20, -116, -180, -92, -150, -74, -20);
    });
    plate('i3', 0.62, 210, 14, 3, (L) => {
      poly('#eefaf6', -L, -26, -L * 0.5, -32, 0, -25, L * 0.5, -33, L, -27, L, 20, -L, 20);
      along(L, 214, (x0, i) => {
        // Fishing huts, painted bright so that you can find your own.
        const x = x0 + 107, wall = ['#c9543c', '#e0a13e', '#2f7f8a'][abs(i) % 3];
        rect(wall, x - 34, -84, 68, 64);
        for (let j = 0; j < 6; j++) rect('#00000016', x - 34 + j * 12, -84, 1.6, 64);
        rect('#00000022', x + 16, -84, 18, 64);
        poly('#4a5c68', x - 44, -80, x, -116, x + 44, -80, x + 36, -80, x, -108, x - 36, -80);
        poly('#ffffff', x - 46, -82, x, -122, x + 46, -82, x + 38, -86, x + 24, -92, x + 8, -104, x, -108, x - 14, -98, x - 30, -88);
        rect('#4a2c2c', x - 20, -60, 18, 40);
        halo('#ffcf7a', x + 14, -56, 30, 0.9);
        rect('#ffe09a', x + 6, -64, 16, 15);
        rect(wall, x + 13, -64, 2, 15);
        rect('#4a5c68', x + 18, -126, 7, 22);
        // Racks of drying fish, a sledge.
        for (const d of [-78, 72]) { rect('#6b4a3c', x + d, -64, 3, 46); }
        rect('#6b4a3c', x - 96, -64, 36, 3);
        for (let j = 0; j < 4; j++) { oval('#7f9ca4', x - 92 + j * 9, -52, 2.4, 8); }
      });
      // Carved from the lake: a bell.
      g.save();
      g.translate(0, -122);
      g.scale(0.72, 0.72);
      cut('#a8dde2', BELL);
      cut('#e4fafa', 'M-20-8C-22 6-34 14-42 40-50 70-52 110-74 132H-44C-30 96-28 40-6-8Z');
      cut('#c4eef0', 'M30 20Q46 60 50 118L36 122Q34 60 18 10Z');
      g.restore();
      rect('#c4eaec', -66, -28, 132, 12);
      rect('#f4ffff', -66, -28, 132, 3);
    });
    // Smoke from the huts.
    for (let i = -2; i <= 2; i++) for (let j = 0; j < 5; j++) { const u = loop(V.t * 0.1 + j / 5 + i * 0.3, 1); oval(fade('#ffffff', 0.4 * (1 - u)), at0(i * 214 + 107 + 21, 0.62) + u * 26 + sin(u * 6 + i) * 4, -128 - u * 86, 5 + u * 14, 4 + u * 9); }
    garland(0.62, -140, 214, 15, 7.4, 1, 0.8);
    crowd('i', { cloth: ['#c9543c', '#2f7f8a', '#e0a13e', '#f0e4d0', '#7a4a5a', '#4a6a7a'], hats: [1, 1, 4, 1, 5, 4], tint: '#a8dde244', k: 0.76, lamp: '#ffd98a' }, -9, 26, 44, 1.14);
    halo('#ffffff', V.w / 2, -66, V.w * 0.5, 0.42);
    plate('i4', 1, 40, 44, 4, (L) => {
      // A bank of swept snow, then ice you can see yourself in.
      along(L, 34, (x, i) => { oval('#f4ffff', x, -14, 26, 9 + grain(i) * 7); }, 10);
      rect('#cfeaea', -L, -14, L * 2, 6);
      rect(wash(-12, 27, '#d4f2f0', '#a4dce0', '#84c8d2'), -L, -12, L * 2, 39);
      for (let i = 0; i < 12; i++) { const x = (grain(i + 2) * 2 - 1) * L, y = -6 + grain(i) * 28; poly('#ffffff80', x, y, x + 60, y - 5, x + 74, y - 5, x + 12, y + 1.4); }
      for (let i = 0; i < 9; i++) {
        let x = (grain(i + 12) * 2 - 1) * L, y = -8 + grain(i + 4) * 14;
        const pts = [x, y];
        for (let j = 0; j < 5; j++) pts.push((x += 9 + grain(i * 7 + j) * 15), (y += (grain(i * 5 + j) - 0.4) * 9));
        line('#f8ffff', 1.4, ...pts);
        line('#5fa8b8', 0.7, ...pts.map((v, j) => (j % 2 ? v + 1.2 : v)));
      }
      lip(L, 27, 17, '#ffffff', '#9adbe2', '#4f9fb2');
      along(L, 17, (x, i) => poly(i % 2 ? '#c4eef0' : '#7fc6d2', x - 7, 29, x + 7, 29, x + (grain(i) - 0.5) * 8, 34 + grain(i * 3) * 9));
    });
    deep(44, '#2f8296', '#0a2f42');
    plate('i5', 1, -44, 480, 1.5, (L) => {
      // Under the ice: light coming down, weed reaching up.
      rect(wash(44, 480, '#3b93a4', '#1f6a80', '#114a60', '#0a2f42'), -L, 44, L * 2, 440);
      for (let i = 0; i < 9; i++) { const x = (grain(i + 5) * 2 - 1) * L, w = 16 + grain(i) * 30; for (const [q, a] of [[1, '26'], [0.6, '22'], [0.25, '1e']] as const) poly(wash(44, 330, `#e8ffff${a}`, '#e8ffff00'), x + w * (1 - q), 44, x + w * q + 4, 44, x + w * q + 70, 330, x + 40 + w * (1 - q), 330); }
      along(L, 23, (x, i) => { const h = 6 + grain(i * 3) * 24; poly('#a8e4ea', x - 6, 44, x + 6, 44, x, 44 + h); poly('#e4ffff', x - 6, 44, x - 1, 44, x, 44 + h * 0.8); }, 12);
    });
    for (let i = 0; i < 5; i++) {
      const dir = i % 2 ? -1 : 1, span = V.w + 90, x = loop(grain(i) * span + V.t * (5 + i * 1.6) * dir - V.off * 0.8, span) - 45, y = 100 + i * 34 + sin(V.t * 0.7 + i) * 5, s = 1 + grain(i + 6) * 0.8;
      if (y > V.h - V.floor) continue;
      at(x, y, 0, dir * s, s, () => { g.globalAlpha = 0.6; const f = sin(V.t * 4 + i) * 2.4; poly('#7fc6d2', -10, 0, -18, -5 + f, -18, 5 + f); oval('#7fc6d2', 0, 0, 12, 4.8); oval('#d4f2f0', 1, -1.4, 8, 1.6); oval('#0a2f42', 8, -1, 0.9); g.globalAlpha = 1; });
    }
    settleDown(130, '#06202f', 0.8);
    for (let i = 0; i < 46; i++) {
      const near = i % 5 === 0, u = loop(V.t * (near ? 0.11 : 0.06) + grain(i + 20), 1), H = min(V.floor, 520), x = loop(grain(i) * V.w + sin(V.t * 0.6 + i) * 12 - V.t * (near ? 11 : 6) - V.off * (near ? 1.2 : 0.6), V.w + 10) - 5;
      oval(near ? '#ffffff' : '#ffffffcc', x, -H + u * (H + 14), near ? 2.2 : 1.2);
    }
  },

  // The top. One bell, and weather.
  belltower() {
    sky([0, '#0d1b21'], [0.4, '#1f3a3e'], [0.76, '#5d7362'], [1, '#d9b468']);
    // Lightning a long way off: a slow bloom, never a strobe.
    const beat = V.t / 7.3, n = floor(beat), u = (beat - n) * 7.3, bolt = u < 0.9 ? sin(min(1, u / 0.12) * PI * 0.5) * (1 - ease(clamp((u - 0.12) / 0.78))) : 0;
    plate('b0', 0.06, 760, 0, 1.5, (L) => {
      // Cloud banks: torn along the top, trailing off underneath.
      for (let r = 0; r < 9; r++) {
        const ink = ['#14282e', '#182e34', '#1f393d', '#294745', '#38564f', '#4d6856', '#68795c', '#8a8a5e', '#b39c62'][r];
        along(L, 120, (x, i) => {
          const y = -700 + r * 76 + grain(i + r * 5) * 44, s = 0.8 + grain(i * 3 + r) * 0.7;
          for (let j = 0; j < 6; j++) oval(ink, x + (j - 2.5) * 27 * s, y - sin((j / 5) * PI) * 13 * s - grain(i * 7 + j + r) * 7, (22 + grain(i + j * 3) * 14) * s, (9 + grain(j + i * 5) * 7) * s);
          rect(fade(ink, 0.5), x - 90 * s, y + 3 * s, 180 * s, 5 * s);
        }, 90);
      }
    });
    if (bolt > 0.01) {
      const x = at0((grain(n) * 2 - 1) * 150, 0.06);
      halo('#fff3c0', x, -240, 250, bolt * 0.55);
      g.globalAlpha = bolt;
      const pts = [x, -430];
      for (let j = 1; j < 9; j++) pts.push(x + (grain(n * 9 + j) - 0.5) * 46, -430 + j * 40);
      line('#fff8d8', 2.6, ...pts);
      line('#ffffff', 1, ...pts);
      g.globalAlpha = 1;
    }
    plate('b1', 0.12, 130, 10, 2, (L) => {
      ridge('#6d7a5e', L, -44, 74, 62, 61, 20, '#e8d9a0');
      ridge('#3f5650', L, -18, 46, 44, 71);
      for (let i = 0; i < 40; i++) oval('#ffd98a', (grain(i) * 2 - 1) * L, -4 - grain(i + 8) * 22, 0.9);
    });
    for (let i = 0; i < 5; i++) { const x = loop(i * 150 + V.t * 14 - V.off * 0.2, V.w + 340) - 170; g.globalAlpha = 0.5; oval('#a89c70', x, -26 - (i % 3) * 13, 120, 11); oval('#d0b878', x + 26, -31 - (i % 3) * 13, 70, 6); g.globalAlpha = 1; }
    // The bell.
    const cx = at0(0, 0.4), ring0 = V.cheer * sin(V.t * 6) * 0.05 + sin(V.t * 0.9) * 0.018, big = clamp((V.floor - 70) / 175, 1, 1.75);
    halo('#ffcf6a', cx, -118 * big, 200 * big, 0.6);
    plate('b2', 0.4, 880, 14, 2, (L) => {
      // Four stone piers, a roof lost in the dark, oak you could build a ship from.
      for (const x of [-268, -150, 150, 268]) {
        const w = abs(x) > 200 ? 34 : 42;
        rect('#2b4144', x - w / 2, -880, w, 890);
        rect('#58705f', x - w / 2, -880, 7, 890);
        rect('#1b2d32', x + w / 2 - 11, -880, 11, 890);
        for (let y = -864; y < 0; y += 27) { line('#1b2d3288', 1.6, x - w / 2, y, x + w / 2, y); line('#1b2d3266', 1.4, x + ((y / 27) & 1 ? -5 : 6), y, x + ((y / 27) & 1 ? -5 : 6), y + 27); }
        rect('#3c5650', x - w / 2 - 6, -22, w + 12, 26);
        rect('#7f8f6a', x - w / 2 - 6, -22, w + 12, 4);
        rect('#3c5650', x - w / 2 - 5, -300, w + 10, 12);
        rect('#7f8f6a', x - w / 2 - 5, -300, w + 10, 3);
      }
      along(L, 118, (x, i) => { if (abs(i) > 2) { rect('#24383c', x - 13, -880, 26, 890); rect('#4a6258', x - 13, -880, 5, 890); } });
      for (const x of [-268, 268]) { rect('#1a2024', x - 130, -304, 260, 9); rect('#6a7468', x - 130, -304, 260, 2.4); }
    });
    const yoke = -46 - 140 * big;
    line('#1a2024', 26, cx - 150, yoke, cx + 150, yoke);
    line('#5a4630', 20, cx - 150, yoke, cx + 150, yoke);
    line('#8a6c42', 4, cx - 150, yoke - 6, cx + 150, yoke - 6);
    for (const d of [-96, -40, 40, 96]) { rect('#2a2e30', cx + d - 5, yoke - 13, 10, 26); rect('#6a7468', cx + d - 5, yoke - 13, 3, 26); }
    at(cx, yoke, ring0, big, big, () => plateAt('bell', 0, 0, () => {}, true));
    // Ropes, to people who know what they are doing.
    for (const d of [-1, 1]) { const x = cx + d * 118; g.lineWidth = 2.6; g.strokeStyle = '#c9a86a'; g.beginPath(); g.moveTo(x, yoke + 6); g.quadraticCurveTo(x + d * 8 + sin(V.t * 1.2) * 4, yoke * 0.5, x + d * 4, -30); g.stroke(); }
    // Long banners between the piers, in the wind.
    for (const [x, k, ink] of [[-210, 0.42, '#a83c30'], [210, 0.42, '#a83c30'], [-330, 0.42, '#c98a34'], [330, 0.42, '#c98a34']] as const) {
      const bx = at0(x, k), y0 = V.floor < 310 ? -V.floor - 4 : -298;
      g.fillStyle = ink;
      g.beginPath();
      g.moveTo(bx - 15, y0);
      for (let i = 0; i <= 8; i++) g.lineTo(bx - 15 + sin(V.t * 2.6 - i * 0.7) * i * 1.5, y0 + i * 20);
      g.lineTo(bx + sin(V.t * 2.6 - 5.6) * 12, y0 + 148);
      for (let i = 8; i >= 0; i--) g.lineTo(bx + 15 + sin(V.t * 2.6 - i * 0.7) * i * 1.5, y0 + i * 20);
      g.fill();
      at(bx + sin(V.t * 2.6 - 2) * 4, y0 + 40, 0, 0.12, 0.12, () => cut('#ffe0a0aa', BELL));
    }
    crowd('b', { cloth: ['#5a6a58', '#8a4a3a', '#c9a45a', '#3f5a5e', '#d8c9a0', '#6a4a44'], hats: [4, 6, 0, 4, 2, 5], tint: '#1f3a3e7a', k: 0.75, lamp: '#ffcf6a' }, -9, 34, 52, 1.14);
    halo('#ffdc8a', V.w / 2, -64, V.w * 0.5, 0.34);
    plate('b3', 1, 44, 44, 4, (L) => {
      along(L, 118, (x) => { rect('#34504c', x - 9, -36, 18, 26); rect('#7f8f6a', x - 11, -38, 22, 5); halo('#ffb84a', x, -46, 22, 0.8); poly('#ff9a3c', x - 5, -38, x, -54, x + 5, -38); poly('#fff0b0', x - 2.4, -38, x, -47, x + 2.4, -38); });
      line('#1b2d32', 4, -L, -24, L, -24);
      line('#9a8a5a', 1.4, -L, -25, L, -25);
      flags(L, -14, 27, ['#7d8a70', '#73806a', '#88957a', '#6a7763'], '#3a4c46', 62);
      rect(wash(-14, 6, '#14242899', '#14242800'), -L, -14, L * 2, 20);
      // Bronze let into the floor: this is where you stand to be heard.
      oval('#8a5a2a', 0, 6.4, 92, 13);
      oval('#d9a441', 0, 6, 89, 12);
      oval('#73806a', 0, 6, 81, 10.4);
      oval('#d9a441', 0, 6, 40, 5.4);
      oval('#8a5a2a', 0, 6, 35, 4.4);
      for (let i = 0; i < 12; i++) line('#d9a441', 1.6, cos(i * 0.5236) * 44, 6 + sin(i * 0.5236) * 6, cos(i * 0.5236) * 78, 6 + sin(i * 0.5236) * 10);
      lip(L, 27, 15, '#c9c08c', '#55685c', '#24383a');
    });
    deep(42, '#2c4346', '#0b161b');
    plate('b4', 1, -42, 480, 1.5, (L) => {
      masonry(L, 42, 480, ['#36504e', '#304846', '#3d5753', '#2b4242'], '#16282caa', 46, 104);
      rect(wash(42, 64, '#0b161bbb', '#0b161b00'), -L, 42, L * 2, 22);
      // A frieze: the climb, one small bell for each year it has been made.
      rect('#263c3c', -L, 88, L * 2, 40);
      rect('#5d7362', -L, 88, L * 2, 2.4);
      along(L, 46, (x) => at(x, 96, 0, 0.17, 0.17, () => { cut('#8a6a34', BELL); cut('#c99a4a', 'M-20-8C-22 6-34 14-42 40-50 70-52 110-74 132H-50C-34 100-30 40-10-8Z'); }));
      rect('#16282c', -L, 126, L * 2, 3);
    });
    settleDown(110, '#080f13', 0.82);
    // Rain that has not made up its mind.
    g.globalAlpha = 0.28;
    for (let i = 0; i < 30; i++) { const y = loop(grain(i) * V.h + V.t * (230 + grain(i + 5) * 120), V.floor + 30), x = loop(grain(i + 9) * V.w - y * 0.16 - V.off, V.w); line('#e8f0dc', 0.9, x, y - V.floor, x - 2.4, y - V.floor + 13); }
    g.globalAlpha = 1;
  },
};
// One fold of the northern lights: a bright foot, fading upward and to both sides.
const curtains = new Map<string, HTMLCanvasElement>();
function curtain(ink: string) {
  let s = curtains.get(ink);
  if (!s) {
    s = sheet(24, 64);
    const c = s.getContext('2d')!, up = c.createLinearGradient(0, 0, 0, 64), across = c.createLinearGradient(0, 0, 24, 0);
    for (const [k, a] of [[0, 0], [0.55, 0.3], [0.86, 0.62], [1, 0]]) up.addColorStop(k, fade(ink, a));
    c.fillStyle = up;
    c.fillRect(0, 0, 24, 64);
    c.globalCompositeOperation = 'destination-in';
    for (const [k, a] of [[0, 0], [0.5, 1], [1, 0]]) across.addColorStop(k, fade(ink, a));
    c.fillStyle = across;
    c.fillRect(0, 0, 24, 64);
    curtains.set(ink, s);
  }
  return s;
}
function curve0(ink: string, w: number, x: number, y: number, r: number) {
  g.lineWidth = w;
  g.strokeStyle = ink;
  g.beginPath();
  g.arc(x, y + r, r, -PI / 2, PI * 0.8);
  g.stroke();
}
const cogs = new Map<number, string>();
function cog(n: number) {
  let d = cogs.get(n);
  if (!d) {
    d = '';
    for (let i = 0; i < n; i++) for (const [k, r] of [[0, 0.84], [0.18, 1], [0.5, 1], [0.68, 0.84]]) d += `${d ? 'L' : 'M'}${(cos(((i + k) / n) * TAU) * r).toFixed(3)} ${(sin(((i + k) / n) * TAU) * r).toFixed(3)}`;
    cogs.set(n, (d += 'Z'));
  }
  return d;
}
// A plate hung from wherever the pen already is.
function plateAt(key: string, k: number, foot: number, draw: (L: number) => void, bell = false) {
  if (!bell) return plate(key, k, 10, foot, 3, draw);
  const was = { unit, res, lit, edition };
  pen({ unit: 1, lit: -1, edition: 'hall', res: min(5, step(V.z * 1.4)) });
  stamp('high', [-100, -40, 200, 210], [], () => {
    solid(metals.iron, 'M-15 124H15V152H-15Z', 6);
    solid(metals.bronze, 'M-17-16H17V0H-17Z', 7, 0.1);
    solid(['#b97c30', '#6a4428', '#ffd27a'], BELL, 20, 0.1);
    curve('#6a4428', 4, 'M-49 32Q0 44 49 32M-50 42Q0 54 50 42M-65 107Q0 123 65 107M-74 117Q0 134 74 117');
    curve('#ffd27a', 2.4, 'M-49 35Q0 47 49 35M-65 110Q0 126 65 110M-31 10Q0 18 31 10');
    // Cast into the side: the mountain and the sun.
    cut('#7a4e28', 'M-40 98L-14 62 0 77 12 66 40 98Q0 108-40 98Z');
    oval('#ffd98a', 18, 62, 6.4);
    for (let i = -3; i <= 3; i++) oval('#d99a34', i * 13.4, 26 - i * i * 0.4, 2.6);
    cut('#ffe9a84d', 'M-34 4Q-43 20-43 40-44 76-52 98L-40 102Q-34 60-32 40-30 14-22 2Z');
  }, 1);
  pen(was);
}

function stage(c: Brush, id: StageId, s: Scene) {
  if (!press) return;
  if (showing !== id) {
    plates.clear();
    people.clear();
    showing = id;
  }
  mood = MOODS[id];
  V = { w: s.w, h: s.h, floor: s.floor, t: s.t, cheer: clamp(s.cheer), off: s.x + s.w / 2 - STAGE_W / 2, z: zoomOf(c) };
  pen({ g: c, inking: false, unit: 1 });
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.beginPath();
  c.rect(0, 0, s.w, s.h);
  c.clip();
  c.translate(0, s.floor);
  STAGES[id]();
  c.restore();
}

// ── Blows, shots and the bell ───────────────────────────────────────────────


const FX: Record<Fx['kind'], (f: Fx) => void> = {
  // A piece of the north light, thrown.
  flare({ t, h, p }) {
    const r = h * 0.4, grow = min(1, p * 14);
    halo('#ffc84a', 0, 0, r * 4.4, 0.85);
    for (let i = 1; i < 6; i++) { const u = i / 6; g.globalAlpha = (1 - u) * 0.85; oval(i % 2 ? '#ffd35a' : '#ff9a3c', -i * r * 0.72, sin(t * 20 - i) * r * 0.22, r * (0.9 - u * 0.72)); }
    g.globalAlpha = 1;
    g.scale(grow, grow);
    pop('#ff9a2e', starburst(8, r * 1.6, r * 0.95, floor(t * 14) % 3, t * 2.4), 1.8);
    oval('#ffd95a', 0, 0, r);
    oval('#fffdf0', 0, 0, r * 0.62);
    glint(0, 0, r * 2.5, '#fffbe2', t * 3);
  },
  bees({ t, w, h }) {
    // A dark shiver first, then the bees themselves.
    g.globalAlpha = 0.28;
    for (let i = 0; i < 5; i++) oval('#5a3a1c', cos(t * 6 + i * 1.3) * w * 0.24, sin(t * 7 + i * 2) * h * 0.22, w * 0.24);
    g.globalAlpha = 1;
    halo('#ffd35a', 0, 0, w, 0.5);
    for (let i = 0; i < 13; i++) {
      const a = t * (5 + grain(i) * 4) + i * 2.4, q = 0.22 + grain(i + 4) * 0.34;
      bee(cos(a) * w * q, sin(a * 1.3 + i) * h * q, 0.8 + grain(i + 8) * 0.4, t + i, -sin(a) >= 0 ? 1 : -1);
    }
  },
  // Bo's hammer goes in one place and comes up in another.
  quake({ t, w, h, y, p }) {
    const foot = min(y, h), k = min(1, p * 10);
    halo('#ff8a3a', 0, foot, w * 0.9, 0.7);
    for (let i = 0; i < 5; i++) {
      const u = (i - 1.4) / 3, x = w * 0.42 - i * w * 0.24, tall = h * [0.8, 1.35, 1, 0.66, 0.4][i] * k * (0.86 + 0.18 * sin(t * 26 + i * 2)), b = w * 0.17;
      const q = new Path2D(`M${x - b} ${foot + 1}L${x - b * 0.3 + u * 3} ${foot - tall * 0.7} ${x + b * 0.5} ${foot - tall} ${x + b * 0.9} ${foot - tall * 0.5} ${x + b * 1.3} ${foot + 1}Z`);
      pop(['#8a6a5a', '#a5816a', '#7a5a50'][i % 3], q);
      poly('#d9b48c', x - b * 0.1 + u * 3, foot - tall * 0.66, x + b * 0.5, foot - tall, x + b * 0.4, foot - tall * 0.3);
      line('#ffb84a', 1.6, x, foot - 1, x + b * 0.3, foot - tall * 0.36);
    }
    for (let i = 0; i < 6; i++) { const u = loop(t * 2.6 + i / 6, 1), r = 3 * (1 - u); oval('#c9a68a', w * (0.4 - grain(i) * 1.1), foot - u * h * 1.7 + u * u * h, r); }
  },
  // A black-ice slick with its own frost.
  ice({ t, w, h, y }) {
    const foot = min(y, h);
    g.globalAlpha = 0.5;
    oval('#d8f3ff', -w * 0.55, foot - 1, w * 0.9, 2.6);
    g.globalAlpha = 1;
    halo('#d8f3ff', 0, 0, w * 0.9, 0.7);
    for (let i = 0; i < 6; i++) {
      const x = w * 0.46 - i * w * 0.19, tall = h * [1, 1.5, 1.15, 1.3, 0.8, 0.5][i], lean = 6 - i * 3;
      const q = new Path2D(`M${x - 5} ${foot + 1}L${x + lean - 2} ${foot - tall * 0.7} ${x + lean + 2} ${foot - tall} ${x + 6} ${foot + 1}Z`);
      pop(i % 2 ? '#8fd4e8' : '#bdeaf4', q, 1.7);
      poly('#ffffff', x - 2, foot, x + lean - 1, foot - tall * 0.66, x + lean + 2, foot - tall, x + 1, foot);
    }
    for (let i = 0; i < 4; i++) glint(w * (0.4 - grain(i) * 0.9), foot - h * (0.5 + grain(i + 3)) - 3, 3 + 2 * sin(t * 9 + i * 2), '#ffffff', t + i);
  },
  // A long line, and a hook with opinions.
  line({ w, t, face, p }) {
    const a = -w / 2, b = w / 2, slack = min(9, w * 0.05) * (p < 0.4 ? 1 : 0.3), q = new Path2D();
    q.moveTo(a, 0);
    for (let i = 1; i <= 8; i++) q.lineTo(mix(a, b - 6, i / 8), sin((i / 8) * PI) * slack + sin(t * 30 - i) * slack * 0.2);
    g.strokeStyle = INK;
    g.lineWidth = 4.4;
    g.stroke(q);
    g.strokeStyle = '#d8f3ff';
    g.lineWidth = 1.9;
    g.stroke(q);
    const hook = P('M0-3H7V-1C15 0 19 6 15 13 11 19 2 18 0 11L-4 13-1 3 6 9 4 10C6 13 11 13 12 9 13 4 8 3 0 3Z');
    at(b - 7, 0, 0, 1, 1, () => { pop('#b9ced0', hook, 1.8); line('#ffffff', 1.2, 2, -1, 9, 1.4, 14, 7); oval('#f08434', -3, 0, 3.4, 3.4, 1.8); });
    if (face) glint(b + 4, -5, 5, '#ffffff', t * 4);
  },
  // Dried chili off the palm of the hand: red cloud, then regret.
  chili({ w, h, p, t }) {
    const k = ease(min(1, p * 3)), gone = clamp((p - 0.6) / 0.4), lumps: [number, number, number][] = [];
    g.globalAlpha = 1 - gone;
    halo('#ff5a2e', 0, 0, w * 0.8, 0.55);
    for (let i = 0; i < 9; i++) {
      const u = i / 8, x = (-0.5 + u * (0.3 + 0.75 * k)) * w, r = (0.1 + u * 0.2) * h * (0.5 + 0.7 * k) * (1 - gone * 0.4);
      lumps.push([x, sin(i * 2.4 + t * 8) * h * 0.16 * u - gone * 8, r]);
    }
    puff('#d8402a', '#ff8a4a', lumps);
    for (let i = 0; i < 5; i++) {
      const u = loop(p * 1.6 + i / 5, 1), x = (-0.4 + u * 1.05) * w, y = (grain(i * 3) - 0.5) * h * 1.1 * u;
      at(x, y, i * 2 + t * 7, 0.7, 0.7, () => { pop('#ffcf4a', P('M-8-5C-9 2-2 8 11 7 4 4 0 1-2-5Z'), 1.8); cut('#ff8a2e', 'M-8-5C-9 2-2 8 11 7 1 7-4 2-5-5Z'); line('#3f7a3a', 3, -5, -5, -6, -9); });
    }
    g.globalAlpha = 1;
  },
  // A sound you can see coming.
  toll({ w, h, t, p }) {
    const k = min(1, p * 8);
    halo('#ffc84a', 0, 0, h * 0.95, 0.55);
    for (let i = 3; i >= 0; i--) {
      const beat = 1 + sin(t * 24 - i) * 0.05, ry = h * 0.5 * (1 - i * 0.13) * beat * k, rx = w * 0.42 * (1 - i * 0.1) * k, x = -i * w * 0.24, q = new Path2D();
      q.ellipse(x, 0, rx, ry, 0, -PI * 0.44, PI * 0.44);
      q.ellipse(x - rx * 0.36, 0, rx * 0.92, ry * 0.92, 0, PI * 0.42, -PI * 0.42, true);
      q.closePath();
      g.globalAlpha = 1 - i * 0.2;
      pop(['#fff3c0', '#ffd35a', '#e0a13e', '#b9772f'][i], q, 1.8);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; glint(w * 0.52 * cos(a), h * 0.5 * sin(a), 4 + 2 * sin(t * 20 + i * 2), '#fffbe2'); }
  },
  // It drops part of the tower on you. You get to see where.
  stone({ w, h, y, t }) {
    const high = clamp(y / 330), s = w / 56;
    g.globalAlpha = 0.3 + 0.4 * (1 - high);
    oval(INK, 0, y - 1, w * (0.72 - high * 0.34), 6 - high * 2);
    g.globalAlpha = 0.7;
    g.strokeStyle = '#ffb84a';
    g.lineWidth = 2.4;
    g.setLineDash([9, 6]);
    g.lineDashOffset = -t * 40;
    g.beginPath();
    g.ellipse(0, y - 1, w * 0.72, 7.4, 0, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    for (const [x, l] of [[-0.42, 34], [-0.16, 56], [0.14, 48], [0.4, 30]]) { g.globalAlpha = 0.55; line('#fff3d6', 3, x * w, -h * 0.56, x * w, -h * 0.56 - l); }
    g.globalAlpha = 1;
    at(0, 0, sin(t * 3) * 0.12, s, s, () => {
      pop('#8f9482', P('M-24-20L-10-29 18-26 29-10 26 18 8 28-18 25-29 6Z'), 2.5);
      cut('#53594f', 'M29-10L26 18 8 28-18 25-29 6-20 12-4 17 14 12 22-4Z');
      cut('#cfd2b4', 'M-24-20L-10-29 18-26 12-20-9-23-20-15-25 0Z');
      cut('#6d8a4a', 'M-24-20L-10-29 18-26 24-18 16-14 10-19 4-10-3-18-11-12-17-18-25-10Z');
      // The bell mark: this came off the tower.
      at(1, -4, 0, 0.13, 0.13, () => { cut('#3f453e', BELL); });
      curve('#3f453e', 1.8, 'M-20 6L-12 12-14 20M20 0L15 8');
    });
  },
  // Yew's: gold, and in no hurry to let go of anybody's shoes.
  honey({ t, w, p, y }) {
    const k = spring(clamp(p * 7)) * (1 - over(p, 0.94, 1)), pts: Dot[] = [];
    if (k <= 0) return;
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, r = 1 + (grain(i + 3) - 0.45) * 0.3 + sin(t * 1.7 + i * 2) * 0.02; pts.push([cos(a) * w * 0.56 * r, sin(a) * 8.6 * r]); }
    at(0, y - 1, 0, k, 0.4 + 0.6 * k, () => {
      halo('#ffc83d', 0, -4, w * 0.8, 0.45);
      const q = blob(pts);
      pop('#b9641a', q, 2.6);
      g.save();
      g.clip(q);
      at(0, -2.6, 0, 1, 1, () => { g.fillStyle = '#f2a91e'; g.fill(q); });
      at(-3, -3.6, 0, 0.8, 0.66, () => { g.fillStyle = '#ffc850'; g.fill(q); });
      g.restore();
      curve('#fff3c0', 2.6, 'M-27-3.4Q-18-7.4-4-7.6M3-7.4L8-7');
      for (let i = 0; i < 4; i++) {
        // Slow bubbles, each with its own shine, and then none.
        const u = loop(t * 0.7 + i * 0.27, 1), r = 4.2 * sin(u * PI) * (0.7 + grain(i) * 0.5), x = (grain(i * 3 + floor(t * 0.7 + i * 0.27)) - 0.5) * w * 0.74;
        if (r < 0.8) continue;
        oval('#ffb93a', x, -1.6, r, r * 0.9, 1.6);
        oval('#fff6cf', x - r * 0.3, -2 - r * 0.3, r * 0.3);
      }
      bee(cos(t * 1.9) * w * 0.34, -17 + sin(t * 3.1) * 5, 1, t, -sin(t * 1.9) >= 0 ? 1 : -1);
    });
  },
  // Rook's: ticks, thinks about it, and then there is a bird.
  cuckoo({ t, p, armed, y }) {
    const since = clamp((p - 0.257) * 9), out = armed ? spring(since, 1.6) : 0, land = spring(clamp(p * 9)), wind = clamp(p / 0.257);
    if (armed) halo('#ff8a5c', 0, 0, 52, 0.4 + 0.2 * sin(t * 8));
    at(0, y, armed ? 0 : sin(t * 46) * 0.05 * wind, 1, 1, () => {
      at(0, 0, 0, 2 - land, land, () => cuckooBox(0, -31, 0.6, t, out, armed ? t * 3 : wind * TAU * 2));
      if (!armed) for (const d of [-1, 1]) { const u = loop(t * 3 + (d + 1) / 4, 1); g.globalAlpha = 1 - u; ticking(d, 24 + u * 9); g.globalAlpha = 1; }
      else for (let i = 0; i < 3; i++) { const a = -0.9 + i * 0.44, d = 40 + 4 * sin(t * 12 + i); line(INK, 5, cos(a) * d + 6, -36 + sin(a) * d, cos(a) * (d + 8) + 6, -36 + sin(a) * (d + 8)); line(GOLD, 2.4, cos(a) * d + 6, -36 + sin(a) * d, cos(a) * (d + 8) + 6, -36 + sin(a) * (d + 8)); }
    });
  },
  // Pepper's: up, over, and butter side wherever it likes.
  flapjack({ t, w }) {
    const tip = cos(t * 13);
    for (let i = 1; i < 4; i++) { g.globalAlpha = 0.34 - i * 0.08; oval('#ffe0a0', -i * 9, i * 3, w * (0.36 - i * 0.05), 5); }
    g.globalAlpha = 1;
    halo('#ffd98a', 0, 0, w * 0.9, 0.5);
    pancake(0, 0, w * 0.56, tip, sin(t * 6.5) * 0.4, true);
    for (let i = 0; i < 3; i++) { const u = loop(t * 2.4 + i / 3, 1); g.globalAlpha = 1 - u; oval('#b9641a', -6 - i * 5 - u * 12, 6 + u * 16, 2.2, 3); }
    g.globalAlpha = 1;
  },
  // Nils's: the one that did not get away. It is very surprised.
  fish({ p, w, h, y, t }) {
    const up = sin(min(1, p * 1.08) * PI), long = h * 0.68, wet = 1 - over(p, 0.7, 1);
    g.save();
    g.beginPath();
    g.rect(-w * 2, y - h * 3, w * 4, h * 3);
    g.clip();
    at(sin(t * 40) * 1.4, y + long * 0.62 - up * (h * 0.94), sin(p * 9) * 0.13, long / 100, long / 100, () => {
      const wave = sin(t * 34) * 7;
      pop('#e8762c', new Path2D(`M0 40C-6 52${-26 + wave} 62${-24 + wave} 74${-8 + wave} 72 0 60 0 60S${10 + wave} 72${26 + wave} 72C${28 + wave} 60 6 52 0 40Z`), 2.6);
      prop('bigfish', [-44, -62, 88, 116], ['M0-54C20-46 26-20 22 6 18 28 8 40 0 46-8 40-18 28-22 6-26-20-20-46 0-54Z', 'M-20-8L-38 8-32 16-18 10ZM20-8L38 8 32 16 18 10Z'], () => {
        solid(['#f08434', '#a8431f', '#ffc478'], 'M-20-8L-38 8-32 16-18 10Z', 4, 2.6);
        solid(['#f08434', '#a8431f', '#ffc478'], 'M20-8L38 8 32 16 18 10Z', 4, 2.6);
        solid(['#5fb3c4', '#2c6a80', '#c8f2f6'], 'M0-54C20-46 26-20 22 6 18 28 8 40 0 46-8 40-18 28-22 6-26-20-20-46 0-54Z', 8, 2.6);
        cut('#fff3dc', 'M0-20C9-16 11 0 9 14 6 28 2 36 0 40-2 36-6 28-9 14-11 0-9-16 0-20Z');
        for (const [x, y0] of [[-13, 2], [13, 2], [-13, 14], [13, 14], [-14, -10], [14, -10]]) oval('#2c6a80', x, y0, 2.6);
        for (const x of [-10, 10]) { oval(PAPER, x, -31, 6.6, 7.4, 2.4); oval(INK, x * 0.86, -32, 3.2, 4); oval('#ffffff', x * 0.86 - 1, -34, 1.4); }
        oval('#7a1626', 0, -44, 5.6, 6.6, 2.4);
      });
    });
    g.restore();
    // The splash: slabs of ice, and a crown of water.
    const s = snap(min(1, p * 2.4));
    g.globalAlpha = wet;
    halo('#d8f3ff', 0, y - 6, w * 1.2, 0.8);
    for (let i = 0; i < 9; i++) { const a = -PI * (0.1 + (i / 8) * 0.8), d = w * (0.3 + s * 0.6) * (0.7 + grain(i) * 0.6); oval(i % 2 ? '#ffffff' : '#9fdcea', cos(a) * d, y - 4 + sin(a) * d * 1.3 + p * p * 40, 3.6 * (1 - p * 0.5), 5 * (1 - p * 0.5), 1.8); }
    for (let i = 0; i < 6; i++) { const d = (i - 2.5) / 2.5, rise = sin(min(1, p * 1.2 + 0.1) * PI) * (22 - abs(d) * 8); at(d * w * (0.44 + s * 0.2), y - rise, d * (0.4 + s), 1, 1, () => { pop(i % 2 ? '#bdeaf4' : '#8fd4e8', P('M-9 5L-5-8 6-7 10 4Z'), 2); cut('#ffffff', 'M-5-8L6-7 3-3-5-3Z'); }); }
    g.globalAlpha = 1;
  },
  // The Bellwarden puts a foot down, and the floor passes it on.
  stamp({ t, w, h, y, p }) {
    const foot = min(y, h), k = min(1, p * 9) * (1 - over(p, 0.86, 1));
    halo('#ffd35a', 0, foot, w * 0.95, 0.7 * k);
    // The note, running low, with the paving hopping along on top.
    for (let i = 2; i >= 0; i--) {
      const r = w * (0.86 - i * 0.2) * k * (1 + sin(t * 26 - i) * 0.05), x = w * 0.02 - i * w * 0.22, q = new Path2D();
      q.ellipse(x, foot, r * 0.7, r, 0, -PI * 0.5, 0);
      q.ellipse(x - r * 0.26, foot, r * 0.64, r * 0.8, 0, 0, -PI * 0.5, true);
      q.closePath();
      pop(['#fff3c0', '#ffd35a', '#e0a13e'][i], q, 1.9);
    }
    for (let i = 0; i < 4; i++) {
      const x = w * 0.62 - i * w * 0.4, up = abs(sin(t * 17 + i * 1.3)) * h * 0.7 * k;
      at(x, foot - 3 - up, sin(t * 11 + i * 2) * 0.34, 0.74 * k, 0.74 * k, () => { pop('#8f9482', P('M-11-4L-3-8 9-6 12 3 2 6-10 5Z'), 2.4); cut('#cfd2b4', 'M-11-4L-3-8 9-6 3-3-6-1Z'); if (i % 2) cut('#6d8a4a', 'M-11-4L-3-8 9-6 4-5 0-3-5-4Z'); });
    }
  },
  // Marlow's shutter, and a blow that has been told no.
  parry({ p, t }) {
    const k = snap(min(1, p * 2.2)), gone = 1 - over(p, 0.45, 1);
    g.globalAlpha = gone;
    halo('#a8f0dc', 0, 0, 74, 1 - p * 0.6);
    halo('#ffe08a', 0, 0, 44, 1 - p);
    // Slats of light, fanned.
    for (let i = -3; i <= 3; i++) { const a = i * 0.34, d = 14 + 24 * k; at(cos(a) * d - 8, sin(a) * d * 1.25, a, 1, 1, () => pop(i % 2 ? '#fff0d0' : '#7fd6c2', new Path2D(`M0-4.4H${17 + 8 * k}V3.6H0Z`), 2)); }
    at(0, 0, 0, 1.2 - p * 0.5, 1.2 - p * 0.5, () => { pop(GOLD, starburst(8, 25, 12, 3, t), 2.2); g.fillStyle = '#fffdf0'; g.fill(starburst(8, 15, 7, 5, t)); });
    g.lineWidth = 6 * (1 - p); g.strokeStyle = '#fffbe8'; g.stroke(disc(0, 0, 24 + p * 54));
    g.globalAlpha = 1;
  },
  super(f) {
    WAVES[f.who!](f, f.y, spring(clamp(f.p * 7)) * (1 - over(f.p, 0.94, 1)) || 0.01);
  },
  finisher(f) {
    SHOWS[f.who!].across?.(f, abs(f.x - (f.from ?? 0)), f.y);
  },
  flash(f) {
    flash(f, { left: V.off + STAGE_W / 2 - V.w / 2, w: V.w, h: V.h, floor: V.floor }, f.y);
  },
  spark({ p, w, x }) {
    const seed = floor(abs(x) * 7) % 9, k = snap(min(1, p * 2.6)), gone = clamp((p - 0.42) / 0.58), r = w * 0.62 * (0.45 + 0.6 * k);
    halo('#ffd35a', 0, 0, r * 2.2, 1 - p);
    if (gone < 1) {
      const s = 1 - gone * 0.96;
      pop('#ff7a2b', starburst(9, r * s + 1, r * 0.46 * s, seed, seed), 2.2);
      g.fillStyle = '#ffd35a';
      g.fill(starburst(9, r * 0.72 * s, r * 0.36 * s, seed + 3, seed + 0.1));
      g.fillStyle = '#fffdf0';
      g.fill(starburst(7, r * 0.46 * s, r * 0.24 * s, seed + 5, seed + 0.4));
    }
    g.globalAlpha = 1 - p;
    g.strokeStyle = '#fffbe8';
    g.lineWidth = 5 * (1 - p);
    g.beginPath();
    g.arc(0, 0, r * (0.7 + p * 1.1), 0, TAU);
    g.stroke();
    g.globalAlpha = 1;
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + grain(i + seed) * 0.7, d = r * (0.6 + p * 1.7), l = 9 * (1 - p) + 1;
      line(INK, 4.6 * (1 - p), cos(a) * d, sin(a) * d, cos(a) * (d + l), sin(a) * (d + l));
      line(i % 2 ? GOLD : '#fffbe8', 2.6 * (1 - p), cos(a) * d, sin(a) * d, cos(a) * (d + l), sin(a) * (d + l));
    }
  },
  // Blocked: cool, curved and smaller, so it never reads as a hit.
  guard({ p, w }) {
    const k = snap(min(1, p * 2.4)), gone = 1 - clamp((p - 0.4) / 0.6);
    g.globalAlpha = gone;
    halo('#a8f0dc', 0, 0, w * 0.8, 0.8);
    for (let i = 0; i < 2; i++) {
      const r = w * (0.34 + i * 0.16) * (0.6 + 0.5 * k), q = new Path2D();
      q.arc(-w * 0.16, 0, r, -0.95, 0.95);
      q.arc(-w * 0.16 - r * 0.3, 0, r * 1.02, 0.8, -0.8, true);
      q.closePath();
      pop(i ? '#6fcfba' : '#eafff8', q, 1.9);
    }
    for (let i = -2; i <= 2; i++) { const a = i * 0.42, d = w * (0.42 + 0.34 * k); line(INK, 4, cos(a) * d, sin(a) * d, cos(a) * (d + 7), sin(a) * (d + 7)); line('#eafff8', 2, cos(a) * d, sin(a) * d, cos(a) * (d + 7), sin(a) * (d + 7)); }
    g.globalAlpha = 1;
  },
  dust({ p, w, y }) {
    const k = snap(p), foot = y;
    g.globalAlpha = 1 - ease(p);
    for (const d of [-1, 1]) puff('#d9c4a4', '#fff3dc', [[d * w * (0.2 + 0.5 * k), foot - 5 - p * 5, 7 * (1 - p * 0.5)], [d * w * (0.36 + 0.62 * k), foot - 4 - p * 9, 5.4 * (1 - p * 0.5)], [d * w * (0.08 + 0.34 * k), foot - 4, 6 * (1 - p * 0.6)], [d * w * (0.5 + 0.78 * k), foot - 3 - p * 3, 3.4 * (1 - p * 0.6)]], 1.5);
    g.globalAlpha = 1;
  },
  // The end of a match. Down it comes, once, and everybody hears.
  bell({ p, t, w, h }) {
    const s = min(w / 160, h / 180), out = 1 - clamp((p - 0.88) / 0.12), rung = clamp((p - 0.16) / 0.84), hit = p >= 0.16;
    const fall0 = clamp(p / 0.16), drop = hit ? 0 : (1 - fall0 * fall0) * -330 * s, swing = hit ? sin(rung * 26) * 0.34 * exp(-rung * 2.6) : 0;
    g.globalAlpha = out;
    if (hit) {
      // Rays, turning.
      const R = 330 * s * snap(min(1, rung * 3)), beam = g.createRadialGradient(0, 0, 20 * s, 0, 0, max(1, R));
      beam.addColorStop(0, '#fff3c0dd');
      beam.addColorStop(0.5, '#ffc83d77');
      beam.addColorStop(1, '#ffc83d00');
      g.fillStyle = beam;
      g.beginPath();
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + t * 0.25; g.moveTo(0, 0); g.arc(0, 0, R, a, a + 0.19); }
      g.fill();
      halo('#ffe08a', 0, 0, 190 * s, 0.9);
      for (const at1 of [0, 0.2, 0.42]) {
        const u = clamp((rung - at1) / 0.5);
        if (u <= 0 || u >= 1) continue;
        g.lineWidth = (1 - u) * 13 * s + 4;
        g.globalAlpha = out * (1 - u);
        g.strokeStyle = INK;
        g.beginPath();
        g.arc(0, 0, (46 + 270 * snap(u) * 0.95) * s, 0, TAU);
        g.stroke();
        g.lineWidth = (1 - u) * 13 * s;
        g.strokeStyle = '#fff3c0';
        g.stroke();
      }
      g.globalAlpha = out;
      // Streamers, then confetti, thrown up and out and let fall.
      for (let i = 0; i < 6; i++) {
        const d = i % 2 ? 1 : -1, a = -PI / 2 + d * (0.5 + (i >> 1) * 0.42), far = 150 * s * snap(min(1, rung * 2)), q = new Path2D();
        for (let j = 0; j <= 16; j++) { const u = j / 16, wv = sin(u * 12 + t * 5 + i) * 7 * s; q[j ? 'lineTo' : 'moveTo'](cos(a) * far * (0.5 + u) - sin(a) * wv, sin(a) * far * (0.5 + u) + cos(a) * wv + u * u * rung * 210 * s); }
        g.strokeStyle = INK;
        g.lineWidth = 8 * s;
        g.stroke(q);
        g.strokeStyle = CONFETTI[i];
        g.lineWidth = 4.6 * s;
        g.stroke(q);
      }
    }
    at(0, drop - 80 * s, swing, s * 1.12, s * 1.12, () => {
      line(INK, 9, 0, -20, 0, -500);
      line('#c9a86a', 5, 0, -20, 0, -500);
      const was = { res, edition, lit };
      pen({ res: step(zoomOf(g)), edition: 'fx', lit: 1, inking: true });
      stamp('finale', [-104, -44, 208, 206], [BELL, 'M-16-30H16V-4H-16Z'], () => {}, 1);
      pen({ inking: false });
      stamp('finale', [-104, -44, 208, 206], [], () => {
        solid(metals.iron, 'M-14 126H14V152H-14Z', 6, 2.4);
        solid(metals.brass, 'M-16-30H16V-4H-16Z', 6, 2.4);
        solid(['#f0ac35', '#a5592a', '#fff0a8'], BELL, 19, 2.4);
        curve('#a5592a', 5, 'M-49 32Q0 44 49 32M-50 42Q0 54 50 42M-65 107Q0 123 65 107');
        curve('#fff0a8', 3, 'M-49 36Q0 48 49 36M-65 111Q0 127 65 111M-31 10Q0 18 31 10');
        cut('#a5592a', 'M-40 98L-14 62 0 77 12 66 40 98Q0 108-40 98Z');
        oval('#fff6cf', 18, 62, 7);
        cut('#fffbe899', 'M-34 4Q-43 20-43 40-44 76-52 98L-40 102Q-34 60-32 40-30 14-22 2Z');
      }, 1);
      pen(was);
      // A bow the size of a person.
      const red = P('M0-22C-20-44-52-40-46-20-44-6-20-8 0-18 20-8 44-6 46-20 52-40 20-44 0-22ZM-6-18L-26 18-14 14-8 24 2-14 12 24 18 14 30 16 8-18Z');
      pop('#d8402a', red, 2.6);
      cut('#ff8a5c', 'M-6-26C-20-38-40-36-40-26-30-32-18-28-6-26ZM6-26C20-38 40-36 40-26 30-32 18-28 6-26Z');
      oval('#d8402a', 0, -19, 8, 7, 2.4);
    });
    if (hit) for (let i = 0; i < 64; i++) {
      const a = -PI / 2 + (grain(i) - 0.5) * 2.7, v = (150 + grain(i + 70) * 260) * s, u = rung * 2.1, x = cos(a) * v * (1 - exp(-u * 1.7)) + sin(t * 3 + i) * 5, y = sin(a) * v * (1 - exp(-u * 1.7)) + u * u * 62 * s * (0.7 + grain(i + 9) * 0.6);
      at(x, y, t * (3 + grain(i + 5) * 5) + i, 1, abs(cos(t * (5 + grain(i) * 4) + i)) * 0.85 + 0.15, () => {
        rect(INK, -4.6 * s, -3.2 * s, 9.2 * s, 6.4 * s);
        rect(CONFETTI[i % 6], -3.4 * s, -2.1 * s, 6.8 * s, 4.2 * s);
      });
    }
    if (hit && rung < 0.1) { g.globalAlpha = (1 - rung / 0.1) * 0.8; halo('#ffffff', 0, 0, 280 * s); }
    g.globalAlpha = 1;
  },
};
// Tick, on one side; tock, on the other.
function ticking(d: number, r: number) {
  const q = new Path2D();
  q.arc(0, -30, r, d > 0 ? -0.5 : PI - 0.5, d > 0 ? 0.5 : PI + 0.5);
  cord('#fff3d6', 2.4, q, 1.6);
}
function fx(c: Brush, f: Fx) {
  if (!press) return;
  pen({ g: c, inking: false, unit: 1, lit: 1, ground: Infinity });
  c.save();
  c.lineJoin = c.lineCap = 'round';
  // Things that fly are drawn flying right. Falling ones do not care.
  if (f.kind !== 'stone' && f.kind !== 'bell' && f.kind !== 'dust' && f.kind !== 'flash') c.scale(f.face, 1);
  FX[f.kind](f);
  c.restore();
}

const CAST: Record<FighterId, Cast> = { marlow, tika, bo, yew, rook, pepper, nils, warden };

// ── On stage ────────────────────────────────────────────────────────────────

const boards: HTMLCanvasElement[] = [];
function board(i: number, w: number, h: number) {
  const s = (boards[i] ??= sheet(w, h));
  if (s.width < w || s.height < h) {
    s.width = max(s.width, w);
    s.height = max(s.height, h);
  }
  const c = s.getContext('2d')!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, w, h);
  c.lineJoin = c.lineCap = 'round';
  return c;
}

// Poses arrive as hard cuts. A few hundredths of a second between them is all it takes to join up.
interface Memory { pose: Pose; t: number; since: number; from: Frame; now: Frame }
const memory = new Map<string, Memory>();
function settle(key: string, pose: Pose, t: number, f: Frame): Frame {
  const m = memory.get(key);
  if (!m || t < m.t || t - m.t > 0.25) {
    memory.set(key, { pose, t, since: -9, from: f, now: f });
    return f;
  }
  if (m.pose !== pose) {
    // Whole turns do not count: carry on from wherever the tumble had got to.
    m.from = { ...m.now, spin: m.now.spin + round((f.spin - m.now.spin) / TAU) * TAU };
    m.since = m.t;
    m.pose = pose;
  }
  m.t = t;
  const k = clamp((t - m.since) / 0.075);
  return (m.now = k < 1 ? blend(m.from, f, ease(k)) : f);
}

// The streak behind a blow: where the fist or the foot has just been.
const LIMBS: Partial<Record<Pose, 'nh' | 'na' | 'fh'>> = { punch: 'nh', lowpunch: 'nh', airpunch: 'nh', uppercut: 'nh', kick: 'na', sweep: 'na', airkick: 'na' };
function streak(r: Rig, cast: Cast) {
  const which = LIMBS[r.pose];
  if (!which || r.p < 0.33 || r.p > 0.56) return;
  const k = 1 - clamp((r.p - 0.44) / 0.12), pts: Pt[] = [];
  for (let i = 0; i <= 14; i++) {
    const p = mix(0.318, min(r.p, 0.392), i / 14);
    const q = solve(r.id, cast, { pose: r.pose, p, t: r.t }, frameOf(cast, r.pose, p, r.t), false)[which], last = pts[pts.length - 1];
    if (!last || hypot(q[0] - last[0], q[1] - last[1]) > 4) pts.push(q);
  }
  const n = pts.length - 1;
  if (n < 1) return;
  for (const [w, ink, a] of [[15, LOOKS[r.id].accent, 0.6], [9, '#fffdf0', 0.85]] as const) {
    g.globalAlpha = a * k;
    g.fillStyle = ink;
    g.beginPath();
    const edge = (i: number, s: number) => {
      const q = pts[i], b = pts[max(0, i - 1)], c = pts[min(n, i + 1)], d = max(0.01, hypot(c[0] - b[0], c[1] - b[1])), u = pow(i / n, 0.9) * w * (0.4 + 0.6 * k) * s;
      g.lineTo(q[0] - ((c[1] - b[1]) / d) * u, q[1] + ((c[0] - b[0]) / d) * u);
    };
    for (let i = 0; i <= n; i++) edge(i, 1);
    for (let i = n; i >= 0; i--) edge(i, -1);
    g.fill();
  }
  g.globalAlpha = 1;
}

interface Crop { L: number; T: number; w: number; h: number; res: number }
function figure(c: Brush, view: FighterView, light: Mood, moving: boolean, crop?: Crop) {
  const v = { ...view, p: blow(view.pose, view.p) }, cast = CAST[v.id], H = LOOKS[v.id].height;
  // A finisher is one turn for two, and its other half is told by whoever won.
  const show = v.pose === 'finisher' ? SHOWS[v.id] : v.pose === 'finished' && v.by ? SHOWS[v.by] : undefined, won = v.pose === 'finisher';
  let f = frameOf(cast, v.pose, v.p, v.t, show && (won ? show.lead : show.part));
  if (show && won) show.play?.(f, v.p, v.t);
  else if (show) show.dance?.(f, guest(v));
  if (moving) f = settle(v.id + (v.alt ? '~' : ''), v.pose, v.t, f);
  pen({ ground: max(0, v.y) / f.sy });
  const r = solve(v.id, cast, v, f, v.alt), z = zoomOf(c);
  pen({ res: crop?.res ?? step(z), lit: (light.side * v.face) as 1 | -1, edition: v.id + (v.alt ? '~' : ''), unit: 1 });
  c.save();
  c.lineJoin = c.lineCap = 'round';
  const pose = (q: Brush) => {
    q.scale(v.face * f.sx, f.sy);
    pen({ g: q });
  };
  c.save();
  pose(c);
  streak(r, cast);
  c.restore();

  // Printed on a sheet of its own first, so that the lamp can fall across the whole figure at once
  // and the heavy outline can go in behind everything.
  const L = crop?.L ?? (v.face > 0 ? -1.15 : -1.7) * H, T = crop?.T ?? -1.75 * H, w = ceil((crop?.w ?? 2.85 * H) * res), h = ceil((crop?.h ?? 2.1 * H) * res);
  const a = board(0, w, h);
  a.scale(res, res);
  a.translate(-L, -T);
  a.save();
  pose(a);
  cast.draw(r);
  a.restore();
  const over = (q: Brush, how: GlobalCompositeOperation, ink: Ink, alpha: number) => {
    q.globalCompositeOperation = how;
    q.globalAlpha = alpha;
    q.fillStyle = ink;
    q.fillRect(L, T, w / res, h / res);
  };
  const b = board(1, w, h);
  b.drawImage(boards[0], 0, 0, w, h, 0, 0, w, h);
  b.scale(res, res);
  b.translate(-L, -T);
  over(b, 'source-in', light.rim, 1);
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.globalCompositeOperation = 'destination-out';
  b.drawImage(boards[0], 0, 0, w, h, -light.side * 2 * res, (light.rise * 3 - 1.4) * res, w, h);
  if (light.tintK) over(a, 'source-atop', light.tint, light.tintK);
  const fall = a.createLinearGradient(0, -0.62 * H, 0, 0);
  fall.addColorStop(0, fade(light.foot, 0));
  fall.addColorStop(1, fade(light.foot, light.footK));
  over(a, 'source-atop', fall, 1);
  a.globalAlpha = light.rimK;
  a.globalCompositeOperation = 'source-atop';
  a.setTransform(1, 0, 0, 1, 0, 0);
  a.drawImage(boards[1], 0, 0, w, h, 0, 0, w, h);
  a.scale(res, res);
  a.translate(-L, -T);
  if (v.flash) over(a, 'source-atop', '#fffbe8', 0.72);
  a.globalAlpha = 1;
  a.globalCompositeOperation = 'destination-over';
  pose(a);
  pen({ inking: true });
  cast.draw(r);
  pen({ inking: false, g: c });
  if (light.mirror && !crop) {
    // Wet boards and clean ice give a little of it back.
    c.save();
    c.beginPath();
    c.rect(L, v.y - 1, w / res, 27);
    c.clip();
    c.globalAlpha = light.mirror * c.globalAlpha;
    c.translate(0, v.y * 2 + 1);
    c.scale(1, -0.8);
    c.drawImage(boards[0], 0, 0, w, h, L, T, w / res, h / res);
    c.restore();
  }
  c.drawImage(boards[0], 0, 0, w, h, L, T, w / res, h / res);
  pose(c);
  cast.shine?.(r);
  c.restore();
  return r;
}

function shadow(c: Brush, v: FighterView, light: Mood) {
  const H = LOOKS[v.id].height, k = 1 / (1 + max(0, v.y) / 60), flat = v.pose === 'down' || v.pose === 'fall' ? 1.9 : 1;
  c.save();
  c.fillStyle = light.shadow;
  c.globalAlpha *= 0.5 * k;
  c.beginPath();
  c.ellipse(-light.side * 5, v.y + 3, LOOKS[v.id].width * 0.86 * flat * (0.6 + 0.4 * k), 6.5 * (0.6 + 0.4 * k), 0, 0, TAU);
  c.fill();
  c.restore();
}

// Stars over whoever is waiting for the bell.
function giddy(c: Brush, r: Rig, face: number) {
  pen({ g: c, unit: 1 });
  for (const front of [false, true]) for (let i = 0; i < 5; i++) {
    const a = r.t * 3.2 + (i / 5) * TAU, z = sin(a);
    if (z > 0 !== front) continue;
    const x = (r.neck[0] + sin(r.head) * 26) * face + cos(a) * 21, y = r.neck[1] - 36 + z * 6;
    at(x, y, r.t * 2 + i, 1, 1, () => {
      const q = P(STAR5);
      const s = front ? 0.62 : 0.46;
      g.scale(s, s);
      g.lineWidth = 6;
      g.strokeStyle = INK;
      g.stroke(q);
      g.fillStyle = front ? GOLD : '#d9862e';
      g.fill(q);
    });
  }
}

// A full meter: they stand in a pool of light, and it rises off them.
function brimming(c: Brush, v: FighterView) {
  const W = LOOKS[v.id].width, H = LOOKS[v.id].height, ink = LOOKS[v.id].accent, beat = 0.5 + 0.5 * sin(v.t * 4);
  pen({ g: c, unit: 1, inking: false });
  c.save();
  c.translate(0, v.y + 2);
  c.save();
  c.scale(1, 0.24);
  halo('#ffd05c', 0, 0, W * 1.7, 0.85);
  c.lineWidth = 3 + beat * 2;
  c.strokeStyle = '#ffe9a0';
  c.beginPath();
  c.arc(0, 0, W * (1 + beat * 0.07), 0, TAU);
  c.stroke();
  c.restore();
  halo('#ffc83d', 0, -H * 0.45, H * 0.72, 0.36 + beat * 0.12);
  for (let i = 0; i < 7; i++) {
    const u = loop(v.t * 0.7 + grain(i), 1), x = (grain(i + 5) * 2 - 1) * W * 0.95;
    c.globalAlpha = sin(u * PI);
    glint(x, -u * H * 1.15, 3 + grain(i + 2) * 3.4, i % 2 ? '#fff3c0' : ink, u * 2);
  }
  c.restore();
}

const guest = (v: FighterView): Guest => ({ id: v.id, p: v.p, t: v.t, H: LOOKS[v.id].height, W: LOOKS[v.id].width, D: apart(v.by!, v.id), torso: CAST[v.id].build.torso, face: v.face });
// The loser's half of a finisher: what stands behind them, them, what they have on, what is in front.
function treated(c: Brush, v: FighterView) {
  const show = SHOWS[v.by!], s = guest(v), lift = show.lift?.(s) ?? 0, low = show.hide ? show.hide(s) : 0;
  const layer = (sx: number, sy: number, draw: () => void) => {
    c.save();
    c.lineJoin = c.lineCap = 'round';
    c.scale(sx, sy);
    pen({ g: c, unit: 1, inking: false, lit: (mood.side * v.face) as 1 | -1, ground: Infinity, res: step(zoomOf(c)) });
    draw();
    c.restore();
  };
  layer(v.face, 1, () => show.behind?.(s));
  let r: Rig | null = null;
  if (low !== null) {
    c.save();
    c.translate(0, -lift);
    c.save();
    if (low) {
      c.beginPath();
      c.rect(-400, -900, 800, 900 - low);
      c.clip();
    }
    r = figure(c, { ...v, y: v.y + lift }, mood, true);
    c.restore();
    const { f } = r;
    layer(v.face * f.sx, f.sy, () => show.worn?.(r!, s));
    c.restore();
  }
  layer(v.face, 1, () => show.front?.(s, r));
}

function fighter(c: Brush, v: FighterView) {
  if (!press) return;
  c.save();
  shadow(c, v, mood);
  if (v.full) brimming(c, v);
  if (v.pose === 'finished' && v.by) treated(c, v);
  else {
    const r = figure(c, v, mood, true);
    if (v.pose === 'dizzy') giddy(c, r, v.face);
  }
  c.restore();
}

// Where to look, from the base of the neck, and how much to take in.
const FRAMING: Record<FighterId, readonly [x: number, y: number, span: number]> = {
  marlow: [3, -12, 50], tika: [2, -11, 46], bo: [2, -8, 52], yew: [2, -13, 60], rook: [2, -14, 50], pepper: [1, -21, 64], nils: [2, -12, 52], warden: [2, -9, 74],
};
const faces = new Map<string, HTMLCanvasElement>();
function portrait(c: Brush, id: FighterId, size: number, alt = false) {
  if (!press) return;
  const px = ceil(size * min(3, zoomOf(c))), key = `${id}${alt ? '~' : ''}${px}`;
  let s = faces.get(key);
  if (!s) {
    const look = LOOKS[id], cast = CAST[id], [dx, dy, span] = FRAMING[id], k = px / span;
    s = sheet(px, px);
    const q = s.getContext('2d')!;
    // A burst of rays behind the head, the way fairground bills do it.
    const back = alt ? inks(look.main, '#1f3a40', 0.55) : look.main;
    pen({ g: q, unit: 1, inking: false });
    rect(back, 0, 0, px, px);
    q.save();
    q.translate(px * 0.5, px * 0.5);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.1; poly(inks(back, look.accent, 0.24), 0, 0, cos(a) * px, sin(a) * px, cos(a + 0.22) * px, sin(a + 0.22) * px); }
    halo(look.accent, 0, -px * 0.04, px * 0.62, 0.75);
    q.restore();
    const pose = 'idle', f = frameOf(cast, pose, 0, 0.3), n = solve(id, cast, { pose, p: 0, t: 0.3 }, f, alt).neck;
    const L = n[0] + dx - span / 2, T = n[1] + dy - span / 2;
    q.scale(k, k);
    q.translate(-L, -T);
    figure(q, { id, pose, p: 0, t: 0.3, face: 1, y: 0, flash: false, alt }, STUDIO, false, { L: L - 6, T: T - 6, w: span + 12, h: span + 12, res: min(8, k) });
    if (faces.size > 60) faces.clear();
    faces.set(key, s);
  }
  c.drawImage(s, 0, 0, size, size);
}

function emblem(c: Brush, id: FighterId, size: number) {
  if (!press) return;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.translate(size / 2, size / 2);
  c.scale(size / 100, size / 100);
  pen({ g: c, unit: 1, inking: false, lit: 1, ground: Infinity, res: step(zoomOf(c)) });
  EMBLEMS[id]();
  c.restore();
}

export const art: FighterArt = { stage, fighter, fx, portrait, emblem };
