// Cut each fixed silhouette once. Moving pieces use the canvas transform, never
// coordinates from the simulation in the path cache.
const plates = new Map<string, Path2D>();
export const key = '#251c32', paper = '#fff6ce', gold = '#ffcb43';

export function press(c: CanvasRenderingContext2D) {
  function cut(d: string, fill = key, weight = 0, edge = key) {
    let p = plates.get(d);
    if (!p) {
      p = new Path2D(d);
      plates.set(d, p);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (weight) {
      c.strokeStyle = edge;
      c.lineWidth = weight;
      c.stroke(p);
    }
  }
  function spot(x: number, y: number, r: number, fill: string, weight = 0, edge = key) {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (weight) {
      c.strokeStyle = edge;
      c.lineWidth = weight;
      c.stroke();
    }
  }
  function meter(top: number, width: number, fraction: number, color = '#aaff75') {
    c.fillStyle = key;
    c.fillRect(-width / 2 - 2, top, width + 4, 8);
    c.fillStyle = color;
    c.fillRect(-width / 2, top + 2, width * fraction, 4);
  }
  function dazed(span: number) {
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * span, side * 5 - 4);
      cut('M0 -10L3 -3L10 -2L5 3L6 10L0 6L-7 9L-5 2L-10 -4L-3 -4Z', '#ffed63', 2);
      c.restore();
    }
  }
  return { c, cut, spot, meter, dazed };
}
export type Press = ReturnType<typeof press>;
