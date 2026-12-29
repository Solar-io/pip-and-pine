// The shared camera frames a walker. A runner needs to see what is coming, and small eyes need a
// picture that keeps still: this one looks well ahead the way he is going, moves only when he
// gains ground, and never moves back because he stopped.
import type { Camera, Frame } from '../camera';
import type { World } from './world';

export interface RushCamera extends Camera {
  zoom: number; // 0 at a walk, 1 flat out
  lead: number; // -1 to 1: which way the view looks
  wide: number; // extra share of the view that keeps a machine in the picture
  spot: number; // the place on the road the view hangs from
  way: 1 | -1; // the way he is getting on
  mark: number; // and the furthest he has got
  level: number; // the ground the horizon is set by
  shift: number; // how far a machine has drawn the view off the road
  tick: number;
}
export const newCamera = (): RushCamera => ({ x: 0, y: 0, set: false, zoom: 0, lead: 0, wide: 0, spot: 0, way: 1, mark: 0, level: 0, shift: 0, tick: 0 });
export interface Runner {
  x: number;
  feet: number;
  speed: number; // signed horizontal
  air?: boolean; // off the ground
  loop?: boolean; // going round one
  tick?: number; // the act's clock: the view moves on it, whatever the screen's own rate
}
export const runner = (w: World): Runner => {
  const h = w.hero;
  return { x: h.x, feet: h.y, speed: h.loop ? h.gsp * 0.3 : h.ground ? h.gsp * Math.cos(h.angle) : h.vx, air: !h.ground, loop: !!h.loop, tick: w.ticks };
};

// A machine hovers this far above the deck, head and claw included, under a HUD this tall.
export const MACHINE = 345,
  HUD = 64;
const SLACK = 30, // he may shift this far either way before the view follows
  BACK = 130, // ground gained backwards before the view starts to look round
  ONWARD = 60, // and forwards again: the act lies that way
  SWEEP = 170, // the ground it takes to look all the way from the middle
  HOLD = 0.4; // zoom kept in hand, so that running and stopping leave it alone

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

export function frame(width: number, height: number, zoom: number): Frame {
  const tall = height > width;
  // Upright: the width decides what is ahead, so it opens furthest.
  const span = tall ? 480 + 240 * zoom : (height > 600 ? 500 : 400) + 90 * zoom;
  const scale = (tall ? width : height) / span;
  return { scale, w: width / scale, h: height / scale, tall };
}

// `foe` is a machine to keep in the picture along with the runner.
export function follow(camera: RushCamera, width: number, height: number, hero: Runner, bottom: number, snap = false, foe?: number): Frame {
  const snapped = snap || !camera.set;
  const ticks = hero.tick === undefined ? 1 : clamp(hero.tick - camera.tick, 0, 8);
  const ease = (k: number) => (snapped ? 1 : 1 - (1 - k) ** ticks);
  camera.tick = hero.tick ?? 0;
  if (snapped) Object.assign(camera, { lead: 1, spot: hero.x, way: 1, mark: hero.x, level: hero.feet, shift: 0 });

  // A loop is a thing to watch: he goes round, the country stands still.
  if (!hero.loop) {
    // An ordinary run and stop stays inside the hold; only a dash opens the view.
    const pace = clamp((Math.abs(hero.speed) - 220) / 480, 0, 1);
    if (snapped || pace > camera.zoom) camera.zoom += (pace - camera.zoom) * ease(0.075);
    else if (pace < camera.zoom - HOLD) camera.zoom += (pace + HOLD - camera.zoom) * ease(0.012);
    const gained = (hero.x - camera.mark) * camera.way;
    if (gained > 0) {
      camera.lead = clamp(camera.lead + (camera.way * gained) / SWEEP, -1, 1);
      camera.mark = hero.x;
    } else if (gained < -(camera.way > 0 ? BACK : ONWARD)) {
      camera.way = camera.way > 0 ? -1 : 1;
      camera.mark = hero.x;
    }
    const off = hero.x - camera.spot;
    camera.spot += (off - clamp(off, -SLACK, SLACK)) * ease(0.4);
  }

  const base = frame(width, height, camera.zoom);
  // On the deck the ground sits low, to leave sky for the machine.
  const deck = foe !== undefined;
  const anchor = base.tall ? 0.54 : deck ? 0.78 : 0.64;
  // Pull back far enough to hold both, across and up.
  const need = deck ? Math.max(0, (Math.abs(foe - hero.x) + 150) / base.w - 1, MACHINE / (base.h * (anchor - HUD / height)) - 1) : 0;
  camera.wide += (need - camera.wide) * ease(need > camera.wide ? 0.08 : 0.03);
  const grow = 1 + camera.wide;
  const view = { scale: base.scale / grow, w: base.w * grow, h: base.h * grow, tall: base.tall };

  const road = Math.max(0, camera.spot - view.w * (0.5 - 0.23 * camera.lead));
  if (deck) {
    camera.x += (Math.max(0, (hero.x + foe) / 2 - view.w / 2) - camera.x) * ease(0.1);
    camera.shift = camera.x - road;
  } else {
    camera.shift -= camera.shift * ease(0.05);
    camera.x = road + camera.shift;
  }
  // Whatever the easing, the runner stays on screen.
  camera.x = clamp(camera.x, Math.max(0, hero.x - view.w * 0.9), Math.max(0, hero.x - view.w * 0.1));

  // The horizon is set by the ground he stands on. A hop has room to spare above it.
  const room = hero.air ? clamp(view.h * anchor - HUD / view.scale - 90, 0, 220) : 0;
  camera.level = clamp(camera.level, hero.feet, hero.feet + room);
  // Under the thumbs the earth may run on a long way; on a wide screen, less.
  const low = bottom + (view.tall ? view.h * 0.34 : 40) - view.h;
  camera.y += (Math.min(low, camera.level - view.h * anchor) - camera.y) * ease(0.12);
  // Never let the hero leave the screen.
  camera.y = clamp(camera.y, hero.feet - view.h * 0.78, hero.feet - view.h * 0.22);
  camera.set = true;
  return view;
}
