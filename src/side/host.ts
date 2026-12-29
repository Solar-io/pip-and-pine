// The full-screen stage: canvas, fixed 60 Hz clock, HUD, cover layer and touch surface.
import { controls, type Pad } from './input';
import { STEP } from './physics';

// What turns thumbs and keys into one step's input.
export interface Reader<P> {
  read(): P;
  reset(): void;
}
export type MakeReader<P> = (surface: HTMLElement, live: () => boolean, signal: AbortSignal) => Reader<P>;

export interface Stage<P = Pad> {
  step(pad: P): void; // one 60 Hz tick, only while running
  paint?(ctx: CanvasRenderingContext2D, width: number, height: number, t: number): void; // CSS pixels
  halt(): void; // Escape, P, rotation: stop and show the pause panel
  // A stage with its own renderer takes the canvas itself: no 2D context, and paint gets none.
  own?: (width: number, height: number, t: number, ratio: number) => void;
}

// The platformer's marks: a stick, a jump ring and the throw hint.
const platform: MakeReader<Pad> = (surface, live, signal) => {
  const [knob, jump] = ['side-stick', 'side-jump', 'side-act'].map((name) => mark(surface, name));
  return controls(surface, knob, jump, live, signal);
};
export function mark(parent: HTMLElement, name: string) {
  const el = document.createElement('i');
  el.className = name;
  el.setAttribute('aria-hidden', 'true');
  parent.append(el);
  return el;
}

export function mountHost<P = Pad>(root: HTMLElement, label: string, stage: Stage<P>, reader = platform as unknown as MakeReader<P>) {
  const abort = new AbortController();
  const { signal } = abort;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, name: string, parent: HTMLElement) => {
    const el = document.createElement(tag);
    el.className = name;
    parent.append(el);
    return el;
  };
  const side = make('section', 'side', root);
  side.setAttribute('aria-label', label);
  const canvas = make('canvas', 'side-canvas', side);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  const touch = make('div', 'side-touch', side);
  const hud = make('header', 'side-hud', side);
  const layer = make('div', 'side-layer', side);
  const ctx = stage.own ? undefined : canvas.getContext('2d')!;
  let running = false,
    last = 0,
    owed = 0,
    clock = 0,
    request = 0,
    width = 0,
    height = 0,
    ratio = 1;
  const pad = reader(touch, () => running, signal);

  function size() {
    const box = side.getBoundingClientRect();
    const w = Math.round(box.width) || window.innerWidth,
      h = Math.round(box.height) || window.innerHeight;
    const r = Math.min(2, window.devicePixelRatio || 1);
    if (w === width && h === height && r === ratio) return;
    const turned = !!width && w > h !== width > height;
    width = w;
    height = h;
    ratio = r;
    canvas.width = Math.round(w * r);
    canvas.height = Math.round(h * r);
    if (turned && running) stage.halt();
  }
  function frame(now: number) {
    request = requestAnimationFrame(frame);
    size();
    const passed = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    clock += passed;
    if (running) {
      owed += passed;
      while (running && owed >= STEP) {
        owed -= STEP;
        stage.step(pad.read());
      }
    }
    if (!ctx) return stage.own!(width, height, clock, ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    stage.paint!(ctx, width, height, clock);
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if ((e.code !== 'Escape' && e.code !== 'KeyP') || e.repeat || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      stage.halt();
    },
    { signal },
  );
  window.addEventListener('orientationchange', () => running && stage.halt(), { signal });
  request = requestAnimationFrame(frame);
  return {
    side,
    canvas,
    hud,
    layer,
    touch,
    signal,
    run(on: boolean) {
      if (on === running) return;
      running = on;
      owed = 0;
      pad.reset();
      side.dataset.running = String(on);
    },
    running: () => running,
    size: () => ({ width, height }),
    destroy() {
      running = false;
      cancelAnimationFrame(request);
      abort.abort();
      side.remove();
    },
  };
}
export type Host = ReturnType<typeof mountHost>;
