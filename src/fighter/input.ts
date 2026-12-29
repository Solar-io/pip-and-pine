// Thumbs: the left half is a floating pad that walks, jumps and crouches; the right
// half is four large zones, and a swipe there asks for a special or a throw.
// Keys: one set alone, two sets for two people at one keyboard.
import { mark, type MakeReader } from '../side/host';
import { idlePad, type Pad } from './sim';

type Button = 'punch' | 'kick' | 'special' | 'special2' | 'special3' | 'super' | 'grab';
type Key = 'left' | 'right' | 'up' | 'down' | 'block' | Button;
type Keys = Record<string, [seat: 0 | 1, key: Key]>;

const bind = (seat: 0 | 1, map: Partial<Record<Key, string[]>>): Keys =>
  Object.fromEntries(Object.entries(map).flatMap(([key, codes]) => codes!.map((code) => [code, [seat, key as Key]])));

export const SOLO: Keys = bind(0, {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW', 'Space'], down: ['ArrowDown', 'KeyS'],
  punch: ['KeyJ'], kick: ['KeyK'], block: ['KeyL'], special: ['KeyU', 'KeyI'], special2: ['KeyO'], special3: ['Semicolon'], super: ['KeyM'], grab: ['KeyH'],
});
export const TWO: Keys = {
  ...bind(0, { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], punch: ['KeyF'], kick: ['KeyG'], block: ['KeyH'], special: ['KeyR'], special2: ['KeyT'], special3: ['KeyY'], super: ['KeyB'], grab: ['KeyV'] }),
  ...bind(1, {
    left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
    punch: ['KeyK', 'Numpad1'], kick: ['KeyL', 'Numpad2'], block: ['Semicolon', 'Numpad3'], special: ['KeyI', 'Numpad4'], special2: ['KeyO', 'Numpad5'], special3: ['KeyJ', 'Numpad7'], super: ['KeyM', 'Numpad8'], grab: ['KeyU', 'Numpad6'],
  }),
};

// The left pad, from how far the thumb has moved.
export function stick(dx: number, dy: number) {
  const up = dy <= -28 && -dy > Math.abs(dx) * 0.6;
  const down = dy >= 24 && dy > Math.abs(dx) * 0.5;
  const x = Math.abs(dx) < 14 ? 0 : (Math.sign(dx) as -1 | 1);
  return { x, up, down };
}
export const SWIPE = 34;
// A swipe on the attack side, read against the way the fighter is facing.
export function swipe(dx: number, dy: number, face: 1 | -1): Button | null {
  if (Math.hypot(dx, dy) < SWIPE) return null;
  if (Math.abs(dy) > Math.abs(dx)) return dy < 0 ? 'special2' : 'special3';
  return Math.sign(dx) === face ? 'special' : 'grab';
}

const TRAIL = 56;
export const ZONES = [
  ['punch', 'Punch'],
  ['kick', 'Kick'],
  ['block', 'Block'],
  ['special', 'Special'],
  ['super', 'SUPER!'], // only there while the meter is full
] as const;
type Zone = (typeof ZONES)[number][0];

interface Thumb {
  id: number;
  x: number;
  y: number;
}

