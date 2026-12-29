// Two people, one screen. Each gets an area that listens only to its own fingers: drag to
// walk (a floating stick, so it starts wherever the finger lands), tap to act, and a big
// button that acts while the same hand or another one is walking.
import type { Cabinet, Key } from './contract';

/** Keyboard for two: the left hand of the desk is player one, the arrows are player two. */
export const duoKeys: Record<string, readonly [0 | 1, Key]> = {
  KeyW: [0, 'up'],
  KeyS: [0, 'down'],
  KeyA: [0, 'left'],
  KeyD: [0, 'right'],
  Space: [0, 'a'],
  ArrowUp: [1, 'up'],
  ArrowDown: [1, 'down'],
  ArrowLeft: [1, 'left'],
  ArrowRight: [1, 'right'],
  Enter: [1, 'a'],
  NumpadEnter: [1, 'a'],
  ShiftRight: [1, 'a'],
};

const slop = 14; // travel before a resting finger starts to walk
const reach = 44; // the stick's centre is towed behind a finger that goes farther than this
const tap = 300;

interface Host {
  running(): boolean;
  press(seat: 0 | 1, source: string, key: Key): void;
  release(source: string): void;
  signal: AbortSignal;
}
type Stick = { id: number; x: number; y: number; at: number; moved: boolean; key?: Key };

export function duoPads(outer: HTMLElement, duo: NonNullable<Cabinet['duo']>, host: Host) {
  const { names } = duo;
  const opts = { signal: host.signal };
  const clears: (() => void)[] = [];
  for (const seat of [0, 1] as const) {
    const pad = document.createElement('div');
    pad.className = 'duo-pad';
    pad.dataset.seat = String(seat);
    pad.setAttribute('role', 'group');
    pad.setAttribute('aria-label', `${names[seat]} controls`);
    const label = document.createElement('span'),
      name = document.createElement('b'),
      how = document.createElement('small');
    name.textContent = names[seat];
    how.textContent = 'Drag to walk';
    label.append(...(duo.face ? [duo.face(seat)] : []), name, how);
    const button = document.createElement('button');
    button.type = 'button';
    button.append(...(duo.mark ? [duo.mark(seat)] : []), 'Plant');
    button.setAttribute('aria-label', `${names[seat]}: Plant`);
    // The stick rests in its own place and jumps to a finger that starts to walk.
    const knob = document.createElement('i'),
      cap = document.createElement('u');
    knob.setAttribute('aria-hidden', 'true');
    knob.append(cap);
    pad.append(knob, label, button);
    outer.append(pad);

    let stick: Stick | undefined;
    const source = (id: number) => `duo:${seat}:${id}`;
    const acting = new Set<number>();
    const act = (id: number) => {
      host.press(seat, source(id), 'a');
      acting.add(id);
      press();
    };
    const press = () => button.classList.toggle('duo-down', acting.size > 0);
    const show = (dx = 0, dy = 0) => {
      const walking = !!stick?.moved;
      pad.classList.toggle('duo-walk', walking);
      if (!stick || !walking) {
        for (const at of ['translate', '--dx', '--dy']) knob.style.removeProperty(at);
        return;
      }
      // An area that faces the far side of the table is turned round, and so are its insides.
      const box = pad.getBoundingClientRect(),
        turned = getComputedStyle(pad).rotate === '180deg',
        sign = turned ? -1 : 1;
      // It keeps its place in the layout and is only carried from there, so nothing else moves.
      const x = (turned ? box.right - stick.x : stick.x - box.left) - pad.clientLeft - knob.offsetLeft - knob.offsetWidth / 2,
        y = (turned ? box.bottom - stick.y : stick.y - box.top) - pad.clientTop - knob.offsetTop - knob.offsetHeight / 2;
      knob.style.translate = `${x}px ${y}px`;
      knob.style.setProperty('--dx', `${sign * dx}px`);
      knob.style.setProperty('--dy', `${sign * dy}px`);
    };
    const drop = () => {
      if (stick?.key) host.release(`${source(stick.id)}:walk`);
      stick = undefined;
      show();
    };
    pad.addEventListener(
      'pointerdown',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!host.running()) return;
        pad.setPointerCapture(e.pointerId);
        if ((e.target instanceof Node && button.contains(e.target)) || stick) return act(e.pointerId);
        stick = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, moved: false };
      },
      opts,
    );
    pad.addEventListener(
      'pointermove',
      (e) => {
        if (stick?.id !== e.pointerId) return;
        let dx = e.clientX - stick.x,
          dy = e.clientY - stick.y;
        const far = Math.hypot(dx, dy);
        if (far < slop) return;
        if (far > reach) {
          // Tow the centre, so that turning back answers at once.
          stick.x = e.clientX - (dx * reach) / far;
          stick.y = e.clientY - (dy * reach) / far;
          dx = e.clientX - stick.x;
          dy = e.clientY - stick.y;
        }
        stick.moved = true;
        show(dx, dy);
        // Screen directions, so it reads the same from either end of the table.
        const key: Key = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
        if (key === stick.key) return;
        if (stick.key) host.release(`${source(stick.id)}:walk`);
        stick.key = key;
        host.press(seat, `${source(stick.id)}:walk`, key);
      },
      opts,
    );
    const lift = (e: PointerEvent) => {
      if (acting.delete(e.pointerId)) {
        press();
        return host.release(source(e.pointerId));
      }
      if (stick?.id !== e.pointerId) return;
      // A finger that never travelled was a tap.
      if (e.type === 'pointerup' && !stick.moved && e.timeStamp - stick.at < tap) {
        host.press(seat, source(e.pointerId), 'a');
        host.release(source(e.pointerId));
        button.animate?.([{ translate: '0 6px' }, { translate: '0 0' }], 180);
      }
      drop();
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      pad.addEventListener(type, lift, opts);
    // Screen readers and switches click without a pointer.
    button.addEventListener(
      'click',
      (e) => {
        if (e.detail) return;
        host.press(seat, source(-1), 'a');
        host.release(source(-1));
      },
      opts,
    );
    clears.push(() => {
      for (const id of acting) host.release(source(id));
      acting.clear();
      press();
      drop();
    });
  }
  return { clear: () => clears.forEach((c) => c()) };
}
