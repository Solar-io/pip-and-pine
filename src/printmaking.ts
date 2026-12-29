// Shared canvas primitives for the two illustrated landscape boards.
export function inks(c: CanvasRenderingContext2D) {
  const wash = (y: number, h: number, ...palette: string[]) => {
    const grad = c.createLinearGradient(0, y, 0, y + h);
    palette.forEach((col, i) => grad.addColorStop(i / (palette.length - 1), col));
    return grad;
  };
  const path = (ink: string, coords: number[]) => {
    c.beginPath();
    for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
    c.closePath();
    c.fillStyle = ink;
    c.fill();
  };
  const beam = (x: number, y: number, r: number, ink: string) => {
    const g = c.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, ink);
    g.addColorStop(1, ink.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const star = (x: number, y: number, r: number, ink: string) =>
    path(ink, [
      x,
      y - r,
      x + r * 0.23,
      y - r * 0.24,
      x + r * 0.8,
      y,
      x + r * 0.23,
      y + r * 0.24,
      x,
      y + r,
      x - r * 0.23,
      y + r * 0.24,
      x - r * 0.8,
      y,
      x - r * 0.23,
      y - r * 0.24,
    ]);
  const stroke = (ink: string, width: number, ...coords: number[]) => {
    c.beginPath();
    c.strokeStyle = ink;
    c.lineWidth = width;
    for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
    c.stroke();
  };
  return { wash, path, beam, star, stroke };
}
