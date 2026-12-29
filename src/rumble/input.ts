// One thumb steers from wherever it lands on the left. The right side is two big zones:
// Slide (Flip in the air) low down, Nitro above it. Your foot never leaves the gas.
import { type Input, type Track, type Truck, clamp, wrapAngle } from '../trucks';
import { ahead } from './tracks';

const REACH = 52, // thumb travel for full lock
  DEAD = 4;
/** Fine near the middle, full lock without stretching. */
export function wheel(dx: number) {
  const push = Math.max(0, Math.abs(dx) - DEAD) / (REACH - DEAD);
  const t = Math.min(1, push);
  return Math.sign(dx) * (t * 0.55 + t * t * 0.45);
}
/** Which zone a touch is in. Low means the thumb's natural rest. */
export function zone(x: number, y: number, width: number, height: number): 'steer' | 'slide' | 'nitro' {
  if (x < width / 2) return 'steer';
  return y > height - Math.min(height * 0.42, 190) ? 'slide' : 'nitro';
}

/** What the controls send the race: the usual buttons, and how much of a hand they are lending. */
export interface Hands extends Input {
  help?: number; // 0..1, only while somebody is really steering
}
/** What the truck is doing, so the wheel can be made to suit it. */
export interface Drive {
  track: Track;
  truck: Truck;
}
const SLOW = 12, // full lock up to this speed
  FAST = 28,
  MILD = 0.7, // the most help ever adds to the wheel
  CALM = 0.55; // how much of the lock is taken away at FAST
/** A quick truck gets less wheel, so that a press is a nudge and not a spin. */
export const lock = (speed: number) => 1 - CALM * clamp((speed - SLOW) / (FAST - SLOW), 0, 1);

/**
 * A light hand on the wheel toward the way the road goes. It is only there for somebody who
 * is steering: it wakes on a press or a move and dozes off when nothing changes, it never
 * pulls against a clear turn, and it only turns a way the player has turned themselves.
 */
function helper() {
  let used = { left: false, right: false },
    was = 0,
    idle = Infinity, // seconds since the hand last did something new
    trust = 0; // 0..1, how well the steering has been agreeing with the road
  return {
    reset() {
      used = { left: false, right: false };
      was = 0;
      idle = Infinity;
      trust = 0;
    },
    steer(dt: number, raw: number, wheel: number, { track, truck }: Drive) {
      if (Math.abs(raw - was) > 0.2 || (!raw && was)) {
        was = raw;
        idle = 0;
      } else idle += dt;
      if (raw < -0.15) used.left = true;
      if (raw > 0.15) used.right = true;
      // A key or thumb held in one place soon stops counting; letting go lasts a bit longer.
      const awake = clamp(((raw ? 1.3 : 2.6) - idle) / 0.5, 0, 1);
      const speed = Math.hypot(truck.vx, truck.vy);
      const to = ahead(track, truck, 8 + speed * 0.4);
      const want = clamp(wrapAngle(Math.atan2(to.y - truck.y, to.x - truck.x) - truck.heading) * 2.2, -1, 1);
      // Presses that go the way the road goes earn the help; jabbing at random loses it.
      const turn = Math.abs(want) > 0.3 ? want : 0;
      if (speed > 8 && !truck.air) {
        const lean = Math.abs(raw) > 0.15 ? Math.sign(raw) : 0;
        trust = clamp(trust + dt * (!turn ? (lean ? -0.3 : 0) : lean === Math.sign(turn) ? 1.5 : lean ? -1.5 : -0.1), 0, 1);
      }
      const help = used.left && used.right ? awake * clamp(trust * 2, 0, 1) : 0;
      if (!help || truck.air || speed < 1) return { steer: wheel, help };
      // Turning hard the other way is meant: leave it be.
      if (raw * want < 0 && Math.abs(raw) > 0.3) return { steer: wheel, help };
      return { steer: wheel + clamp((want - wheel) * (raw ? 0.45 : 0.8), -MILD, MILD) * help, help };
    },
  };
}

type Name = 'left' | 'right' | 'slide' | 'nitro' | 'back';
const keys: Record<string, Name> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyA: 'left',
  KeyD: 'right',
  Space: 'slide',
  ArrowDown: 'back',
  KeyS: 'back',
  ShiftLeft: 'nitro',
  ShiftRight: 'nitro',
  KeyX: 'nitro',
  ArrowUp: 'nitro',
  KeyW: 'nitro',
};

