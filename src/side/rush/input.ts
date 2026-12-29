// Two thumbs: a floating stick anywhere on the left half, and the whole right half jumps.
import { mark, type MakeReader } from '../host';
import { stick } from '../input';
import type { Pad } from './world';

const TRAVEL = 62;
const keys: Record<string, 'left' | 'right' | 'down' | 'jump'> = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowDown: 'down', KeyS: 'down',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyZ: 'jump', KeyX: 'jump', KeyJ: 'jump', KeyK: 'jump',
};

export const rushReader: MakeReader<Pad> = (surface, live, signal) => {
  const knob = mark(surface, 'side-stick'),
    button = mark(surface, 'side-jump');
  const down = new Set<string>();
  const jumps = new Set<number>();
  let jumped = false;
  let mover: { id: number; x: number; y: number; dx: number; dy: number } | undefined;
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
    if (mover?.id === id) {
      mover = undefined;
      rest(knob);
    }
    if (jumps.delete(id) && !jumps.size) rest(button);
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
      const box = surface.getBoundingClientRect();
      if (e.clientX < box.left + box.width / 2) {
        mover = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
        place(knob, e.clientX, e.clientY);
      } else {
        jumps.add(e.pointerId);
        jumped = true;
        place(button, e.clientX, e.clientY);
      }
    },
    { signal },
  );
  surface.addEventListener(
    'pointermove',
    (e) => {
      if (mover?.id !== e.pointerId) return;
      mover.dx = e.clientX - mover.x;
      mover.dy = e.clientY - mover.y;
      // The origin trails a long push, so turning back or ducking answers at once.
      const far = Math.hypot(mover.dx, mover.dy);
      if (far > TRAVEL + 16) {
        const keep = (TRAVEL + 16) / far;
        mover.x = e.clientX - (mover.dx *= keep);
        mover.y = e.clientY - (mover.dy *= keep);
      }
      for (const [name, v] of [['--dx', mover.dx], ['--dy', mover.dy]] as const) knob.style.setProperty(name, `${Math.max(-TRAVEL, Math.min(TRAVEL, v))}px`);
      knob.dataset.run = String(Math.abs(mover.dx) >= TRAVEL);
    },
    { signal },
  );
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    surface.addEventListener(type, (e) => release(e.pointerId), { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      const key = keys[e.code];
      if (!key || !live() || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      if (e.repeat) return;
      if (key === 'jump' && !down.has(e.code)) jumped = true;
      down.add(e.code);
    },
    { signal },
  );
  window.addEventListener('keyup', (e) => void down.delete(e.code), { signal });
  const holding = (name: string) => [...down].some((code) => keys[code] === name);
  return {
    read(): Pad {
      const push = mover ? stick(mover.dx, mover.dy) : { x: 0, y: 0 };
      // A thumb pulled mostly down means down, not a slow walk.
      const x = Number(holding('right')) - Number(holding('left')) || (push.y ? 0 : push.x);
      const pad = { x, y: holding('down') || push.y > 0 ? 1 : 0, jump: holding('jump') || jumps.size > 0, jumped };
      jumped = false;
      return pad;
    },
    reset() {
      down.clear();
      for (const id of [...jumps]) release(id);
      if (mover) release(mover.id);
      jumped = false;
    },
  };
};
