import { expect, test } from 'bun:test';
import { TILE } from '../src/side/art';
import { follow, frame } from '../src/side/camera';
import { idle, stick, type Pad } from '../src/side/input';
import { move } from '../src/side/physics';
import { cellAt } from '../src/side/tiles';
import { parseRoom, type LevelDef } from '../src/side/hop/parse';
import { createWorld, hurt, step, type World } from '../src/side/hop/world';

const flat = (rows: string[], extra: Partial<LevelDef> = {}): LevelDef => ({
  id: 'meadow', name: 'Test', theme: 'meadow', tip: '',
  main: [['', '', '', '', '', '', ...rows, '####################']],
  ...extra,
});
const pad = (p: Partial<Pad> = {}): Pad => ({ ...idle(), ...p });
function run(w: World, frames: number, p: Partial<Pad> = {}) {
  let down = false;
  for (let i = 0; i < frames; i++) {
    step(w, pad({ ...p, jumped: !!p.jump && !down, acted: !!p.acted && i === 0 }));
    down = !!p.jump;
  }
  return w;
}
const open = ['', '', '', '..T'];
const rise = (w: World, frames: number, hold: number) => {
  const from = w.hero.y;
  let top = from;
  for (let i = 0; i < frames; i++) {
    step(w, pad({ jump: i < hold, jumped: i === 0 }));
    top = Math.min(top, w.hero.y);
  }
  return from - top;
};

test('a body lands on ground, stops at walls and passes up through ledges only', () => {
  const room = parseRoom([['......', '......', '..==..', '......', 'T...#.', '######']]);
  const b = { x: 2 * TILE, y: 0, w: 20, h: 20, vx: 0, vy: 0, ground: false };
  for (let i = 0; i < 90; i++) {
    b.vy += 25;
    move(room.grid, b);
  }
  expect([b.y + b.h, b.ground]).toEqual([2 * TILE, true]); // on the ledge
  b.y = 4 * TILE;
  b.vy = -600;
  for (let i = 0; i < 9; i++) move(room.grid, b);
  expect(b.y).toBeLessThan(2 * TILE); // rose through it
  Object.assign(b, { x: 3 * TILE, y: 4 * TILE + 5, vy: 0, vx: 300 });
  for (let i = 0; i < 30; i++) move(room.grid, b);
  expect(b.x + b.w).toBe(4 * TILE); // flush with the block
});

test('jumps are higher when held, and a run adds to them', () => {
  const short = rise(run(createWorld(flat(open)), 10), 60, 3);
  const full = rise(run(createWorld(flat(open)), 10), 60, 60);
  expect(full).toBeGreaterThan(short * 1.6);
  expect(full).toBeGreaterThan(3 * TILE);
  const w = run(createWorld(flat(open)), 40, { x: 1, run: true });
  expect(rise(w, 60, 60)).toBeGreaterThan(full + 8);
});

test('a late jump off an edge and an early jump before landing both count', () => {
  const w = run(createWorld(flat(['', '', '', '..T'])), 10);
  w.hero.ground = false;
  w.hero.y -= 4; // just past the lip
  step(w, pad({ jump: true, jumped: true }));
  expect(w.hero.vy).toBeLessThan(-400);
  const early = run(createWorld(flat(open)), 10);
  early.hero.y -= 6;
  early.hero.coyote = 0;
  early.hero.ground = false;
  early.hero.vy = 200;
  step(early, pad({ jump: true, jumped: true }));
  run(early, 4, { jump: true });
  expect(early.hero.vy).toBeLessThan(0);
});

test('crates give prizes, a honeycake grows, a hit shrinks and a second one ends it', () => {
  const w = run(createWorld(flat(['..H.?', '', '', '..T'])), 5);
  w.hero.x = 2 * TILE + 5;
  run(w, 30, { jump: true });
  expect(cellAt(w.scenes[0].grid, 2, 6)).toBe('used');
  const cake = w.scenes[0].items.find((i) => i.kind === 'honeycake')!;
  w.hero.x = cake.x;
  w.hero.y = cake.y;
  step(w);
  expect([w.hero.power, w.hero.h]).toEqual(['big', 46]);
  hurt(w);
  expect([w.hero.power, w.status]).toEqual(['small', 'play']);
  hurt(w); // still blinking
  expect(w.status).toBe('play');
  w.hero.inv = 0;
  hurt(w);
  expect(w.status).toBe('dead');
});

test('only a grown hero breaks bricks', () => {
  for (const [power, left] of [['small', 'brick'], ['big', '']] as const) {
    const w = run(createWorld(flat(['..b', '', '', '..T']), { power }), 5);
    run(w, 30, { jump: true });
    expect(cellAt(w.scenes[0].grid, 2, 6)).toBe(left);
  }
});

