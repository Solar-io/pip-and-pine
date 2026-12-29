// Thumbs and keys, reduced to one pad. Left half: a floating stick wherever it lands.
// Right half: the upper part throws or boosts, the rest jumps; a flick also throws.
export interface Pad {
  x: number; // -1 to 1
  y: number; // -1 up, 1 down
  run: boolean;
  jump: boolean;
  jumped: boolean; // jump went down since the last step
  acted: boolean;
}
export const idle = (): Pad => ({ x: 0, y: 0, run: false, jump: false, jumped: false, acted: false });

const DEAD = 9,
  REACH = 40,
  RUN = 62,
  FLICK = 42;

export function stick(dx: number, dy: number) {
  const x = Math.abs(dx) < DEAD ? 0 : Math.sign(dx) * Math.min(1, Math.abs(dx) / REACH);
  const y = Math.abs(dy) > 34 && Math.abs(dy) > Math.abs(dx) ? Math.sign(dy) : 0;
  return { x, y, run: Math.abs(dx) >= RUN };
}

const keys: Record<string, 'left' | 'right' | 'up' | 'down' | 'jump' | 'run'> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  KeyA: 'left',
  KeyD: 'right',
  KeyW: 'up',
  KeyS: 'down',
  Space: 'jump',
  KeyZ: 'jump',
  KeyX: 'run',
  ShiftLeft: 'run',
  ShiftRight: 'run',
};

export function controls(surface: HTMLElement, knob: HTMLElement, button: HTMLElement, live: () => boolean, signal: AbortSignal) {
  const down = new Set<string>();
  let jumped = false,
    acted = false;
  let mover: { id: number; x: number; y: number; dx: number; dy: number } | undefined;
  const taps = new Map<number, { x: number; y: number; jump: boolean; flicked: boolean }>();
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
    if (taps.delete(id) && ![...taps.values()].some((t) => t.jump)) rest(button);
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
        const jump = e.clientY > box.top + box.height * 0.42;
        taps.set(e.pointerId, { x: e.clientX, y: e.clientY, jump, flicked: false });
        if (jump) {
          jumped = true;
          place(button, e.clientX, e.clientY);
        } else acted = true;
      }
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
        if (Math.abs(mover.dx) > RUN + 16) {
          mover.x = e.clientX - Math.sign(mover.dx) * (RUN + 16);
          mover.dx = e.clientX - mover.x;
        }
        knob.style.setProperty('--dx', `${Math.max(-RUN, Math.min(RUN, mover.dx))}px`);
        knob.dataset.run = String(Math.abs(mover.dx) >= RUN);
      }
      const tap = taps.get(e.pointerId);
      if (tap && !tap.flicked && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > FLICK) {
        tap.flicked = true;
        acted = true;
      }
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
      if ((key === 'jump' || key === 'up') && !down.has(e.code)) jumped = true;
      if (key === 'run' && !down.has(e.code)) acted = true;
      down.add(e.code);
    },
    { signal },
  );
  window.addEventListener('keyup', (e) => void down.delete(e.code), { signal });
  const holding = (name: string) => [...down].some((code) => keys[code] === name);
  return {
    read(): Pad {
      const push = mover ? stick(mover.dx, mover.dy) : { x: 0, y: 0, run: false };
      const x = Number(holding('right')) - Number(holding('left'));
      const y = Number(holding('down')) - Number(holding('up'));
      const pad = {
        x: x || push.x,
        y: y || push.y,
        run: push.run || holding('run'),
        jump: holding('jump') || holding('up') || [...taps.values()].some((t) => t.jump),
        jumped,
        acted,
      };
      jumped = acted = false;
      return pad;
    },
    reset() {
      down.clear();
      for (const id of [...taps.keys()]) release(id);
      if (mover) release(mover.id);
      jumped = acted = false;
    },
  };
}
