// Auto waves are on unless this device has turned them off. The choice is shared by
// every defense game and, like sound, is not part of the library or its backups.
const KEY = 'pip-and-pine:auto-waves';
let unsaved: string | undefined; // private browsing: the choice lasts for this visit
export function autoWaves() {
  if (unsaved !== undefined) return unsaved !== 'off';
  try { return window.localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}
function keep(on: boolean) {
  const value = on ? 'on' : 'off';
  unsaved = undefined;
  try { window.localStorage.setItem(KEY, value); } catch { unsaved = value; }
}

// This clock belongs to a running table, never the saved game. It measures
// foreground wall time, not simulation ticks (which can run at double speed).
export class WaveClock {
  auto = autoWaves();
  // A table just opened waits for its player. Waves follow by themselves only
  // after one has run here, so a reopened game never starts on its own.
  private begun = false;
  private deadline?: number;
  private remaining = 0;

  constructor(readonly wait = 5000) {}

  get seconds() {
    return Math.ceil(this.remaining / 1000);
  }

  /** Whether the next wave will come without a tap. */
  get rolling() {
    return this.auto && this.begun;
  }

  toggle() {
    this.auto = !this.auto;
    keep(this.auto);
    this.reset();
  }

  /** Give the player the whole wait again, after an order between waves. */
  reset() {
    this.deadline = undefined;
    this.remaining = 0;
  }

  pause(now: number) {
    if (this.deadline === undefined) return;
    this.remaining = Math.max(1, this.deadline - now);
    this.deadline = undefined;
  }

  /** True once, when the next wave is due. `ready` is false while the player is choosing. */
  advance(now: number, live: boolean, ready: boolean) {
    if (live) this.begun = true;
    if (!this.rolling || live || !ready) {
      this.reset();
      return false;
    }
    this.deadline ??= now + (this.remaining || this.wait);
    this.remaining = Math.max(0, this.deadline - now);
    if (this.remaining > 0) return false;
    this.reset();
    return true;
  }
}
