// Left half of the glass steers wherever the thumb lands; the right half is split into two or
// three big zones that a thumb can slide between. Keys go through the same pad.
import { type Pad, hands } from './drive';
import type { View } from './layout';

export type Zone = 'steer' | 'gas' | 'drift' | 'nitro';
/** Upright, the zones stand side by side; on its side, one above the other. Lowest or innermost is used most. */
export const zones = (autoGas: boolean): Zone[] => (autoGas ? ['drift', 'nitro'] : ['gas', 'drift', 'nitro']);
export function zoneAt(x: number, y: number, w: number, h: number, upright: boolean, autoGas: boolean): Zone {
  if (x < w / 2) return 'steer';
  const row = zones(autoGas);
  const along = upright ? (x - w / 2) / (w / 2) : 1 - y / h;
  return row[Math.max(0, Math.min(row.length - 1, Math.floor(along * row.length)))];
}
const DEAD = 11, // pixels before the stick means anything
  REACH = 46,
  TRAIL = 58; // past this the middle of the stick comes along
const keys: Record<string, 'left' | 'right' | 'gas' | 'brake' | 'drift' | 'nitro'> = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake',
  Space: 'drift', KeyZ: 'drift', KeyX: 'nitro', ShiftLeft: 'nitro', ShiftRight: 'nitro',
};
export interface Options {
  view: View;
  steering: 'point' | 'wheel';
  autoGas: boolean;
}
export function controls(surface: HTMLElement, knob: HTMLElement, marks: Map<Zone, HTMLElement>, live: () => boolean, options: () => Options, signal: AbortSignal) {
  const down = new Set<string>();
  const thumbs = new Map<number, Zone>();
  let stick: { id: number; x: number; y: number; dx: number; dy: number } | undefined;
  let wheel = 0,
    usedKeys = false;
  const zone = (e: PointerEvent) => {
    const box = surface.getBoundingClientRect(),
      { view, autoGas } = options();
    return zoneAt(e.clientX - box.left, e.clientY - box.top, box.width, box.height, view.turned, autoGas);
  };
  const light = () => {
    const held = new Set(thumbs.values());
    for (const [name, el] of marks) el.toggleAttribute('data-held', held.has(name));
  };
  const show = () => {
    if (!stick) return;
    const box = surface.getBoundingClientRect();
    knob.style.left = `${stick.x - box.left}px`;
    knob.style.top = `${stick.y - box.top}px`;
    const far = Math.hypot(stick.dx, stick.dy) || 1,
      kept = Math.min(far, REACH) / far;
    knob.style.setProperty('--dx', `${stick.dx * kept}px`);
    knob.style.setProperty('--dy', `${options().steering === 'wheel' ? 0 : stick.dy * kept}px`);
    knob.dataset.held = '';
  };
  const release = (id: number) => {
    if (thumbs.delete(id)) light();
    if (stick?.id !== id) return;
    stick = undefined;
    delete knob.dataset.held;
    knob.removeAttribute('style');
  };
  surface.addEventListener(
    'pointerdown',
    (e) => {
      if (!live() || e.pointerType === 'mouse') return;
      e.preventDefault();
      usedKeys = false;
      try {
        surface.setPointerCapture(e.pointerId);
      } catch {
        // A made-up or already lifted pointer cannot be captured.
      }
      const where = zone(e);
      if (where !== 'steer') {
        thumbs.set(e.pointerId, where);
        light();
      } else if (!stick) {
        stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
        show();
      }
    },
    { signal },
  );
  surface.addEventListener(
    'pointermove',
    (e) => {
      if (thumbs.has(e.pointerId)) {
        const where = zone(e);
        if (where !== 'steer' && where !== thumbs.get(e.pointerId)) {
          thumbs.set(e.pointerId, where);
          light();
        }
      }
      if (stick?.id !== e.pointerId) return;
      stick.dx = e.clientX - stick.x;
      stick.dy = e.clientY - stick.y;
      const far = Math.hypot(stick.dx, stick.dy);
      if (far > TRAIL) {
        stick.x += stick.dx * (1 - TRAIL / far);
        stick.y += stick.dy * (1 - TRAIL / far);
        stick.dx = e.clientX - stick.x;
        stick.dy = e.clientY - stick.y;
      }
      show();
    },
    { signal },
  );
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) surface.addEventListener(type, (e) => release(e.pointerId), { signal });
  surface.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (!keys[e.code] || !live() || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      usedKeys = true;
      down.add(e.code);
    },
    { signal },
  );
  window.addEventListener('keyup', (e) => void down.delete(e.code), { signal });
  const holding = (name: string) => [...down].some((code) => keys[code] === name);
  return {
    /** Once a tick. */
    read(): Pad {
      const { view, steering } = options();
      const pad = hands();
      const held = new Set(thumbs.values());
      // A key is all or nothing; the wheel takes a moment to follow so that a tap is a nudge.
      const want = Number(holding('right')) - Number(holding('left'));
      wheel = want ? Math.max(-1, Math.min(1, (wheel * want < 0 ? 0 : wheel) + want * 0.17)) : 0;
      pad.turn = wheel;
      if (stick && !want) {
        if (steering === 'wheel') pad.turn = Math.abs(stick.dx) < 4 ? 0 : Math.max(-1, Math.min(1, stick.dx / REACH));
        else if (Math.hypot(stick.dx, stick.dy) >= DEAD) pad.aim = view.world(Math.atan2(stick.dy, stick.dx));
      }
      pad.gas = held.has('gas') || holding('gas');
      pad.drift = held.has('drift') || holding('drift');
      pad.nitro = held.has('nitro') || holding('nitro');
      pad.brake = holding('brake');
      return pad;
    },
    keyboard: () => usedKeys,
    reset() {
      down.clear();
      wheel = 0;
      for (const id of [...thumbs.keys()]) release(id);
      if (stick) release(stick.id);
    },
  };
}
