// All plates and figures are drawn in field units. No external fonts or image loads.
export const ink = '#302923',
  pine = '#103c35',
  bone = '#fff6d4',
  gold = '#ffce52';
type Paint = string | CanvasGradient;
export function brush(c: CanvasRenderingContext2D) {
  function finish(fill: Paint, edge: string, width: number, path?: Path2D) {
    if (fill) {
      c.fillStyle = fill;
      if (path) c.fill(path);
      else c.fill();
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      if (path) c.stroke(path);
      else c.stroke();
    }
  }
  function shape(d: string, fill: Paint, edge = '', width = 2) {
    finish(fill, edge, width, new Path2D(d));
  }
  function oval(x: number, y: number, rx: number, ry: number, fill: Paint, edge = '', width = 2) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    finish(fill, edge, width);
  }
  function box(x: number, y: number, w: number, h: number, r: number, fill: Paint, edge = '', width = 2) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    finish(fill, edge, width);
  }
  function wash(y: number, h: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function at(x: number, y: number, sx = 1, sy = sx) {
    c.save();
    c.translate(x, y);
    c.scale(sx, sy);
  }
  function end() {
    c.restore();
  }
  return { c, shape, oval, box, wash, at, end };
}
export type Pen = ReturnType<typeof brush>;
