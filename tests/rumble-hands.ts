// A crude first-time player who only has the real controls: keys that are up or down, or one
// thumb on the glass. Everything goes through `controls`, the same mapping the game listens with.
import { STEP, pointAt, wrapAngle } from '../src/trucks';
import { ME, type Event } from '../src/rumble/career';
import { controls, type Pads } from '../src/rumble/input';
import { done, placeOf, startHeat, tick, trackOf, type Heat } from '../src/rumble/race';

export type Hand = 'keys' | 'touch';
const REACT = 17; // ticks between seeing and doing: about 280 ms

/** `controls` wired to a pretend screen and keyboard. */
export function rig() {
  const g = globalThis as { window?: unknown; document?: unknown };
  const before = { window: g.window, document: g.document };
  const keyboard = new EventTarget();
  const surface = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 400 }),
    setPointerCapture: () => {},
  });
  const element = () => ({ dataset: {}, style: { setProperty: () => {} }, removeAttribute: () => {} });
  g.window = keyboard;
  g.document = { querySelector: () => null };
  const abort = new AbortController();
  const pads = controls({ surface, stick: element(), slide: element(), nitro: element() } as unknown as Pads, () => true, abort.signal);
  const send = (target: EventTarget, type: string, more: object) => target.dispatchEvent(Object.assign(new Event(type), more));
  const down = new Set<string>();
  let thumb = false;
  return {
    pads,
    key(code: string, on: boolean) {
      if (down.has(code) === on) return;
      on ? down.add(code) : down.delete(code);
      send(keyboard, on ? 'keydown' : 'keyup', { code });
    },
    /** The steering thumb, this many pixels from where it first landed. */
    thumb(dx: number) {
      const at = { pointerId: 1, pointerType: 'touch', clientX: 200 + (thumb ? dx : 0), clientY: 300 };
      send(surface, thumb ? 'pointermove' : 'pointerdown', at);
      thumb = true;
    },
    close() {
      abort.abort();
      Object.assign(g, before);
    },
  };
}
export type Rig = ReturnType<typeof rig>;

/** Looks at the road a little ahead, late and not quite straight, then presses or drags. */
export function novice(hand: Hand, seed: number) {
  let noise = seed * 7919 + 11;
  const random = () => (noise = (noise * 16807) % 2147483647) / 2147483647;
  const seen: number[] = [];
  let err = 0,
    n = 0,
    held = 0,
    dx = 0;
  return (event: Event, heat: Heat, io: Rig) => {
    const track = trackOf(event);
    const me = heat.race.trucks[ME];
    if (n % 24 === 0) err = (random() * 2 - 1) * 0.3; // radians
    const to = pointAt(track, me.s + 9 + Math.hypot(me.vx, me.vy) * 0.45);
    seen.push(wrapAngle(Math.atan2(to.y - me.y, to.x - me.x) - me.heading) + err);
    const off = seen.length > REACT ? seen.shift()! : 0;
    n++;
    if (heat.count > 0) return;
    if (hand === 'keys') {
      if (Math.abs(off) > 0.2) held = Math.sign(off);
      else if (Math.abs(off) < 0.08 || Math.sign(off) !== held) held = 0;
      io.key('ArrowLeft', held < 0);
      io.key('ArrowRight', held > 0);
    } else {
      // A thumb slides towards where it wants to be, a few times a second.
      if (n % 5 === 0) dx += (Math.max(-70, Math.min(70, off * 120 + (random() * 2 - 1) * 16)) - dx) * 0.7;
      io.thumb(dx);
    }
  };
}

/** One whole race through the controls. `play` presses things; nothing else reaches the truck. */
export function drive(event: Event, play: (event: Event, heat: Heat, io: Rig, n: number) => void, limit = 60 * 240) {
  const io = rig();
  const heat = startHeat(event, { engine: 0, tyres: 0, shocks: 0, nitro: 0 });
  let n = 0;
  let resets = 0,
    walls = 0;
  try {
    while (!done(heat) && n < limit) {
      play(event, heat, io, n++);
      const input = io.pads.read(STEP, { track: trackOf(event), truck: heat.race.trucks[ME] });
      tick(event, heat, input);
      for (const e of heat.race.events) if (e.truck === ME) (e.kind === 'reset' && resets++, e.kind === 'wall' && walls++);
    }
  } finally {
    io.close();
  }
  const me = heat.race.trucks[ME];
  const winner = heat.race.finished[0];
  return {
    finished: me.finish !== null,
    place: me.finish === null ? 6 : placeOf(heat),
    time: me.finish ?? heat.race.time,
    leader: winner === undefined ? null : heat.race.trucks[winner].finish,
    laps: me.progress / trackOf(event).length,
    resets,
    walls,
  };
}
