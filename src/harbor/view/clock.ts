// One clock drives every wait, hop and count, so pausing stops all of them and skipping ends all
// of them. After destroy nothing settles: a turn left mid-air simply never continues.

import { speed } from './speed';

export interface Clock {
  readonly fast: boolean;
  sleep(ms: number): Promise<void>;
  tween(ms: number, step: (part: number) => void): Promise<void>;
  animate(node: Element, frames: Keyframe[], ms: number, easing?: string, delay?: number): Promise<void>;
  skip(): void;
  /** A new decision: play at normal pace again. */
  settle(): void;
  /** Held while the player reads a deed. */
  hold(on: boolean): void;
  pause(): void;
  destroy(): void;
}

interface Wait {
  left: number;
  total: number;
  step?: (part: number) => void;
  done(): void;
}

/** `rate` is 1 at normal speed and larger when slower. */
export function clockwork(root: HTMLElement, rate: () => number = speed): Clock {
  // The app's own dialog, such as How to play.
  const dialog = document.querySelector<HTMLDialogElement>('body > dialog');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const waits = new Set<Wait>();
  const moving = new Set<Animation>();
  let frame = 0;
  let last = 0;
  let held = false;
  let stopped = false;
  let dead = false;
  let fast = false;

  const blocked = () => dead || held || stopped || document.hidden;
  function stop() {
    window.cancelAnimationFrame(frame);
    frame = last = 0;
    for (const a of moving) a.pause();
  }
  function go() {
    if (blocked() || frame) return;
    for (const a of moving) a.play();
    if (waits.size) frame = window.requestAnimationFrame(tick);
  }
  function tick(now: number) {
    frame = 0;
    if (blocked()) return stop();
    // A stalled tab may not jump the story forward.
    const spent = last ? Math.min(80, now - last) : 0;
    last = now;
    for (const wait of [...waits]) {
      wait.left -= spent;
      wait.step?.(Math.min(1, 1 - wait.left / wait.total));
      if (wait.left <= 0) {
        waits.delete(wait);
        wait.done();
      }
    }
    if (waits.size) frame = window.requestAnimationFrame(tick);
    else last = 0;
  }
  function resume() {
    if (document.hidden || dialog?.open) return;
    stopped = false;
    go();
  }
  function visibility() {
    if (document.hidden) stop();
    else resume();
  }
  dialog?.addEventListener('close', resume);
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('focus', resume);
  window.addEventListener('pageshow', resume);
  root.addEventListener('pointerdown', resume);

  const clock: Clock = {
    get fast() {
      return fast;
    },
    tween(ms, step) {
      return new Promise((done) => {
        if (dead) return;
        if (fast || ms <= 0) {
          step(1);
          return done();
        }
        const total = ms * rate();
        waits.add({ left: total, total, step, done });
        go();
      });
    },
    sleep: (ms) => clock.tween(ms, () => {}),
    animate(node, frames, ms, easing = 'linear', delay = 0) {
      return new Promise((done) => {
        if (dead) return;
        if (fast || calm.matches) return done();
        const a = node.animate(frames, { duration: ms * rate(), delay: delay * rate(), easing });
        moving.add(a);
        a.onfinish = () => {
          moving.delete(a);
          if (!dead) done();
        };
        if (blocked()) a.pause();
      });
    },
    skip() {
      if (dead) return;
      fast = true;
      held = stopped = false;
      for (const a of [...moving]) a.finish();
      for (const wait of [...waits]) {
        waits.delete(wait);
        wait.step?.(1);
        wait.done();
      }
    },
    settle() {
      fast = false;
    },
    hold(on) {
      held = on;
      if (on) stop();
      else go();
    },
    pause() {
      stopped = true;
      stop();
    },
    destroy() {
      dead = true;
      stop();
      for (const a of [...moving]) a.cancel();
      moving.clear();
      waits.clear();
      dialog?.removeEventListener('close', resume);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('focus', resume);
      window.removeEventListener('pageshow', resume);
      root.removeEventListener('pointerdown', resume);
    },
  };
  return clock;
}
