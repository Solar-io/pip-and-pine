import { sections, type Id } from '../contract';
import type { Strike, Voice } from './voices';
import { brookCues } from '../action/brook';
import { runnerCues } from '../runner/cues';
import { anglerCues } from '../angler/cues';
import { rumbleCues, type Hearing } from '../rumble/cues';
import type { Angler } from '../angler/types';
import type { Run } from '../runner/model';
import type { Cue, Heard } from '../mudpie/cues';
import { bigTableCue } from './table-cues';

// The slice of a saved position that tells us what a move actually did.
type Position = {
  cells?: number[];
  open?: number[];
  bombs?: number[];
  flags?: number[];
  shots?: number[][];
  fleets?: number[][][];
};

// Short phrases: [voice, pitch, level, delay].
type Note = [Voice, number, number, number?];
const phrase = (play: Strike, notes: Note[]) => notes.forEach(([v, hz, level, delay]) => play(v, hz, level, delay));

const named: Record<string, Note[]> = {
  land: [['stone', 520, .12], ['skin', 130, .07, .006]],
  hop: [['marimba', 520, .08], ['marimba', 660, .06, .07]],
  home: [['marimba', 523, .09], ['marimba', 659, .08, .08], ['bell', 784, .07, .17]],
  splash: [['splash', 300, .13], ['marimba', 390, .05, .1], ['marimba', 310, .04, .19]],
  mud: [['splash', 170, .11], ['skin', 70, .1, .02]],
  pay: [['coin', 1100, .08], ['coin', 1320, .07, .06], ['coin', 1180, .06, .13]],
  stamp: [['skin', 110, .13], ['paper', 420, .09, .03]],
  shortcut: [['spark', 520, .08], ['bell', 880, .06, .09], ['bell', 1175, .05, .18]],
  win: [['bell', 659, .08], ['bell', 831, .07, .11], ['bell', 988, .07, .22]],
  build: [['wood', 300, .13], ['wood', 420, .1, .09], ['stone', 500, .09, .2]],
  upgrade: [['wood', 380, .1], ['bell', 660, .07, .08], ['bell', 990, .06, .16]],
  sell: [['coin', 1320, .08], ['coin', 990, .07, .07]],
  target: [['wood', 720, .07]],
  // A spinning wheel: clicks that slow to a stop.
  wheel: [0, .07, .15, .24, .35, .48, .64, .84, 1.1].map((delay, i): Note => ['wood', i % 2 ? 660 : 760, .09 - i * .005, delay]),
};

const changed = (a: number[], b: number[]) => b.reduce((n, v, i) => n + Number(v !== a[i]), 0);
const held = (cells: number[]) => cells.reduce((n, v) => n + Number(v !== 0), 0);

