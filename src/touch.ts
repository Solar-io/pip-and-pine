import type { Cabinet, Id, Key, Listing, Mode } from './contract';

// coach: one line on the start cover, for someone who has never played.
// hint: the longer line under the field and at the top of How to play.
const guides: Partial<Record<Id, { coach: string; hint: string }>> = {
  tansy: {
    coach: 'Left thumb moves · Right thumb jumps and throws',
    hint: 'Slide anywhere on the left to move · Tap low on the right to jump, high to throw',
  },
  mudpie: {
    coach: 'Left thumb steers · Right thumb drifts and burns nitro',
    hint: 'Push your left thumb the way you want to go · Hold Drift in a bend, let go on gold · Hold Nitro on a straight',
  },
  rustwood: {
    coach: 'Left thumb runs and jumps · Right thumb fires and aims',
    hint: 'Slide on the left to run, push up to jump · Hold on the right to fire, drag to aim',
  },
  rush: {
    coach: 'Left thumb runs and rolls · Right thumb jumps',
    hint: 'Slide on the left to run, pull down to roll or wind up · Tap anywhere on the right to jump',
  },
  rumble: {
    coach: 'Left thumb steers · Right slides, flips and fires the nitro',
    hint: 'Drag anywhere on the left to steer · Hold low on the right to slide or flip, high for nitro',
  },
  thunderbell: {
    coach: 'Left thumb moves · Right thumb strikes; swipe for specials',
    hint: 'Slide on the left to walk, jump and crouch · Tap Punch, Kick, Block or Special on the right · Tap SUPER! when it appears',
  },
  overcrest: {
    coach: 'Left thumb steers · Right thumb drifts and boosts',
    hint: 'Drag on the left to steer · Hold Drift or Nitro on the right',
  },
  runner: {
    coach: 'Swipe anywhere to dodge, jump and slide',
    hint: 'Swipe across to switch lanes · Up to jump · Down to slide',
  },
  rally: {
    coach: 'Left thumb steers · Right thumb drifts, boosts and fires',
    hint: 'Drag on the left to steer · Hold Drift in a bend · Tap Boost or your item on the right',
  },
  glow: {
    coach: 'Swipe anywhere to turn',
    hint: 'Swipe anywhere to turn · Slide around corners',
  },
  blocks: {
    coach: 'Tap to turn · Drag to move · Flick down to drop',
    hint: 'Tap: turn · Drag: move · Flick down: drop · Hold: store',
  },
  star: {
    coach: 'Drag anywhere to fly · Tap to fire a power',
    hint: 'Drag anywhere to fly · Tap Overdrive or Pulse',
  },
  coil: {
    coach: 'Drag anywhere to steer · Hold a second thumb to boost',
    hint: 'Drag anywhere to steer · Hold a second thumb to boost',
  },
  reef: {
    coach: 'Drag anywhere to steer · Tap to serve',
    hint: 'Drag anywhere to steer · Tap to serve',
  },
  brook: {
    coach: 'Tap to hop ahead · Swipe to hop any way',
    hint: 'Tap to hop ahead · Swipe to hop any way',
  },
  fuse: {
    coach: 'Drag to move · Tap to plant',
    hint: 'Drag tile by tile · Tap to plant · Watch the dots',
  },
  angler: {
    coach: 'Drag to row and lower · Rest a thumb to reel',
    hint: 'Drag across: boat · Drag down or up: hook · Hold still: reel in',
  },
  climb: {
    coach: 'Drag to walk and climb · Tap to jump',
    hint: 'Drag to walk · Drag up at ladders and lifts · Tap to jump',
  },
};

// Rounds saved before a game was rebuilt keep their old rules, so they keep their own hints.
export const classicGuides = {
  star: {
    coach: 'Hold anywhere to fire · Drag to steer',
    hint: 'Hold anywhere to fire · Drag to steer · Tap Pulse',
  },
  coil: {
    coach: 'Swipe anywhere to turn · Second thumb boosts',
    hint: 'Swipe anywhere to turn · Second thumb boosts',
  },
  rally: {
    coach: 'Left thumb steers · Right thumb drifts, boosts and fires',
    hint: 'Drag on the left to steer · Hold Drift in a bend',
  },
};
export function touchHint(id: Id): string {
  return guides[id]?.hint ?? '';
}
export function touchCoach(id: Id): string {
  return guides[id]?.coach ?? '';
}