export interface Pads {
  surface: HTMLElement;
  stick: HTMLElement;
  slide: HTMLElement;
  nitro: HTMLElement;
}
export function controls({ surface, stick, slide, nitro }: Pads, live: () => boolean, signal: AbortSignal) {
  const down = new Set<string>();
  const right = new Map<number, 'slide' | 'nitro'>();
  let left: { id: number; x: number; dx: number } | undefined;
  let steer = 0; // keyboard wheel, eased
  let touched = false;
  const lend = helper();

  const mark = () => {
    const on = [...right.values()];
    slide.dataset.held = String(on.includes('slide') || holding('slide') || holding('back'));
    nitro.dataset.held = String(on.includes('nitro') || holding('nitro'));
  };
  const holding = (name: Name) => {
    for (const code of down) if (keys[code] === name) return true;
    return false;
  };
  const spot = (e: PointerEvent) => {
    const box = surface.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top, w: box.width, h: box.height };
  };
  function letGo(id: number) {
    if (left?.id === id) {
      left = undefined;
      stick.removeAttribute('style');
      delete stick.dataset.held;
    }
    if (right.delete(id)) mark();
  }
  surface.addEventListener(
    'pointerdown',
    (e) => {
      if (!live()) return;
      e.preventDefault();
      touched ||= e.pointerType !== 'mouse';
      try {
        surface.setPointerCapture(e.pointerId);
      } catch {
        // A synthetic or already lifted pointer cannot be captured.
      }
      const { x, y, w, h } = spot(e);
      const where = zone(x, y, w, h);
      if (where === 'steer') {
        left = { id: e.pointerId, x, dx: 0 };
        stick.style.left = `${x}px`;
        stick.style.top = `${y}px`;
        stick.dataset.held = 'true';
      } else {
        right.set(e.pointerId, where);
        mark();
      }
    },
    { signal },
  );
  surface.addEventListener(
    'pointermove',
    (e) => {
      const { x, y, w, h } = spot(e);
      if (left?.id === e.pointerId) {
        left.dx = x - left.x;
        // The centre trails a long push, so that turning back answers at once.
        const far = REACH + 24;
        if (Math.abs(left.dx) > far) {
          left.x = x - Math.sign(left.dx) * far;
          left.dx = x - left.x;
          stick.style.left = `${left.x}px`;
        }
        stick.style.setProperty('--turn', String(wheel(left.dx)));
      } else if (right.has(e.pointerId)) {
        const where = zone(Math.max(x, w / 2), y, w, h);
        if (where !== 'steer' && right.get(e.pointerId) !== where) {
          right.set(e.pointerId, where);
          mark();
        }
      }
    },
    { signal },
  );
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) surface.addEventListener(type, (e) => letGo(e.pointerId), { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (!keys[e.code] || !live() || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      down.add(e.code);
      mark();
    },
    { signal },
  );
  window.addEventListener(
    'keyup',
    (e) => {
      if (down.delete(e.code)) mark();
    },
    { signal },
  );

  return {
    /** With `drive`, the wheel is calmed for speed and a little help is given. */
    read(dt: number, drive?: Drive): Hands {
      const want = Number(holding('right')) - Number(holding('left'));
      const rate = want ? (Math.sign(want) === Math.sign(steer) || !steer ? 2.8 : 9) : 11;
      steer += Math.max(-rate * dt, Math.min(rate * dt, want - steer));
      const on = [...right.values()];
      const brake = on.includes('slide') || holding('slide') || holding('back');
      const nitro = on.includes('nitro') || holding('nitro');
      const wheeled = left ? wheel(left.dx) : steer;
      const input: Hands = { steer: wheeled, gas: true, brake, nitro };
      if (!drive) return input;
      // Sliding and flipping get the whole wheel and no help.
      const free = brake || drive.truck.air;
      const calmed = free ? wheeled : wheeled * lock(Math.hypot(drive.truck.vx, drive.truck.vy));
      const lent = lend.steer(dt, left ? wheeled : want, calmed, drive);
      return { ...input, steer: free ? calmed : lent.steer, help: lent.help };
    },
    /** Whether the last thing used was a thumb, for the tips. */
    touch: () => touched || (!!window.matchMedia && window.matchMedia('(pointer: coarse)').matches),
    reset() {
      down.clear();
      for (const id of [...right.keys()]) letGo(id);
      if (left) letGo(left.id);
      steer = 0;
      lend.reset();
      mark();
    },
  };
}