// Sounds that need to know what the move did. False falls through to the table's usual material.
function outcome(id: Id, before: Position, after: Position, play: Strike) {
  if (id === 'fleet' && before.shots && after.shots && after.fleets) {
    const side = after.shots.findIndex((shots, k) => shots.length > before.shots![k].length);
    if (side < 0) return false;
    const fired = after.shots[side];
    const ship = after.fleets[1 - side].find((boat) => boat.includes(fired.at(-1)!));
    play('spark', 300, .07);
    if (!ship) phrase(play, [['splash', 320, .12, .16], ['marimba', 250, .04, .3]]);
    else {
      phrase(play, [['boom', 80, .12, .16], ['crash', 150, .09, .17]]);
      if (ship.every((square) => fired.includes(square))) phrase(play, [['horn', 196, .08, .42], ['horn', 147, .09, .62]]);
    }
    return true;
  }
  if (id === 'mines' && before.open && after.open) {
    const opened = after.open.length - before.open.length;
    if (after.open.some((i) => after.bombs?.includes(i))) phrase(play, [['boom', 68, .14], ['crash', 110, .11, .02]]);
    else if (opened > 3) for (let k = 0; k < 5; k++) play('marimba', 390 * 2 ** (k / 6), .055, k * .045);
    else if (opened > 0) phrase(play, [['stone', 620, .09]]);
    else if ((after.flags?.length ?? 0) !== (before.flags?.length ?? 0)) phrase(play, [['wood', 540, .09], ['paper', 640, .05, .03]]);
    else return false;
    return true;
  }
  const a = before.cells, b = after.cells;
  if (!a || !b || a.length !== b.length) return false;
  const moved = changed(a, b);
  if (!moved) return false;
  if (id === 'kalah') {
    // One pebble click for each pit that received seeds, then a brighter one for a capture.
    const pits = Math.min(8, b.reduce((n, v, i) => n + Number(v > a[i]), 0));
    for (let k = 0; k < pits; k++) play('stone', 560 + (k % 3) * 70, .09, k * .075);
    if (b.filter((v, i) => v === 0 && a[i] > 0).length > 1) play('bell', 784, .06, pits * .075);
  } else if (id === 'four') phrase(play, [['wood', 620, .08], ['wood', 440, .1, .1], ['skin', 120, .09, .17]]);
  else if (id === 'reversi') {
    play('stone', 520, .11);
    for (let k = 1; k < Math.min(moved, 7); k++) play('wood', 420 + k * 55, .06, k * .065);
  } else if (id === 'dots') {
    play('paper', 640, .1);
    play('wood', 760, .05, .05);
  } else if (id === 'tictactoe') phrase(play, [['paper', 720, .1], ['paper', 560, .08, .09]]);
  else if (id === 'gomoku') phrase(play, [['stone', 660, .13]]);
  else if (['checkers', 'chess', 'morris'].includes(id)) {
    if (held(b) < held(a)) phrase(play, [['wood', 480, .12], ['wood', 300, .13, .08], ['skin', 120, .1, .085]]);
    else phrase(play, [['wood', id === 'chess' ? 330 : 390, .12], ['skin', 150, .08, .008]]);
  } else return false;
  return true;
}

export function tableCue(id: Id, action: unknown, play: Strike, before?: unknown, after?: unknown) {
  // A timed table checkpoints on blur, even if the player hasn't touched anything.
  if (id === 'dewdrop' && (action as { type?: string } | null)?.type !== 'word') return;
  if (before && after && bigTableCue(id, action, play, before, after)) return;
  const kind = typeof action === 'string' ? action : (action as { type?: string } | null)?.type;
  if (action === 'roll' && (id === 'pebble' || id === 'backgammon' || sections['Dice games'].some((k) => k === id))) {
    // A pair of hard edges skips across the tray, then rocks to a stop.
    play('paper', 330, .08);
    const hits = id === 'pig' ? [0, .081, .14, .176] : [0, .031, .088, .123, .165, .194, .216];
    hits.forEach((delay, i) => {
      play('wood', [540, 770, 460, 670, 610, 495, 725][i], .17 - i * .016, delay);
      play('skin', 170, .072 - i * .007, delay);
    });
  } else if (kind && Object.hasOwn(named, kind)) phrase(play, named[kind]);
  else if (before && after && outcome(id, before as Position, after as Position, play)) return;
  else if (id === 'post' || sections['Card games'].some((k) => k === id)) {
    play('paper', 490, .135);
    play('paper', 770, .085, .036);
    play('wood', 275, .085, .075);
  } else if (['jewels', 'mahjong', 'lights', 'cove', 'dewdrop'].includes(id)) {
    play('glass', 790, .092);
    play('glass', 1185, .047, .043);
  } else {
    play('wood', id === 'kalah' ? 510 : 350, .123);
    play('skin', 155, .086, .009);
  }
}

// A new round: a riffle for cards, pieces tipped out for everything else.
export function dealCue(id: Id, play: Strike) {
  if (sections['Card games'].some((k) => k === id) || id === 'post')
    for (let k = 0; k < 6; k++) play('paper', 430 + (k % 2) * 260, .085, k * .058);
  else for (let k = 0; k < 4; k++) play('wood', [390, 520, 450, 610][k], .09, k * .075);
}