// Actions which stay on screen as large, quiet areas. A tap area also steers when
// dragged; a hold area acts for as long as a thumb rests on it.
const areas: Partial<Record<Id, 'tap' | 'hold'>> = { star: 'tap', rally: 'hold', coil: 'hold' };
export const touchArea = (id: Id) => areas[id];

interface Controls {
  running(): boolean;
  press(source: string, key: Key): void;
  release(source: string): void;
  pulse(key: Key): void;
  drag(delta: number): void;
  vertical?(delta: number): void;
  climb(delta: number): void;
  turn(value?: number, from?: { x: number; y: number }): void;
  stow?(on: boolean): void;
  signal: AbortSignal;
}

const slop = 12;
const tapTime = 300; // a longer still touch is a grip, not a tap

// Gestures work on the whole surface: the field and the scenery around it. Distances
// are still measured against the canvas, so a thumb moves the same rock, ship or paddle.
export function bindTouch(
  surface: HTMLElement,
  canvas: HTMLElement,
  cart: Cabinet,
  controls: Controls,
): () => void {
  const { id } = cart;
  if (!touchHint(id)) return () => {};

  const swipe = id === 'runner' || id === 'brook' || id === 'coil' || id === 'glow';
  // Thumbs often take turns on a swipe game, so the newest one leads.
  const relay = swipe && id !== 'coil';
  const opts = { signal: controls.signal };
  // One steering finger. Any other finger acts: jump, plant, boost, fire.
  let start: PointerEvent | undefined;
  const direct = id === 'reef' || id === 'star';
  const flight = id === 'star' && !!cart.controls.up;
  let lastX = 0,
    lastY = 0;
  let dragged = false,
    across = false;
  let lastTurn: Key | undefined;
  let nextLane = 0;
  const held = new Map<string, Key>();
  const others = new Set<number>();
  function hold(source: string, key?: Key) {
    if (held.get(source) === key) return;
    if (held.delete(source)) controls.release(source);
    if (key) {
      controls.press(source, key);
      held.set(source, key);
    }
  }
  function letGo(pointerId: number) {
    if (surface.hasPointerCapture(pointerId)) surface.releasePointerCapture(pointerId);
  }
  function drop() {
    if (!start) return;
    const { pointerId } = start;
    start = undefined;
    if (id === 'rally') controls.turn();
    if (id === 'blocks' || id === 'angler') controls.stow?.(false);
    for (const source of [...held.keys()]) if (source.startsWith('touch:')) hold(source);
    letGo(pointerId);
  }
  function clear() {
    drop();
    for (const source of [...held.keys()]) hold(source);
    for (const pointerId of others) letGo(pointerId);
    others.clear();
  }

  // Pause, menus and cards keep their own taps. In a tap area the finger may turn out to
  // be a drag, so its button waits here for the verdict. Drift also takes a steering drag.
  function mark(e: Event): HTMLElement | null | undefined {
    const target = e.target as Partial<HTMLElement> | null;
    const control = target?.closest?.<HTMLElement>('button, a, input, .star-card');
    if (!control) return null;
    if (control.dataset.key && (areas[id] === 'tap' || (id === 'rally' && control.dataset.key === 'down' && !start)))
      return control;
    return undefined;
  }
  // Power for a tap: the area it began on, or the nearest one when it began anywhere else.
  // Classic patrol has only the Pulse.
  function power(e: PointerEvent): Key {
    if (!flight) return 'b';
    const key = mark(e)?.dataset.key;
    if (key === 'a' || key === 'b') return key;
    const away = (k: Key) => {
      const box = surface.querySelector(`[data-key="${k}"]`)?.getBoundingClientRect();
      if (!box) return Infinity;
      return Math.hypot(e.clientX - box.x - box.width / 2, e.clientY - box.y - box.height / 2);
    };
    return away('a') < away('b') ? 'a' : 'b';
  }

  surface.addEventListener(
    'pointerdown',
    (e) => {
      if ((e.pointerType !== 'touch' && id !== 'runner' && id !== 'angler') || !controls.running() || mark(e) === undefined) return;
      e.preventDefault();
      if (start && !relay) {
        if (id === 'rally') return;
        surface.setPointerCapture(e.pointerId);
        others.add(e.pointerId);
        if (id === 'coil' || id === 'angler') hold(`thumb:${e.pointerId}`, 'a'); // a second thumb reels
        else controls.pulse(id === 'star' ? power(e) : 'a');
        return;
      }
      drop();
      if (id !== 'rally' || !mark(e)) surface.setPointerCapture(e.pointerId);
      start = e;
      lastTurn = undefined;
      lastX = e.clientX;
      lastY = e.clientY;
      if (direct) {
        controls.drag(0); // Take over from a coasting keyboard move without snapping to contact.
      }
      dragged = across = false;
      if (id === 'blocks' || id === 'angler') controls.stow?.(true);
      if (id === 'star' && !flight && !mark(e)) hold('touch:fire', 'a');
    },
    opts,
  );

  function steer(e: PointerEvent) {
    if (!start || start.pointerId !== e.pointerId) return;
    if (!controls.running()) return clear();
    // Measure in CSS pixels, independent of the canvas backing scale and orientation.
    const dx = e.clientX - start.clientX,
      dy = e.clientY - start.clientY;
    const x = Math.abs(dx),
      y = Math.abs(dy);
    const horizontal = dx < 0 ? 'left' : 'right';
    if (direct) {
      if (x >= 4 || y >= (flight ? 4 : slop)) dragged = true;
      // A thumb that lands on the Pulse mark and then slides is flying, so start firing.
      if (dragged && id === 'star' && !flight) hold('touch:fire', 'a');
      if (flight && dragged && e.clientY !== lastY) {
        const { height } = canvas.getBoundingClientRect();
        if (height > 0) controls.vertical?.(((e.clientY - lastY) * cart.height) / height);
        lastY = e.clientY;
      }
      if (dragged && e.clientX !== lastX) {
        const width = canvas.getBoundingClientRect().width;
        if (width > 0) controls.drag(((e.clientX - lastX) * cart.width) / width);
        lastX = e.clientX;
      }
      return;
    }
    if (id === 'angler') {
      // A thumb that has not yet moved is reeling. Once it travels it rows and pays line.
      if (!dragged && Math.max(x, y) < slop) return;
      if (!dragged) {
        dragged = true;
        controls.stow?.(false);
      }
      // One world unit is the same length both ways, whatever shape the sea has taken.
      const box = canvas.getBoundingClientRect().height;
      const units = box > 0 ? ((canvas as HTMLCanvasElement).height / 2 || cart.height) / box : 0;
      const ax = e.clientX - lastX,
        ay = e.clientY - lastY;
      // A sideways row should not jog the hook, nor a cast drift the boat.
      if (ax && Math.abs(ax) * 2 >= Math.abs(ay)) controls.drag(ax * units);
      if (ay && Math.abs(ay) * 2 >= Math.abs(ax)) controls.vertical?.(ay * units);
      lastX = e.clientX;
      lastY = e.clientY;
      return;
    }
    if (id === 'runner') {
      // A short flick commits one lane. Longer drags can cross both lanes
      // without lifting, and a vertical turn remains available mid-drag.
      const ax = e.clientX - lastX,
        ay = e.clientY - lastY;
      const side = Math.abs(ax) > Math.abs(ay);
      const turn = side ? (ax < 0 ? 'left' : 'right') : ay < 0 ? 'up' : 'down';
      if (
        Math.max(Math.abs(ax), Math.abs(ay)) < 18 &&
        !(side && turn === lastTurn && (ax < 0 ? e.clientX <= nextLane : e.clientX >= nextLane))
      )
        return;
      if (turn !== lastTurn) {
        controls.pulse(turn);
        // Measure the second lane from the start of this segment, not the
        // event that happened to pass the first threshold. Track the latest
        // sample separately so a reversal or a jump is immediately available.
        const span = 18 + Math.min(110, canvas.getBoundingClientRect().width * 0.26);
        nextLane = lastX + Math.sign(ax) * span;
      }
      if (side && (ax < 0 ? e.clientX <= nextLane : e.clientX >= nextLane)) {
        controls.pulse(turn);
        nextLane = Math.sign(ax) * Infinity;
      }
      lastTurn = turn;
      lastX = e.clientX;
      lastY = e.clientY;
      return;
    }
    if (swipe) {
      // Rebase every segment, even when it continues straight. A corner is
      // measured from the recent path, not from the initial touch point.
      const ax = e.clientX - lastX,
        ay = e.clientY - lastY;
      if (Math.max(Math.abs(ax), Math.abs(ay)) >= slop) {
        dragged = true;
        const turn = Math.abs(ax) > Math.abs(ay) ? (ax < 0 ? 'left' : 'right') : ay < 0 ? 'up' : 'down';
        if (turn !== lastTurn) controls.pulse(turn);
        lastTurn = turn;
        lastX = e.clientX;
        lastY = e.clientY;
      }
      return;
    }

    if (id === 'blocks' || id === 'fuse' || id === 'climb') {
      const scale = canvas.getBoundingClientRect().width / cart.width;
      if (!scale) return;
      if (id === 'blocks' && Math.max(x, y) >= slop) controls.stow?.(false);
      const side = e.clientX - lastX,
        along = e.clientY - lastY;
      const sideways = Math.abs(side) >= Math.abs(along);
      const travel = sideways ? side : along;
      const pitch = (id === 'blocks' ? 32 : 40) * scale;
      if (id === 'climb' ? Math.abs(travel) < 4 : Math.abs(travel) <= pitch / 2) return;
      dragged = true;
      if (id === 'climb') {
        if (sideways) controls.drag(side / scale);
        else if (along < 0) controls.climb(-along / scale);
      } else if (id === 'fuse') {
        // One committed step per gesture segment. Don't queue a runaway walk past a junction.
        controls.pulse(sideways ? (side < 0 ? 'left' : 'right') : along < 0 ? 'up' : 'down');
      } else if (sideways) {
        const columns = Math.sign(side) * Math.ceil(Math.abs(side) / pitch - 0.5);
        across = true;
        controls.drag(columns);
        lastX += columns * pitch;
        lastY = e.clientY;
        return;
      } else if (along > 0) controls.pulse('down');
      lastX = e.clientX;
      lastY = e.clientY;
      return;
    }
    // The kart can brake and turn simultaneously.
    if (id === 'rally') {
      if (x > 4 || y >= slop) dragged = true;
      // Keep the lit arrows as feedback. The wheel, not the Boolean key, drives the car.
      controls.turn(x <= 4 ? 0 : Math.sign(dx) * Math.min(1, (x - 4) / 52), {
        x: start.clientX,
        y: start.clientY,
      });
      hold('touch:steer', x > 4 ? horizontal : undefined);
      hold('touch:brake', dy >= slop ? 'down' : undefined);
    }
  }
  // Release decides between a tap, a flick and the end of a drag.
  function settle(e: PointerEvent) {
    if (!start) return;
    const time = e.timeStamp - start.timeStamp;
    if (id === 'blocks' && dragged && !across) {
      const fall = e.clientY - start.clientY;
      if (fall >= 56 && time < 260 && fall > 2 * Math.abs(e.clientX - start.clientX)) controls.pulse('b');
    }
    if (dragged || id === 'angler') return;
    if (id === 'star') {
      // Judge the place the finger came down: capture has moved the release onto the surface.
      if (time < tapTime && (flight || mark(start))) controls.pulse(power(start));
    } else if (id === 'brook') controls.pulse('up');
    else if (!swipe && cart.controls.a && (id !== 'blocks' || time < tapTime)) controls.pulse('a');
  }
  surface.addEventListener('pointermove', steer, opts);
  surface.addEventListener(
    'pointerup',
    (e) => {
      if (others.delete(e.pointerId)) {
        hold(`thumb:${e.pointerId}`);
        return;
      }
      // A fast flick may have no intermediate pointermove.
      steer(e);
      if (start?.pointerId !== e.pointerId) return;
      if (id !== 'rally') settle(e);
      drop();
    },
    opts,
  );
  function cancel(e: PointerEvent) {
    if (others.delete(e.pointerId)) hold(`thumb:${e.pointerId}`);
    if (start?.pointerId === e.pointerId) drop();
  }
  surface.addEventListener('pointercancel', cancel, opts);
  surface.addEventListener('lostpointercapture', cancel, opts);
  controls.signal.addEventListener('abort', clear, { once: true });
  return clear;
}

/** A phone or tablet with no mouse or trackpad to say it may have a keyboard too. */
export const touchOnly = () => !!globalThis.window?.matchMedia?.('(hover: none) and (pointer: coarse)').matches;
/** Said before Play, so nobody opens a mode their device cannot work. It stays listed: a
 *  keyboard may be attached, and the page cannot tell. */
export const keyboardNote = (game: Listing, mode: Mode) =>
  game.keys?.includes(mode) && touchOnly() ? 'Needs a keyboard' : '';
