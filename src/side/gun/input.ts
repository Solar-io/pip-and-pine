// Two thumbs for running, aiming and jumping at once. Left half: a floating stick
// that runs, ducks and, pushed up, jumps. Right half: hold to fire, drag to aim in
// eight directions. The jump ring works too, for a free right thumb.
import { mark, type MakeReader } from '../host';

export interface GunPad {
  x: number; // -1 to 1, running
  duck: boolean;
  drop: boolean; // asks to fall through a ledge
  jump: boolean;
  jumped: boolean; // jump went down since the last step
  fire: boolean;
  aim: number | null; // a dragged or pointed angle, 0 = right, +PI/2 = down
  ax: number; // keyboard aim
  ay: number;
  lock: boolean; // stand fast and aim
  mate?: GunPad; // the second player's, when there is one
}
export const still = (): GunPad => ({ x: 0, duck: false, drop: false, jump: false, jumped: false, fire: false, aim: null, ax: 0, ay: 0, lock: false });

export const eighth = (dx: number, dy: number) => (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI) / 4;

const DEAD = 10,
  REACH = 34,
  UP = 26,
  DOWN = 26,
  DROP = 66,
  TRAIL = 52,
  AIM_DEAD = 14,
  AIM_TRAIL = 40;

// The left stick, from how far the thumb has moved.
export function stick(dx: number, dy: number) {
  const up = dy <= -UP && -dy > Math.abs(dx) * 0.6;
  const duck = dy >= DOWN && dy > Math.abs(dx);
  const x = duck || Math.abs(dx) < DEAD ? 0 : Math.sign(dx) * Math.min(1, Math.abs(dx) / REACH);
  return { x, up, duck, drop: duck && dy >= DROP };
}

const keys: Record<string, 'left' | 'right' | 'up' | 'down' | 'jump' | 'fire' | 'lock'> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  KeyA: 'left',
  KeyD: 'right',
  KeyW: 'up',
  KeyS: 'down',
  Space: 'jump',
  KeyK: 'jump',
  KeyZ: 'jump',
  KeyJ: 'fire',
  KeyX: 'fire',
  KeyL: 'lock',
  KeyC: 'lock',
  ShiftLeft: 'lock',
  ShiftRight: 'lock',
};