export type Ending = 'win' | 'lose' | 'draw';
export function endCue(ending: Ending, play: Strike) {
  if (ending === 'win') {
    phrase(play, [['marimba', 523, .1], ['marimba', 659, .1, .12], ['marimba', 784, .1, .24],
      ['bell', 1047, .09, .4], ['pad', 523, .05, .4], ['pad', 659, .04, .4]]);
  } else if (ending === 'lose') {
    phrase(play, [['reed', 392, .09], ['reed', 330, .09, .2], ['reed', 262, .1, .44], ['bass', 87, .1, .44]]);
  } else phrase(play, [['felt', 440, .09], ['felt', 440, .08, .18], ['felt', 523, .08, .36]]);
}

// The host reuses a mutable state object. Sample scalar changes and new burst
// identities only; never edit the save or play the same hit for every frame.
type Frame = {
  speed?: number;
  action?: { flash: number; message: string };
  lives?: number;
  drift?: number;
  hearts?: number;
  hull?: number;
  hp?: number;
  fx?: { hot: boolean }[];
  prints?: { ink: number }[];
  leap?: number;
  jump?: number;
  score?: number;
  lines?: number;
  snakes?: { body: number[] }[];
  live?: boolean;
  dive?: {age:number} | null;
  taken?: number;
  guard?: boolean;
  reach?: boolean;
  hands?: any[];
  camp?: number;
  sweep?: {bent?: boolean};
};
const ladder = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];
const pickups: Partial<Record<Id, [Voice, number]>> = {
  glow: ['bell', 660], blocks: ['glass', 740], coil: ['marimba', 520], reef: ['marimba', 620], brook: ['pluck', 587],
  star: ['coin', 900], fuse: ['coin', 780], climb: ['bell', 587],
};
// Tansy's Trail reports what happened each step.
const trail: Record<string, Note[]> = {
  jump: [['marimba', 392, .06], ['marimba', 587, .045, .045]],
  flap: [['sand', 900, .05], ['pluck', 660, .035, .02]],
  swim: [['splash', 420, .06]],
  splash: [['splash', 240, .12]],
  stomp: [['skin', 150, .12], ['wood', 500, .07, .02]],
  kick: [['wood', 620, .11], ['skin', 100, .08, .01]],
  bump: [['wood', 240, .09]],
  break: [['crash', 180, .1], ['wood', 380, .08, .03]],
  acorn: [['coin', 1240, .05], ['coin', 1660, .04, .05]],
  seal: [['bell', 784, .08], ['bell', 988, .07, .09], ['bell', 1319, .06, .18]],
  sprout: [['pluck', 330, .07], ['pluck', 440, .07, .06], ['pluck', 554, .07, .12]],
  power: [['bell', 523, .08], ['bell', 659, .07, .07], ['bell', 784, .07, .14], ['bell', 1047, .06, .21]],
  '1up': [['glass', 784, .08], ['glass', 1047, .08, .1], ['glass', 1568, .06, .2]],
  hurt: [['reed', 330, .09], ['reed', 247, .09, .1]],
  die: [['reed', 392, .09], ['reed', 311, .09, .14], ['reed', 233, .1, .3]],
  spark: [['spark', 740, .08]],
  spring: [['spark', 310, .1], ['marimba', 620, .05, .06]],
  checkpoint: [['bell', 587, .08], ['bell', 880, .07, .12]],
  goal: [['horn', 523, .08], ['horn', 659, .08, .12], ['horn', 784, .09, .24], ['bell', 1047, .06, .36]],
  pipe: [['wood', 200, .1], ['wood', 150, .09, .09]],
  charge: [['horn', 147, .1]],
  crash: [['crash', 90, .18], ['skin', 60, .12, .02]],
  roar: [['horn', 110, .12], ['reed', 104, .08, .04]],
  bossHit: [['crash', 160, .14], ['bell', 440, .07, .06]],
  geyser: [['splash', 300, .11], ['sand', 1400, .05, .04]],
  crumble: [['wood', 180, .09], ['wood', 120, .07, .06]],
  parcel: [['pluck', 587, .08], ['bell', 880, .06, .08]],
};

