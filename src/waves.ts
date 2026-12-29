// This clock belongs to a running table, never the saved game. It measures
// foreground wall time, not simulation ticks (which can run at double speed).
export class WaveClock {
  auto = false;
  private deadline?: number;
  private remaining = 0;

  get seconds() {
    return Math.ceil(this.remaining / 1000);
  }

  toggle() {
    this.auto = !this.auto;
    this.reset();
  }

  private reset() {
    this.deadline = undefined;
    this.remaining = 0;
  }

  pause(now: number) {
    if (this.deadline === undefined) return;
    this.remaining = Math.max(1, this.deadline - now);
    this.deadline = undefined;
  }

  advance(now: number, ready: boolean) {
    if (!this.auto || !ready) {
      this.reset();
      return false;
    }
    this.deadline ??= now + (this.remaining || 5000);
    this.remaining = Math.max(0, this.deadline - now);
    if (this.remaining > 0) return false;
    this.reset();
    return true;
  }
}
