// The score line: health, power and rounds. Plain canvas, in screen pixels.
export const RIM = '#3b1c26';
const CREAM = '#fff3d6', GUTTER = '#0f3a34', GOLD = '#ffd05c';
const TAU = Math.PI * 2;

export function pill(c: CanvasRenderingContext2D, ink: string, x: number, y: number, w: number, h: number, r = h / 2) {
  if (w <= 0) return;
  c.fillStyle = ink;
  c.beginPath();
  c.roundRect(x, y, w, h, Math.min(r, w / 2));
  c.fill();
}

// `from` is the end by the portrait and `way` runs toward the clock: 1 rightwards, -1 leftwards.
export interface Gauge { from: number; way: 1 | -1; y: number; long: number; high: number }

export function health(c: CanvasRenderingContext2D, { from, way, y, long, high }: Gauge, hp: number, trail: number) {
  const x = way > 0 ? from : from - long;
  pill(c, RIM, x - 3, y - 3, long + 6, high + 6, 7);
  pill(c, GUTTER, x, y, long, high, 4);
  // Each bar empties toward the clock, keeping the part beside its portrait.
  const bar = (k: number, ink: string, shade: string) => {
    const w = long * Math.max(0, k), at = way > 0 ? from : from - w;
    pill(c, ink, at, y, w, high, 4);
    pill(c, shade, at, y + high * 0.62, w, high * 0.38, 4);
  };
  bar(trail, CREAM, '#e6cfae');
  if (hp > 0.3) bar(hp, '#ffc83d', '#ee9a2c');
  else bar(hp, '#ff6a4d', '#d23f35');
  pill(c, '#ffffff66', x + 4, y + 2, long * Math.max(0, hp) - 8, 2.4);
}

// A round won is a little gold bell; one to win, an empty hook.
export function round(c: CanvasRenderingContext2D, x: number, y: number, won: boolean) {
  c.beginPath();
  c.arc(x, y, 5.6, 0, TAU);
  c.lineWidth = 4.4;
  c.strokeStyle = RIM;
  c.stroke();
  c.fillStyle = won ? '#ffc83d' : GUTTER;
  c.fill();
  c.lineWidth = 1.8;
  c.strokeStyle = CREAM;
  c.stroke();
}

function bell(c: CanvasRenderingContext2D, x: number, y: number, r: number, swing: number, lit: boolean) {
  c.save();
  c.translate(x, y - r * 0.62);
  c.rotate(swing);
  c.scale(r / 10, r / 10);
  c.lineJoin = 'round';
  c.lineWidth = 4;
  c.strokeStyle = RIM;
  c.fillStyle = lit ? '#8a4d24' : '#46606c';
  c.beginPath();
  c.arc(0, 13.5, 2.6, 0, TAU);
  c.stroke();
  c.fill();
  const body = () => {
    c.beginPath();
    c.moveTo(0, -1);
    c.bezierCurveTo(7, -1, 6, 7, 9.5, 11.5);
    c.lineTo(-9.5, 11.5);
    c.bezierCurveTo(-6, 7, -7, -1, 0, -1);
    c.closePath();
  };
  body();
  c.stroke();
  c.fillStyle = lit ? '#ffc83d' : '#8fb3c4';
  c.fill();
  c.fillStyle = lit ? '#fff3c0' : '#c3dbe6';
  c.beginPath();
  c.ellipse(-2.6, 5, 1.3, 3.6, 0.25, 0, TAU);
  c.fill();
  c.restore();
}