// Mudpie Derby: knocks and prizes as phrases, over an engine that follows your speed.
const derby: Record<Cue, Note[]> = {
  light: [['wood', 440, .13], ['marimba', 392, .08]],
  go: [['horn', 784, .13], ['bell', 1175, .06, .02]],
  lap: [['bell', 784, .06], ['bell', 988, .05, .09]],
  last: [['bell', 988, .07], ['bell', 988, .06, .13], ['bell', 1319, .06, .26]],
  jump: [['spark', 330, .07]],
  land: [['skin', 100, .15], ['sand', 380, .06, .01]],
  thump: [['skin', 72, .22], ['crash', 120, .08, .01], ['sand', 320, .08, .03]],
  ready: [['glass', 1175, .06]],
  boost: [['spark', 520, .13], ['horn', 659, .07, .03], ['paper', 640, .1]],
  wall: [['wood', 170, .15], ['stone', 260, .07, .02]],
  bump: [['crash', 190, .11], ['skin', 92, .11]],
  crush: [['wood', 300, .14], ['wood', 410, .11, .04], ['wood', 240, .1, .09]],
  coin: [['coin', 1180, .07], ['coin', 1480, .06, .06]],
  bottle: [['glass', 660, .08], ['spark', 760, .09, .05]],
  splash: [['splash', 320, .13]],
  squelch: [['splash', 170, .1], ['skin', 66, .09, .02]],
  reset: [['horn', 330, .07], ['horn', 440, .07, .11]],
  spanner: [['stone', 640, .1], ['stone', 760, .09, .09], ['bell', 988, .05, .2]],
  win: [['horn', 523, .1], ['horn', 659, .1, .13], ['horn', 784, .11, .26], ['bell', 1047, .08, .4], ['horn', 1047, .09, .4]],
  home: [['horn', 523, .08], ['horn', 659, .08, .14], ['bell', 784, .05, .28]],
};
function derbyCues() {
  let motor = 0, was = 70, scrub = 0;
  return (s: Heard, now: number, play: Strike) => {
    for (const cue of s.cues) phrase(play, derby[cue]);
    if (!s.live) return;
    if (now >= motor) {
      // The same short crossfaded revs as Pine Rally, higher and lighter; free wheels race in the air.
      const hz = 58 + s.speed * 2.5 + (s.air ? 34 : 0) + (s.nitro ? 18 : 0);
      play('motor', (hz + was) / 2, .046);
      was = hz;
      motor = now + .17 * 96 / hz;
    }
    if (now >= scrub && (s.sliding || s.nitro)) {
      play(s.nitro ? 'paper' : 'sand', s.nitro ? 430 : 560, s.nitro ? .06 : .036);
      scrub = now + (s.nitro ? .1 : .07);
    }
  };
}

// Rustwood's guns fire several times a second, so theirs are short and quiet.
const ranger: Record<string, Note[]> = {
  'shot-pebble': [['wood', 640, .035]],
  'shot-fan': [['sand', 700, .05], ['wood', 520, .03]],
  'shot-beam': [['spark', 1100, .05]],
  'shot-seeker': [['glass', 880, .035]],
  'shot-blaze': [['sand', 300, .02]],
  eshot: [['wood', 200, .05]],
  jump: [['marimba', 330, .05], ['marimba', 494, .035, .04]],
  land: [['skin', 110, .06]],
  hit: [['stone', 420, .05]],
  clang: [['stone', 900, .035]],
  boom: [['crash', 200, .09], ['skin', 90, .07, .01]],
  bigboom: [['crash', 90, .14], ['skin', 60, .12, .02]],
  crate: [['wood', 380, .1], ['coin', 900, .06, .05]],
  pickup: [['bell', 659, .08], ['bell', 988, .07, .07]],
  hurt: [['reed', 330, .09], ['reed', 247, .09, .1]],
  die: [['reed', 392, .09], ['reed', 311, .09, .14], ['reed', 233, .1, .3]],
  checkpoint: [['bell', 587, .08], ['bell', 880, .07, .12]],
  warn: [['horn', 196, .07], ['horn', 196, .07, .16]],
  roar: [['horn', 110, .12], ['reed', 104, .08, .04]],
  bossHit: [['stone', 260, .08], ['bell', 440, .035, .01]],
  gate: [['skin', 70, .14], ['wood', 180, .1, .06]],
  crack: [['wood', 280, .07]],
  collapse: [['crash', 260, .07]],
  quake: [['skin', 55, .13]],
  thunder: [['crash', 60, .12], ['skin', 45, .1, .05]],
  gust: [['splash', 120, .07]],
};

