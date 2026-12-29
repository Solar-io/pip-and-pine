import type { Bleed } from '../../contract';
import { room, spread } from '../../room';
import { wardrobe } from './wardrobe';
import { start } from './swim';
import { levels, type Arena, type Level } from './world';

// The host owns time, keyboard, Boost, and checkpoints. This adapter owns only
// the pressure-free floating stick, lens and pre-start current selector.
export function riverControls(
  outer: HTMLElement,
  canvas: HTMLCanvasElement,
  state: Arena,
  running: () => boolean,
  change: () => void,
  boost: (source: string, on: boolean) => void,
  bleed: Bleed,
  signal: AbortSignal,
) {
  outer.classList.add('coil-arena');
  const opts = { signal };
  const stick = document.createElement('div');
  stick.className = 'coil-stick';
  stick.hidden = true;
  canvas.after(stick);
  let pointer: number | undefined,
    ox = 0,
    oy = 0,
    pending: number | undefined;
  // Once one thumb is steering, any other thumb on the water boosts for as long as it stays.
  const boosters = new Set<number>();
  function ease(id: number) {
    if (boosters.delete(id)) boost(`thumb:${id}`, false);
  }
  function clear() {
    const id = pointer;
    pointer = pending = undefined;
    stick.hidden = true;
    if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    for (const other of [...boosters]) ease(other);
  }
  function point(e: PointerEvent) {
    if (e.pointerId !== pointer || !running()) return;
    const dx = e.clientX - ox,
      dy = e.clientY - oy,
      d = Math.hypot(dx, dy);
    if (d < 5) return;
    pending = Math.atan2(dy, dx);
    // Follow long drags so steering never sticks against a screen edge.
    const reach = Math.min(d, 36) / d;
    ox = e.clientX - dx * reach;
    oy = e.clientY - dy * reach;
    const box = canvas.getBoundingClientRect();
    stick.style.left = `${ox - box.left}px`;
    stick.style.top = `${oy - box.top}px`;
    stick.style.setProperty('--dx', `${dx * reach}px`);
    stick.style.setProperty('--dy', `${dy * reach}px`);
    stick.hidden = false;
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!running() || e.button !== 0) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      if (pointer !== undefined) {
        boosters.add(e.pointerId);
        boost(`thumb:${e.pointerId}`, true);
        return;
      }
      pointer = e.pointerId;
      ox = e.clientX;
      oy = e.clientY;
    },
    opts,
  );
  canvas.addEventListener('pointermove', point, opts);
  canvas.addEventListener(
    'pointerup',
    (e) => {
      ease(e.pointerId);
      if (pointer !== e.pointerId) return;
      point(e); // retain a quick flick until the next simulation step
      pointer = undefined;
      stick.hidden = true;
    },
    opts,
  );
  for (const type of ['pointercancel', 'lostpointercapture'] as const)
    canvas.addEventListener(
      type,
      (e) => {
        ease(e.pointerId);
        if (e.pointerId === pointer) clear();
      },
      opts,
    );
  signal.addEventListener('abort', clear, { once: true });

  let closet: ReturnType<typeof wardrobe> | undefined;
  if (state.tick) {
    outer.querySelector('.arc-cover span')!.textContent = '▶ Resume';
  } else {
    const tip = document.createElement('small');
    tip.className = 'coil-tip';
    tip.textContent = 'Cross your own tail freely. Eat to grow wider.';
    outer.querySelector('.arc-cover span')!.append(tip);
    const choices = document.createElement('div');
    choices.className = 'coil-currents';
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', 'Current difficulty');
    const buttons = levels.map((label, i) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.setAttribute('aria-pressed', String(i === state.level));
      button.onclick = () => {
        if (running() || state.tick || state.level === i) return;
        Object.assign(state, start(i as Level, state.records, state.rng, state.depth));
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
        closet?.shut();
        change();
      };
      choices.append(button);
      return button;
    });
    outer.querySelector('.arc-pad')!.before(choices);
    // Checkpoints from before kings and skins keep playing as they were.
    if (state.depth) closet = wardrobe(outer, choices, state, running, change);
  }
  // The lens is set by the clear part of the screen. The water runs on behind a notch.
  // A tablet shows more river, not a bigger swimmer.
  function fit() {
    if (!outer.classList.contains('arc-live')) return;
    const clear = room(outer);
    const ratio = clear.width / Math.max(1, clear.height);
    const near = Math.max(560, Math.min(clear.width, clear.height) / 1.3);
    const h = Math.round(Math.max(near, near / ratio));
    spread(canvas, h * ratio, h, clear, Math.max(1, clear.height) / h, bleed);
  }
  const observer = new ResizeObserver(fit);
  observer.observe(outer);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  return {
    clear,
    fit,
    takeAim() {
      const aim = pending;
      pending = undefined;
      return aim;
    },
    launch() {
      closet?.shut();
      outer.querySelector('.coil-currents')?.remove();
    },
  };
}