export function fightReader(options: { two: () => boolean; face: () => 1 | -1 }): MakeReader<[Pad, Pad]> {
  return (surface, live, signal) => {
    const knob = mark(surface, 'side-stick');
    const zones = ZONES.map(([name, label]) => {
      const el = mark(surface, `tb-zone tb-${name}`);
      el.textContent = label;
      return [name, el] as const;
    });
    const down = new Set<string>();
    const pressed: [Set<Button>, Set<Button>] = [new Set(), new Set()];
    let mover: (Thumb & { dx: number; dy: number }) | undefined;
    let swiped = false;
    const hitters = new Map<number, Thumb & { zone: Zone; swiped: boolean }>();
    const map = () => (options.two() ? TWO : SOLO);

    const release = (id: number) => {
      if (mover?.id === id) {
        mover = undefined;
        delete knob.dataset.held;
        knob.removeAttribute('style');
      }
      const hit = hitters.get(id);
      if (hit) {
        hitters.delete(id);
        if (![...hitters.values()].some((h) => h.zone === hit.zone)) delete zones.find(([n]) => n === hit.zone)![1].dataset.held;
      }
    };
    // The nearest button: every part of the right half belongs to one of them.
    const nearest = (x: number, y: number) => {
      let best: Zone | undefined,
        far = Infinity;
      for (const [name, el] of zones) {
        const at = el.getBoundingClientRect();
        // Hidden buttons (a desk, or two players) take no taps.
        if (!at.width) continue;
        // Distance to the button's edge, so the bigger ones own more of the screen.
        const d = Math.hypot(x - (at.left + at.width / 2), y - (at.top + at.height / 2)) - at.width / 2;
        if (d < far) (far = d), (best = name);
      }
      return best;
    };
    surface.addEventListener(
      'pointerdown',
      (e) => {
        if (!live()) return;
        e.preventDefault();
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        try {
          surface.setPointerCapture(e.pointerId);
        } catch {
          // A synthetic or already lifted pointer cannot be captured.
        }
        const box = surface.getBoundingClientRect();
        // Two players are two sets of keys; thumbs would only move Player 1.
        if (options.two()) return;
        if (e.clientX < box.left + box.width / 2) {
          mover = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
          knob.style.left = `${e.clientX - box.left}px`;
          knob.style.top = `${e.clientY - box.top}px`;
          knob.dataset.held = 'true';
          return;
        }
        const zone = nearest(e.clientX, e.clientY);
        if (!zone) return;
        hitters.set(e.pointerId, { id: e.pointerId, x: e.clientX, y: e.clientY, zone, swiped: false });
        zones.find(([n]) => n === zone)![1].dataset.held = 'true';
        if (zone !== 'block') pressed[0].add(zone);
      },
      { signal },
    );
    surface.addEventListener(
      'pointermove',
      (e) => {
        if (mover?.id === e.pointerId) {
          mover.dx = e.clientX - mover.x;
          mover.dy = e.clientY - mover.y;
          // The origin trails a long push, so turning back answers at once.
          const length = Math.hypot(mover.dx, mover.dy);
          if (length > TRAIL) {
            mover.x = e.clientX - (mover.dx *= TRAIL / length);
            mover.y = e.clientY - (mover.dy *= TRAIL / length);
          }
          knob.style.setProperty('--dx', `${mover.dx}px`);
          knob.style.setProperty('--dy', `${mover.dy}px`);
        }
        const hit = hitters.get(e.pointerId);
        if (hit && !hit.swiped) {
          const asked = swipe(e.clientX - hit.x, e.clientY - hit.y, options.face());
          if (asked) {
            hit.swiped = swiped = true;
            pressed[0].add(asked);
          }
        }
      },
      { signal },
    );
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) surface.addEventListener(type, (e) => release(e.pointerId), { signal });
    window.addEventListener(
      'keydown',
      (e) => {
        const bound = map()[e.code];
        if (!bound || !live() || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
        e.preventDefault();
        if (e.repeat) return;
        down.add(e.code);
        const [seat, key] = bound;
        if (key !== 'left' && key !== 'right' && key !== 'up' && key !== 'down' && key !== 'block') pressed[seat].add(key);
      },
      { signal },
    );
    window.addEventListener('keyup', (e) => void down.delete(e.code), { signal });
    window.addEventListener('blur', () => down.clear(), { signal });

    const read = (seat: 0 | 1): Pad => {
      const keys = map();
      const holding = (name: Key) => [...down].some((code) => keys[code]?.[0] === seat && keys[code]?.[1] === name);
      const push = seat === 0 && mover ? stick(mover.dx, mover.dy) : { x: 0, up: false, down: false };
      const pad = idlePad();
      pad.x = ((Number(holding('right')) - Number(holding('left'))) || push.x) as -1 | 0 | 1;
      pad.up = holding('up') || push.up;
      pad.down = holding('down') || push.down;
      pad.block = holding('block') || (seat === 0 && [...hitters.values()].some((h) => h.zone === 'block' && !h.swiped));
      for (const button of pressed[seat]) pad[button] = true;
      pressed[seat].clear();
      if (seat === 0 && swiped) (pad.swiped = true), (swiped = false);
      return pad;
    };
    return {
      read: () => [read(0), read(1)] as [Pad, Pad],
      reset() {
        down.clear();
        for (const id of [...hitters.keys(), mover?.id]) if (id !== undefined) release(id);
        pressed[0].clear();
        pressed[1].clear();
        swiped = false;
      },
    };
  };
}