// Pearl Rush: pearls come thick and fast, so theirs is the shortest.
const river: Record<string, Note[]> = {
  pearl: [['glass', 1319, .03]],
  big: [['bell', 784, .08], ['bell', 988, .07, .08], ['bell', 1319, .07, .16]],
  jump: [['marimba', 440, .05], ['marimba', 660, .035, .04]],
  land: [['skin', 120, .04]],
  swim: [['splash', 420, .05]],
  splash: [['splash', 240, .1]],
  roll: [['sand', 500, .05]],
  charge: [['reed', 220, .05], ['reed', 330, .04, .05]],
  dash: [['splash', 700, .09], ['sand', 900, .06, .03]],
  boost: [['splash', 900, .08], ['pluck', 880, .05, .03]],
  spring: [['pluck', 330, .08], ['pluck', 660, .07, .05]],
  loop: [['marimba', 523, .05], ['marimba', 784, .045, .07], ['marimba', 1047, .04, .14]],
  slip: [['reed', 330, .05], ['reed', 220, .05, .08]],
  shield: [['glass', 660, .07], ['glass', 990, .06, .07]],
  bubble: [['glass', 523, .06], ['glass', 784, .05, .05]],
  breath: [['wood', 300, .08]],
  sink: [['splash', 320, .05]],
  stamp: [['stone', 110, .08]],
  pop: [['wood', 380, .09], ['bell', 880, .04, .03]],
  scatter: [['glass', 1175, .06], ['glass', 988, .05, .04], ['glass', 784, .05, .08]],
  hurt: [['reed', 330, .09], ['reed', 247, .09, .1]],
  die: [['reed', 392, .09], ['reed', 311, .09, .14], ['reed', 233, .1, .3]],
  checkpoint: [['bell', 587, .08], ['bell', 880, .07, .12]],
  goal: [['bell', 659, .08], ['bell', 880, .08, .1], ['bell', 1319, .07, .2]],
  warn: [['horn', 196, .07], ['horn', 196, .07, .16]],
  roar: [['horn', 110, .12], ['reed', 104, .08, .04]],
  throw: [['wood', 200, .07]],
  jet: [['splash', 160, .1]],
  bossHit: [['stone', 260, .08], ['bell', 440, .035, .01]],
  bigboom: [['crash', 90, .14], ['skin', 60, .12, .02]],
};

// Thunderbell: soft thumps and wooden knocks, and one very large bell.
const bout: Record<string, Note[]> = {
  swing: [['sand', 620, .03]],
  jump: [['marimba', 300, .045]],
  land: [['skin', 110, .05]],
  hit: [['skin', 160, .1], ['wood', 320, .06, .01]],
  bighit: [['skin', 90, .13], ['wood', 210, .09, .01], ['crash', 180, .05, .02]],
  guard: [['wood', 620, .05]],
  grab: [['sand', 340, .08]],
  throw: [['skin', 70, .13], ['crash', 120, .07, .03]],
  thud: [['skin', 60, .1]],
  special: [['reed', 392, .06], ['reed', 587, .05, .07]],
  vanish: [['sand', 900, .08], ['glass', 660, .04, .05]],
  projectile: [['spark', 520, .07]],
  bees: [['reed', 233, .05], ['reed', 247, .05, .06]],
  quake: [['skin', 50, .14], ['crash', 80, .08, .02]],
  ice: [['glass', 1200, .05], ['sand', 800, .04, .03]],
  toll: [['bell', 196, .11]],
  stone: [['stone', 180, .08]],
  flame: [['sand', 260, .09]],
  hook: [['wood', 900, .06]],
  parry: [['bell', 880, .07], ['wood', 500, .06]],
  snare: [['sand', 220, .07], ['marimba', 196, .04, .05]],
  trap: [['wood', 700, .05], ['wood', 700, .05, .14]],
  lob: [['sand', 480, .06]],
  geyser: [['splash', 240, .1]],
  stamp: [['skin', 45, .14], ['stone', 140, .07, .02]],
  super: [['horn', 392, .1], ['horn', 587, .09, .12], ['crash', 120, .07, .2]],
  finisher: [['marimba', 523, .08], ['marimba', 659, .07, .12], ['marimba', 784, .07, .24], ['marimba', 1046, .06, .36]],
  round: [['horn', 294, .07], ['horn', 392, .07, .18]],
  fight: [['horn', 523, .1], ['skin', 90, .1]],
  ko: [['crash', 140, .09], ['bell', 330, .08, .1]],
  time: [['bell', 440, .09], ['bell', 440, .08, .28]],
  bell: [['bell', 196, .14], ['bell', 147, .12, .5], ['bell', 196, .11, 1.1], ['coin', 1320, .03, .3], ['coin', 1760, .025, .7]],
};