interface Thumb {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

// The second player's keys. With two, the first keeps the left of the keyboard.
const pairs: [Record<string, (typeof keys)[string]>, Record<string, (typeof keys)[string]>] = [
  { KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', KeyF: 'fire', KeyG: 'jump', Space: 'jump', KeyH: 'lock', ShiftLeft: 'lock' },
  { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Comma: 'fire', Enter: 'fire', Period: 'jump', ShiftRight: 'jump', Slash: 'lock' },
];
export const seatNames = ['Juniper', 'Rowan'] as const;

// `anchor` is where Juniper's gun is on the page, for aiming with a mouse; `two` says
// whether the screen is shared, each half then taking one player's two thumbs.
export function gunReader(anchor: () => { x: number; y: number }, two: () => boolean = () => false): MakeReader<GunPad> {
  return (surface, live, signal) => {
    const seats = seatNames.map((name, seat) => {
      const knob = mark(surface, 'side-stick'),
        ring = mark(surface, 'side-jump'),
        aimer = mark(surface, 'gun-aim'),
        dot = mark(aimer, 'gun-fire'),
        label = mark(surface, 'gun-seat');
      label.textContent = name;
      for (const el of [knob, ring, aimer, label]) el.dataset.seat = String(seat);
      return { knob, ring, aimer, dot, jumped: false, tapped: false, mover: undefined as Thumb | undefined, gun: undefined as (Thumb & { aim: number | null }) | undefined, jumpers: new Set<number>() };
    });
    type Seat = (typeof seats)[number];
    const down = new Set<string>();
    let mouse: { id: number; x: number; y: number } | undefined;
    const place = (el: HTMLElement, x: number, y: number) => {
      const box = surface.getBoundingClientRect();
      el.style.left = `${x - box.left}px`;
      el.style.top = `${y - box.top}px`;
      el.dataset.held = 'true';
    };
    const rest = (el: HTMLElement) => {
      delete el.dataset.held;
      delete el.dataset.run;
      el.removeAttribute('style');
    };
    function release(id: number) {
      for (const s of seats) {
        if (s.mover?.id === id) {
          s.mover = undefined;
          rest(s.knob);
        }
        if (s.gun?.id === id) {
          s.gun = undefined;
          rest(s.aimer);
          s.dot.removeAttribute('style');
        }
        if (s.jumpers.delete(id) && !s.jumpers.size) delete s.ring.dataset.held;
      }
      if (mouse?.id === id) mouse = undefined;
    }
    // The ring, generously, and the whole corner beneath it.
    function onRing(s: Seat, x: number, y: number) {
      const at = s.ring.getBoundingClientRect();
      if (!at.width) return false;
      const reach = at.width / 2 + 22;
      const cx = at.left + at.width / 2,
        cy = at.top + at.height / 2;
      return Math.hypot(x - cx, y - cy) <= reach || (x >= cx - reach && y >= cy);
    }
    surface.addEventListener(
      'pointerdown',
      (e) => {
        if (!live()) return;
        e.preventDefault();
        try {
          surface.setPointerCapture(e.pointerId);
        } catch {
          // A synthetic or already lifted pointer cannot be captured.
        }
        if (e.pointerType === 'mouse') {
          if (e.button === 0) {
            mouse = { id: e.pointerId, x: e.clientX, y: e.clientY };
            seats[0].tapped = true;
          }
          return;
        }
        const box = surface.getBoundingClientRect();
        // Shared, each player has a half of the screen to themselves.
        const width = two() ? box.width / 2 : box.width;
        const s = seats[two() && e.clientX >= box.left + width ? 1 : 0];
        const left = box.left + (s === seats[1] ? width : 0);
        const thumb = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
        // A corner belongs to one ring only: the neighbour's half is never part of it.
        if (e.clientX >= left && onRing(s, e.clientX, e.clientY)) {
          s.jumpers.add(e.pointerId);
          s.ring.dataset.held = 'true';
          s.jumped = true;
        } else if (e.clientX < left + width / 2) {
          s.mover = thumb;
          place(s.knob, e.clientX, e.clientY);
        } else {
          s.gun = { ...thumb, aim: null };
          s.tapped = true;
          place(s.aimer, e.clientX, e.clientY);
        }
      },
      { signal },
    );
    // The origin trails a long push, so turning back answers at once.
    const trail = (t: Thumb, x: number, y: number, far: number) => {
      t.dx = x - t.x;
      t.dy = y - t.y;
      const length = Math.hypot(t.dx, t.dy);
      if (length > far) {
        t.x = x - (t.dx / length) * far;
        t.y = y - (t.dy / length) * far;
        t.dx = x - t.x;
        t.dy = y - t.y;
      }
    };
    surface.addEventListener(
      'pointermove',
      (e) => {
        if (mouse?.id === e.pointerId) Object.assign(mouse, { x: e.clientX, y: e.clientY });
        for (const s of seats) {
          const { mover, gun } = s;
          if (mover?.id === e.pointerId) {
            const was = stick(mover.dx, mover.dy).up;
            trail(mover, e.clientX, e.clientY, TRAIL + 20);
            if (!was && stick(mover.dx, mover.dy).up) s.jumped = true;
            s.knob.style.setProperty('--dx', `${Math.max(-TRAIL, Math.min(TRAIL, mover.dx))}px`);
            s.knob.style.setProperty('--dy', `${Math.max(-TRAIL, Math.min(TRAIL, mover.dy))}px`);
          }
          if (gun?.id === e.pointerId) {
            trail(gun, e.clientX, e.clientY, AIM_TRAIL);
            if (Math.hypot(gun.dx, gun.dy) >= AIM_DEAD) gun.aim = eighth(gun.dx, gun.dy);
            s.dot.style.setProperty('--dx', `${gun.dx}px`);
            s.dot.style.setProperty('--dy', `${gun.dy}px`);
          }
        }
      },
      { signal },
    );
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      surface.addEventListener(type, (e) => release(e.pointerId), { signal });
    const bound = (code: string): [number, string] | undefined => {
      if (!two()) return keys[code] ? [0, keys[code]] : undefined;
      const seat = pairs.findIndex((own) => own[code]);
      return seat < 0 ? undefined : [seat, pairs[seat][code]];
    };
    window.addEventListener(
      'keydown',
      (e) => {
        const key = bound(e.code);
        if (!key || !live() || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
        e.preventDefault();
        if (e.repeat) return;
        const [seat, name] = key;
        if (name === 'jump' && !down.has(e.code)) seats[seat].jumped = true;
        if (name === 'fire') seats[seat].tapped = true;
        down.add(e.code);
      },
      { signal },
    );
    window.addEventListener('keyup', (e) => void down.delete(e.code), { signal });
    window.addEventListener('blur', () => down.clear(), { signal });
    function padOf(seat: number): GunPad {
      const s = seats[seat];
      const own = two() ? pairs[seat] : keys;
      const holding = (name: string) => [...down].some((code) => own[code] === name);
      const push = s.mover ? stick(s.mover.dx, s.mover.dy) : { x: 0, up: false, duck: false, drop: false };
      const ax = Number(holding('right')) - Number(holding('left'));
      const ay = Number(holding('down')) - Number(holding('up'));
      const lock = holding('lock');
      const pointer = seat === 0 ? mouse : undefined;
      let aim = s.gun?.aim ?? null;
      if (pointer) {
        const from = anchor();
        aim = eighth(pointer.x - from.x, pointer.y - from.y);
      }
      const pad: GunPad = {
        x: lock ? 0 : ax || push.x,
        duck: !lock && ((ay > 0 && !ax) || push.duck),
        drop: push.drop,
        jump: holding('jump') || s.jumpers.size > 0 || push.up,
        jumped: s.jumped,
        fire: holding('fire') || !!s.gun || !!pointer || s.tapped,
        aim,
        ax,
        ay,
        lock,
      };
      s.jumped = s.tapped = false;
      return pad;
    }
    return {
      read(): GunPad {
        const pad = padOf(0);
        if (two()) pad.mate = padOf(1);
        return pad;
      },
      reset() {
        down.clear();
        for (const s of seats) {
          for (const id of [...s.jumpers, s.mover?.id, s.gun?.id]) if (id !== undefined) release(id);
          s.jumped = s.tapped = false;
        }
        if (mouse) release(mouse.id);
      },
    };
  };
}