test('a stomped snail leaves a shell that can be kicked through others; a burr cannot be stomped', () => {
  const w = run(createWorld(flat(['', '', '', '..T..s....r'])), 2);
  const [snail, burr] = w.scenes[0].foes;
  w.hero.x = snail.x;
  w.hero.y = snail.y - w.hero.h - 2;
  w.hero.vy = 200;
  run(w, 3);
  expect(snail.state).toBe('shell');
  expect(w.hero.vy).toBeLessThan(0);
  run(w, 40);
  w.hero.x = snail.x - w.hero.w + 4;
  w.hero.y = snail.y + snail.h - w.hero.h;
  w.hero.vy = 0;
  step(w);
  expect([snail.state, snail.face]).toEqual(['slide', 1]);
  w.hero.x = 0;
  run(w, 60);
  expect(w.scenes[0].foes).not.toContain(burr);
  const spiny = run(createWorld(flat(['', '', '', '..T....r'])), 2);
  const foe = spiny.scenes[0].foes[0];
  Object.assign(spiny.hero, { x: foe.x, y: foe.y - spiny.hero.h - 2, vy: 200 });
  run(spiny, 3);
  expect(spiny.status).toBe('dead');
});

test('emberberry throws at most two sparks that clear foes', () => {
  const w = run(createWorld(flat(['', '', '', '..T.....r']), { power: 'ember' }), 2);
  for (let i = 0; i < 4; i++) step(w, pad({ acted: true }));
  expect(w.shots.length).toBe(2);
  run(w, 90);
  expect(w.scenes[0].foes).toHaveLength(0);
});

test('a maple cap flies after a long run and only flutters three times without one', () => {
  const long = flat([], { main: [['', '', '', '', '', '', '', '', '', '..T', '#'.repeat(60), '#'.repeat(60)]] });
  const w = run(createWorld(long, { power: 'glide' }), 120, { x: 1, run: true });
  expect(w.hero.meter).toBe(1);
  run(w, 1, { x: 1, jump: true });
  expect(w.hero.flight).toBeGreaterThan(3);
  const floor = w.hero.y;
  for (let i = 0; i < 90; i++) step(w, pad({ jump: true, jumped: i % 12 === 0 }));
  expect(floor - w.hero.y).toBeGreaterThan(5 * TILE);
  const short = run(createWorld(long, { power: 'glide' }), 10);
  run(short, 1, { jump: true });
  let flutters = 0;
  for (let i = 0; i < 200 && !short.hero.ground; i++) {
    step(short, pad({ jumped: i > 25 && i % 6 === 0 }));
    flutters += Number(short.cues.includes('flap'));
  }
  expect(flutters).toBeLessThanOrEqual(3);
});

test('water paddles, ice slides and logs lead into hidden rooms and back', () => {
  const pool = flat(['~~~~~~', '~~~~~~', '~~T~~~', '~~~~~~']);
  const wet = run(createWorld(pool), 30);
  expect(wet.hero.swim).toBeTrue();
  const at = wet.hero.y;
  run(wet, 10, { jump: true });
  expect(wet.hero.y).toBeLessThan(at);
  const glide = (theme: 'meadow' | 'frost') => {
    const w = run(createWorld(flat(open, { theme })), 40, { x: 1 });
    const from = w.hero.x;
    run(w, 40);
    return w.hero.x - from;
  };
  expect(glide('frost')).toBeGreaterThan(glide('meadow') * 3);
  const logs = flat(['', '', '...D', 'T..PR'], { bonus: [['', '', '', '', '', '', '', '', '', 'T.UU', '######', '######']] });
  const w = run(createWorld(logs), 2);
  Object.assign(w.hero, { x: 3 * TILE + 5, y: 8 * TILE - w.hero.h });
  run(w, 3);
  run(w, 1, { y: 1 });
  expect(w.at).toBe(1);
  Object.assign(w.hero, { x: 2 * TILE + 5, y: 9 * TILE - w.hero.h });
  run(w, 3);
  run(w, 1, { y: 1 });
  expect([w.at, Math.floor(w.hero.x / TILE)]).toEqual([0, 4]);
});

test('the storm pushes, and crushes whoever stops against a wall', () => {
  const w = createWorld(flat(['', '', '', '..T.B'], { scroll: 60 }));
  run(w, 600);
  expect(w.status).toBe('dead');
});

test('a big push on the stick runs; the camera keeps the hero well above the thumbs', () => {
  expect([stick(5, 0).x, stick(30, 0).run, stick(80, 0).run, stick(2, 50).y]).toEqual([0, false, true, 1]);
  for (const [width, height] of [[393, 852], [852, 393], [1280, 800]]) {
    const view = frame(width, height);
    const camera = { x: 0, y: 0, set: false };
    follow(camera, view, { x: 600, feet: 320, face: 1, ground: true }, 3000, 384, true);
    const share = (320 - camera.y) / view.h;
    expect(share).toBeGreaterThan(0.3);
    expect(share).toBeLessThan(view.tall ? 0.62 : 0.87);
    expect(view.w).toBeGreaterThanOrEqual(12 * TILE);
  }
});