// Overcrest: the race raises a cue for each thing that happens to the car.
const road: Record<string, Note[]> = {
  count: [['wood', 520, .1]],
  go: [['horn', 523, .11], ['bell', 1046, .06, .02]],
  drift: [['sand', 420, .07], ['splash', 200, .03]],
  nitro: [['spark', 260, .08], ['sand', 900, .07, .03]],
  ramp: [['spark', 400, .06]],
  roll: [['reed', 392, .05], ['reed', 523, .05, .08], ['reed', 659, .05, .16]],
  spin: [['bell', 784, .07], ['bell', 1175, .06, .09]],
  land: [['skin', 80, .11]],
  bottle: [['glass', 990, .07], ['glass', 1320, .05, .07]],
  near: [['sand', 700, .06]],
  shove: [['wood', 180, .1], ['skin', 120, .07]],
  takedown: [['crash', 150, .1], ['bell', 523, .07, .08]],
  wreck: [['boom', 68, .13], ['crash', 110, .11, .03]],
  ram: [['boom', 68, .13], ['crash', 110, .11, .03]],
  scrape: [['sand', 1100, .05]],
  shortcut: [['bell', 880, .06], ['bell', 1175, .05, .09]],
  finish: [['bell', 659, .08], ['bell', 831, .07, .11], ['bell', 988, .07, .22]],
  star: [['glass', 1175, .07, .12], ['glass', 1480, .07, .22], ['bell', 1760, .08, .32]],
};

// Brook Hop: each friend says hello in its own voice, and each animal is heard before it matters.
const valley: Record<string, Note[]> = {
  robin: [['glass', 1568, .06], ['glass', 1976, .05, .07], ['glass', 1760, .05, .14]],
  hedgehog: [['marimba', 294, .08], ['marimba', 370, .07, .08]],
  otter: [['splash', 520, .07], ['pluck', 659, .07, .06], ['pluck', 880, .06, .12]],
  badger: [['horn', 196, .1], ['horn', 196, .09, .16]],
  beaver: [['wood', 300, .12], ['wood', 300, .1, .09], ['wood', 420, .09, .18]],
  honk: [['reed', 370, .1], ['reed', 277, .1, .12]],
  baa: [['reed', 233, .07], ['reed', 220, .07, .07], ['reed', 208, .06, .14]],
  curl: [['wood', 180, .14], ['bell', 587, .07, .05]],
  ferry: [['splash', 300, .12], ['pluck', 440, .07, .1], ['pluck', 587, .06, .18]],
  trout: [['splash', 430, .05]],
};
function brookVoices() {
  let was: ReturnType<typeof brookCues> | undefined;
  return (s: Parameters<typeof brookCues>[0], play: Strike) => {
    const is = brookCues(s);
    if (was) {
      for (const friend of is.met) if (!was.met.includes(friend)) phrase(play, valley[friend]);
      if (is.dizzy > was.dizzy) phrase(play, valley.honk);
      if (is.baa && !was.baa) phrase(play, valley.baa);
      if (is.saved > was.saved) phrase(play, valley.curl);
      // A finished level also leaves the otter behind, but puts the rabbit at home.
      if (was.carried && !is.carried && s.row !== 11) phrase(play, valley.ferry);
      if (is.trout && !was.trout) phrase(play, valley.trout);
    }
    was = is;
  };
}

