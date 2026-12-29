import type { Session } from './contract';

// One phase at a time. A frame may finish the current beat, never spend
// leftover time on a message that hasn't been painted yet.
export type Beat = { ms: number; show(): void };
export function present(wrap: HTMLElement, beats: Beat[], finish: () => void, fast = false): Session & { skip(): void } {
  const dialog = document.querySelector('dialog');
  let frame: number | undefined, last: number | undefined;
  // A window may already be unfocused at mount. Only an observed blur
  // pauses play; do not depend on hasFocus() in a shared browser.
  let blurred = false, away = false, dead = false, index = 0, elapsed = 0;
  const blocked = () => blurred || away || document.hidden || dialog?.open;
  function pause() {
    if (dead) return;
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = last = undefined;
    wrap.dataset.paused = 'true';
  }
  function resume() {
    if (dead || frame !== undefined || blocked()) return;
    if (wrap.dataset.paused !== 'false') wrap.dataset.paused = 'false';
    frame = window.requestAnimationFrame(tick);
  }
  function tick(now: number) {
    if (dead || frame === undefined) return;
    frame = undefined;
    if (blocked()) return pause();
    if (fast) {
      destroy();
      finish();
      return;
    }
    if (last !== undefined) elapsed += Math.min(80, now - last);
    last = now;
    if (elapsed >= beats[index].ms) {
      elapsed = 0;
      if (++index === beats.length) {
        destroy();
        finish();
        return;
      }
      beats[index].show();
    }
    resume();
  }
  function blur() { blurred = true; pause(); }
  function focus() { blurred = false; resume(); }
  function hide() { away = true; pause(); }
  function show() { away = false; resume(); }
  function visibility() { if (document.hidden) pause(); else resume(); }
  function destroy() {
    if (dead) return;
    pause();
    dead = true;
    dialog?.removeEventListener('close', resume);
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('blur', blur);
    window.removeEventListener('focus', focus);
    window.removeEventListener('pagehide', hide);
    window.removeEventListener('pageshow', show);
  }
  dialog?.addEventListener('close', resume);
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('blur', blur);
  window.addEventListener('focus', focus);
  window.addEventListener('pagehide', hide);
  window.addEventListener('pageshow', show);
  beats[0].show();
  pause();
  resume();
  return { pause, destroy, skip() {
    if (!dead && !blocked()) fast = true;
  } };
}
