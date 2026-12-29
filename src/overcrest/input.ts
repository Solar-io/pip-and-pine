// Thumbs and keys, reduced to one pad. Left 55%: a relative drag steers. Right:
// the upper button is Nitro, the lower one Drift. Every finger is its own.
import type { Pad } from './contract';
import { mark, type MakeReader } from '../side/host';

const REACH = 56; // a thumb's travel to full lock
export const LEFT = 0.55;

const keys: Record<string, 'left' | 'right' | 'drift' | 'nitro'> = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowDown: 'drift', ShiftLeft: 'drift', ShiftRight: 'drift', KeyZ: 'drift',
  ArrowUp: 'nitro', Space: 'nitro', KeyX: 'nitro',
};

export interface ThumbReader extends ReturnType<MakeReader<Pad>> {
  // Show the thumbs and the meter on the marks.
  show(nitro: number): void;
}

export function thumbReader(): MakeReader<Pad> {
  return (surface, live, signal) => {
    const [wheel, drift, boost] = ['oc-wheel', 'oc-drift', 'oc-boost'].map((name) => mark(surface, name));
    const down = new Set<string>();
    let wheeler: { id: number; x: number; steer: number } | undefined;
    const thumbs = new Map<number, 'drift' | 'nitro'>();
    const holding = (name: string) => [...down].some((code) => keys[code] === name);
    const steering = () => Number(holding('right')) - Number(holding('left')) || (wheeler?.steer ?? 0);

    // Which button a finger on the right means: the nearer of the two, by height.
    function button(y: number, box: DOMRect) {
      const a = drift.getBoundingClientRect(), b = boost.getBoundingClientRect();
      // Unstyled or hidden marks have no size: fall back on where they belong.
      const line = a.height && b.height ? (a.top + b.bottom) / 2 : box.bottom - 140;
      return y > line ? 'drift' : 'nitro';
    }
    function release(id: number) {
      if (wheeler?.id === id) wheeler = undefined;
      thumbs.delete(id);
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
        if (e.clientX < box.left + box.width * LEFT) wheeler = { id: e.pointerId, x: e.clientX, steer: 0 };
        else thumbs.set(e.pointerId, button(e.clientY, box));
      },
      { signal },
    );
    surface.addEventListener(
      'pointermove',
      (e) => {
        if (wheeler?.id === e.pointerId) {
          // The centre trails a long push, so turning back answers at once.
          wheeler.x = Math.max(e.clientX - REACH, Math.min(e.clientX + REACH, wheeler.x));
          wheeler.steer = (e.clientX - wheeler.x) / REACH;
        } else if (thumbs.has(e.pointerId)) thumbs.set(e.pointerId, button(e.clientY, surface.getBoundingClientRect()));
      },
      { signal },
    );
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      surface.addEventListener(type, (e) => release(e.pointerId), { signal });
    window.addEventListener(
      'keydown',
      (e) => {
        if (!keys[e.code] || !live() || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
        e.preventDefault();
        down.add(e.code);
      },
      { signal },
    );
    window.addEventListener('keyup', (e) => void down.delete(e.code), { signal });
    const reader: ThumbReader = {
      read: () => ({
        steer: steering(),
        drift: holding('drift') || [...thumbs.values()].includes('drift'),
        nitro: holding('nitro') || [...thumbs.values()].includes('nitro'),
      }),
      reset() {
        down.clear();
        wheeler = undefined;
        thumbs.clear();
      },
      show(nitro) {
        const pad = reader.read();
        wheel.style.setProperty('--steer', pad.steer.toFixed(2));
        wheel.dataset.on = String(!!wheeler || holding('left') || holding('right'));
        drift.dataset.on = String(pad.drift);
        boost.dataset.on = String(pad.nitro);
        boost.style.setProperty('--n', nitro.toFixed(2));
      },
    };
    return reader;
  };
}