export function sampler(id: Id) {
  if (id === 'overcrest')
    return (state: unknown, _now: number, play: Strike) => {
      for (const cue of new Set((state as { cues: string[] }).cues)) if (road[cue]) phrase(play, road[cue]);
    };
  if (id === 'rush')
    return (state: unknown, _now: number, play: Strike) => {
      for (const cue of new Set((state as { cues: string[] }).cues)) if (river[cue]) phrase(play, river[cue]);
    };
  if (id === 'mudpie') {
    const cue = derbyCues();
    return (state: unknown, now: number, play: Strike) => cue(state as Heard, now, play);
  }
  if (id === 'thunderbell')
    return (state: unknown, _now: number, play: Strike) => {
      for (const cue of new Set((state as { cues: string[] }).cues)) if (bout[cue]) phrase(play, bout[cue]);
    };
  if (id === 'angler') {
    const cue = anglerCues();
    return (state: unknown, _now: number, play: Strike) => cue(state as Angler, play);
  }
  if (id === 'rustwood')
    return (state: unknown, _now: number, play: Strike) => {
      for (const cue of new Set((state as { cues: string[] }).cues)) if (ranger[cue]) phrase(play, ranger[cue]);
    };
  if (id === 'tansy')
    return (state: unknown, _now: number, play: Strike) => {
      for (const cue of (state as { cues: string[] }).cues) if (trail[cue]) phrase(play, trail[cue]);
    };
  if (id === 'rumble') {
    const cue = rumbleCues();
    return (state: unknown, now: number, play: Strike) => cue(state as Hearing, now, play);
  }
  if (id === 'runner') {
    const cue = runnerCues();
    return (state: unknown, _now: number, play: Strike) => cue(state as Run, play);
  }
  let motor = 0, previousHz = 90, impact = 0, flash = 0, squeal = 0, sliding = 0;
  let last: unknown, health: number | undefined, score: number | undefined, lines = 0;
  let active = false, jumping = false;
  let diving = false, bent = false, power: number | undefined;
  let streak = 0, scored = 0;
  let foe: { bruise?: number; tell: boolean; owl: boolean; hammer: boolean } | undefined;
  const voices = id === 'brook' ? brookVoices() : undefined;
  return (state: unknown, now: number, play: Strike) => {
    const s = state as Frame;
    voices?.(s as unknown as Parameters<typeof brookCues>[0], play);
    if (id === 'rally') {
      if (now >= motor && s.speed) {
        // Short crossfaded revs; no perpetual oscillator if the host stops frames.
        const hz = 64 + s.speed * 2.15;
        play('motor', (hz + previousHz) / 2, .081);
        previousHz = hz;
        motor = now + .17 * 96 / hz;
      }
      // Tyres squeal through a drift; a tick says each spark colour is ready.
      const slide = s.drift ?? 0;
      if (slide && now >= squeal) {
        play('sand', 700 + slide * 500, .045);
        squeal = now + .09;
      }
      if ((slide >= .45 && sliding < .45) || (slide === 1 && sliding < 1)) play('glass', slide === 1 ? 1320 : 880, .08);
      sliding = slide;
      const next = s.action?.flash ?? 0;
      if (next > flash) {
        const message = s.action?.message ?? '';
        if (['Bump', 'Direct hit', 'Wipeout', 'Shockwave', 'Bramble!', 'Owl strike'].includes(message)) {
          play('crash', message === 'Bump' ? 180 : 102, .22);
          play('skin', 70, .16, .027);
        } else if (message === 'No target') play('wood', 255, .11);
        else if (message.startsWith('Got ')) {
          // The box opens: three quick rising notes.
          [523, 659, 880].forEach((hz, i) => play('marimba', hz, .1, i * .06));
        } else if (message === 'Owl overhead') {
          play('horn', 392, .09);
          play('horn', 311, .09, .24);
        } else if (message === 'Drumclap') play('boom', 90, .16);
        else {
          play('spark', 600, .12);
          play('glass', 990, .094, .066);
        }
      }
      flash = next;
      return;
    }
    if (id === 'star' && s.dive && !diving && s.dive.age < .35) {
      play('reed', 622, .09);
      play('reed', 466, .085, .12);
    }
    diving = !!s.dive;
    if (id === 'lanes' && s.sweep?.bent && !bent) {
      play('glass', 740, .085);
      play('glass', 990, .07, .08);
    }
    bent = !!s.sweep?.bent;
    const nextPower = id === 'reef' ? s.taken ?? 0 : id === 'brook' ? Number(!!s.camp) :
      id === 'fuse' ? (s.hands ?? [s]).reduce((n: number, h: any) => n + Number(!!h.guard) + Number(!!h.reach) + Number(!!h.kick) + Number(!!h.toss) + Number(!!h.speed) + (h.pots ?? 0), 0) : 0;
    if (power !== undefined && nextPower > power) {
      play('spark', 660, .09);
      play('glass', 880, .07, .065);
    }
    power = nextPower;
    // Timber Climb's warnings and blows: horns lowered, an owl overhead, the hammer, a bonk.
    if (id === 'climb') {
      const c = state as { goat?: { hp: number; mode: string }; owl?: { t: number }; hammer?: number };
      const next = { bruise: c.goat?.hp, tell: c.goat?.mode === 'tell', owl: (c.owl?.t ?? -1) >= 0, hammer: !!c.hammer };
      if (foe) {
        if (next.bruise !== undefined && foe.bruise !== undefined && next.bruise < foe.bruise) {
          play('crash', 190, .15);
          play('bell', 440, .08, .06);
        }
        if (next.tell && !foe.tell) play('reed', 118, .11);
        if (next.owl && !foe.owl) {
          play('reed', 392, .07);
          play('reed', 330, .07, .18);
        }
        if (next.hammer && !foe.hammer) play('spark', 660, .09);
      }
      foe = next;
    }
    const life = s.lives ?? s.hearts ?? s.hull ?? s.hp;
    const points = s.score ?? s.snakes?.[0]?.body.length;
    const jump = !!(s.leap || s.jump);
    const burst = s.fx?.at(-1);
    const print = s.prints?.at(-1);
    const event = print ?? burst;
    if (health !== undefined && life !== undefined && life < health) {
      play('crash', 140, .16);
      play('wood', 230, .12, .058);
    } else if (s.live && !active) {
      play('skin', 96, .13);
      play('horn', 220, .11);
      play('horn', 330, .09, .16);
    } else if (s.live === false && active && (life ?? 0) > 0) {
      [523, 659, 784].forEach((hz, k) => play('bell', hz, .075, k * .11));
    } else if (points !== undefined && score !== undefined && points > score) {
      if (id === 'blocks') play('wood', 255, .115);
      if (id !== 'blocks' || (s.lines ?? 0) > lines) {
        // Quick pickups climb a five-note ladder; a pause starts it over.
        streak = now - scored < 1.4 ? (streak + 1) % ladder.length : 0;
        scored = now;
        const [voice, base] = pickups[id] ?? ['glass', 740];
        play(voice, base * ladder[streak], .105);
        play(voice, base * ladder[streak] * 1.5, .071, .07);
      }
    } else if (event && last !== event && now >= impact) {
      impact = now + .095;
      if (print) {
        play('skin', 132, .127);
        play('wood', 420 + 98 * print.ink, .095, .012);
      } else if (id === 'fuse') play('crash', 92, .18);
      else if (id === 'star') play('spark', 370, .108);
      else play('glass', burst?.hot ? 990 : 660, .093);
    } else if (jump && !jumping) play('spark', id === 'brook' ? 520 : 385, .083);
    health = life;
    active = !!s.live;
    score = points;
    lines = s.lines ?? 0;
    last = event;
    jumping = jump;
  };
}