// The power meter fills toward a small bell. When it gets there, the bell rings.
// `shown` lags behind `real` so each gain can be seen going in; `since` is seconds full.
export function power(c: CanvasRenderingContext2D, { from, way, y, long, high }: Gauge, real: number, shown: number, since: number, t: number, still: boolean) {
  const x = way > 0 ? from : from - long, full = real >= 1, end = from + way * (long + high * 0.2), mid = y + high / 2, r = high * 1.02;
  if (full) {
    const glow = 0.34 + (still ? 0 : Math.sin(t * 4) * 0.12);
    c.save();
    c.globalAlpha = glow;
    pill(c, GOLD, x - 7, y - 7, long + 14, high + 14, 12);
    c.restore();
  }
  pill(c, RIM, x - 3, y - 3, long + 6, high + 6, high);
  pill(c, full ? '#d9822b' : '#17314a', x, y, long, high);
  const w = long * Math.min(1, shown), at = way > 0 ? from : from - w;
  if (!full && real > shown + 0.004) {
    const to = long * Math.min(1, real);
    pill(c, CREAM, way > 0 ? from : from - to, y, to, high);
  }
  pill(c, full ? '#ffb52e' : '#4aa9cf', at, y, w, high);
  pill(c, full ? '#ffe08a' : '#a6e3f4', at + 2, y + 1.6, w - 4, high * 0.32);
  if (full && !still) {
    // Light, running along it to the bell.
    const u = (t * 0.8) % 1, band = long * 0.3;
    c.save();
    c.beginPath();
    c.roundRect(x, y, long, high, high / 2);
    c.clip();
    c.globalAlpha = Math.sin(u * Math.PI) * 0.9;
    c.fillStyle = '#fffdf0';
    const at = way > 0 ? from - band + u * (long + band) : from - u * (long + band);
    c.beginPath();
    c.moveTo(at + high * 0.5, y);
    c.lineTo(at + band + high * 0.5, y);
    c.lineTo(at + band - high * 0.5, y + high);
    c.lineTo(at - high * 0.5, y + high);
    c.fill();
    c.restore();
  }
  // The bell on its plate.
  c.beginPath();
  c.arc(end, mid, r + 1.5, 0, TAU);
  c.lineWidth = 5;
  c.strokeStyle = RIM;
  c.stroke();
  c.fillStyle = full ? '#b3261e' : '#17314a';
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = full ? GOLD : '#6f8f9f';
  c.stroke();
  if (full && !still && since < 0.7) {
    const u = since / 0.7;
    c.save();
    c.globalAlpha = 1 - u;
    c.lineWidth = 5 * (1 - u) + 1;
    c.strokeStyle = CREAM;
    c.beginPath();
    c.arc(end, mid, r + 4 + u * 26, 0, TAU);
    c.stroke();
    c.restore();
  }
  bell(c, end, mid - r * 0.06, r * 0.72, full && !still ? Math.sin(t * 13) * 0.34 : 0, full);
}

// A small red plate, for the one word that matters.
export function plate(c: CanvasRenderingContext2D, text: string, x: number, y: number, way: 1 | -1, size: number, t: number) {
  c.save();
  c.font = `800 ${size}px system-ui, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = c.measureText(text).width + size * 1.3, h = size * 1.6;
  c.translate(x + (way * w) / 2, y);
  const k = 1 + Math.sin(t * 6) * 0.03;
  c.scale(k, k);
  pill(c, RIM, -w / 2 - 2, -h / 2 - 2, w + 4, h + 5, h);
  pill(c, GOLD, -w / 2, -h / 2, w, h);
  pill(c, '#b3261e', -w / 2 + 2, -h / 2 + 2, w - 4, h - 4);
  c.fillStyle = '#fffbe8';
  c.fillText(text, 0, 0.5);
  c.restore();
}
/** The small line under a big one, on its own dark ribbon so it reads over anything; `gold` trims it for a finisher's name. */
export function caption(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, most: number, gold: boolean) {
  c.save();
  c.font = `700 ${size}px system-ui, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const wide = Math.min(most - size * 1.6, c.measureText(text).width), w = wide + size * 1.6, h = size * 1.75;
  if (gold) pill(c, GOLD, x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4);
  c.globalAlpha = gold ? 1 : 0.82;
  pill(c, RIM, x - w / 2, y - h / 2, w, h);
  c.globalAlpha = 1;
  c.fillStyle = CREAM;
  c.fillText(text, x, y + 0.5, wide);
  c.restore();
}
