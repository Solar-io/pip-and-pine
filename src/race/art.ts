export type Pen = CanvasRenderingContext2D;
export const ink = '#183442';
export const cream = '#fff4ce';
export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

export function oval(c: Pen, color: string, x: number, y: number, rx: number, ry: number, tilt = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, tilt, 0, 2 * Math.PI);
  c.fill();
}
export function poly(c: Pen, color: string, ...xy: number[]) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(xy[0], xy[1]);
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.closePath();
  c.fill();
}
export function wash(c: Pen, y: number, end: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, end);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  c.fillStyle = g;
  c.fillRect(0, y, 1024, end - y);
}
