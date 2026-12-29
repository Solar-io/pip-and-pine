// Shared by the run-and-gun tests: the lazy ways of playing, and a boss to try them on.
import { TILE } from '../src/side/art';
import { frame } from '../src/side/camera';
import type { Weapon } from '../src/side/gun/contract';
import { still, type GunPad } from '../src/side/gun/input';
import { ARENA, feet, parseStage, type StageDef } from '../src/side/gun/parse';
import { createWorld, step, type World } from '../src/side/gun/world';

export const screens = { upright: frame(393, 852), sideways: frame(852, 393), desktop: frame(1440, 900) };
export const armoury: Weapon[] = ['pebble', 'fan', 'beam', 'seeker', 'blaze'];

export function drive(w: World, pad: (frame: number) => Partial<GunPad>, seconds: number) {
  for (let i = 0; i < seconds * 60 && w.status === 'play'; i++) step(w, { ...still(), ...pad(i) });
  return w;
}

// Drops the hero into the arena at `at` tiles along it, gates shut.
export function arena(stage: StageDef, at: number, weapon: Weapon = 'pebble', screen = screens.upright, friend?: Weapon) {
  const posts = parseStage(stage).posts.length;
  const w = createWorld(stage, { post: posts, weapon, friend, screen });
  const { arena } = w.map;
  w.foes = [];
  w.hero.x = (arena.col + 3) * TILE;
  w.hero.y = feet(arena.row) - w.hero.h;
  w.hero.ground = true;
  step(w);
  if (w.mate) Object.assign(w.mate, { x: (arena.col + 1) * TILE, y: w.hero.y, ground: true, inv: 0 });
  w.hero.x = (arena.col + at) * TILE;
  w.hero.x = Math.min(w.hero.x, (arena.col + ARENA) * TILE - w.hero.w);
  return w;
}

export const jumping = (every: number, frame: number): Partial<GunPad> => ({ jump: frame % every < every - 4, jumped: frame % every === 0 });
