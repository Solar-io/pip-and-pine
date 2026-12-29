export type Brush = CanvasRenderingContext2D;
export type Ink = string | CanvasGradient;

// Only the fixed illustrations use SVG paths. Keep dynamic geometry out of this cache.
const cuts = new Map<string, Path2D>();
export function shape(d: string) {
  let p = cuts.get(d);
  if (!p) cuts.set(d, (p = new Path2D(d)));
  return p;
}
export function cut(c: Brush, ink: Ink, d: string, edge?: string, width = 1) {
  const p = shape(d);
  c.fillStyle = ink;
  c.fill(p);
  if (edge) {
    c.lineWidth = width;
    c.strokeStyle = edge;
    c.stroke(p);
  }
}

export function poly(c: Brush, ink: Ink, ...points: number[]) {
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.fill();
}

export function line(c: Brush, ink: Ink, width: number, ...points: number[]) {
  c.lineWidth = width;
  c.strokeStyle = ink;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.stroke();
}

export function oval(c: Brush, ink: Ink, x: number, y: number, rx: number, ry = rx) {
  c.fillStyle = ink;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

export function wash(c: Brush, top: number, bottom: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

export function glow(c: Brush, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  oval(c, g, x, y, r);
}

/** Many ovals in one ink as a single fill: x, y, rx, ry for each. */
export function dots(c: Brush, ink: Ink, list: number[]) {
  c.fillStyle = ink;
  c.beginPath();
  for (let i = 0; i < list.length; i += 4) {
    c.moveTo(list[i]! + list[i + 2]!, list[i + 1]!);
    c.ellipse(list[i]!, list[i + 1]!, list[i + 2]!, list[i + 3]!, 0, 0, Math.PI * 2);
  }
  c.fill();
}

// Stable detail in world space, including when the camera backs up for a restart.
export function grain(i: number) {
  const f = Math.sin(i * 92.83 + 17.1) * 4318.13;
  return f - Math.floor(f);
}
