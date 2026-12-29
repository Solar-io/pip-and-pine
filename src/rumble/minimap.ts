// Where you are and where everybody else is: the whole course, small, with a dot per truck.
import type { Truck } from '../trucks';
import type { Look } from './career';
import type { Course } from './tracks';

export function createMinimap(canvas: HTMLCanvasElement) {
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Course map with every truck');
  const road = document.createElement('canvas');
  const SIZE = 360;
  let k = 1,
    x0 = 0,
    y0 = 0,
    me = 0;
  let looks: Look[] = [];
  return {
    load(track: Course, field: Look[], seat: number) {
      (looks = field), (me = seat);
      const all = [...track.points, ...track.cuts.flatMap((c) => c.points)];
      const xs = all.map((p) => p.x),
        ys = all.map((p) => p.y);
      const pad = track.width / 2 + 6;
      x0 = Math.min(...xs) - pad;
      y0 = Math.min(...ys) - pad;
      const w = Math.max(...xs) + pad - x0,
        h = Math.max(...ys) + pad - y0;
      k = SIZE / Math.max(w, h);
      road.width = canvas.width = Math.ceil(w * k);
      road.height = canvas.height = Math.ceil(h * k);
      canvas.style.aspectRatio = `${canvas.width} / ${canvas.height}`;
      const c = road.getContext('2d');
      if (!c) return;
      const line = (points: { x: number; y: number }[], wide: number, ink: string, dash: number[] = []) => {
        c.beginPath();
        for (const p of points) c.lineTo((p.x - x0) * k, (p.y - y0) * k);
        if (points === track.points) c.closePath();
        c.lineWidth = wide;
        c.strokeStyle = ink;
        c.setLineDash(dash);
        c.stroke();
      };
      c.lineJoin = c.lineCap = 'round';
      line(track.points, 21, '#2b1a14d9');
      for (const cut of track.cuts) line(cut.points, 15, '#2b1a14d9');
      line(track.points, 11, '#fff3d6');
      for (const cut of track.cuts) line(cut.points, 7, '#ffd25a', [10, 9]);
      // The start line.
      const p = track.points[0],
        q = track.points[1];
      const a = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
      c.lineCap = 'butt';
      line([-1, 1].map((s) => ({ x: p.x + Math.cos(a) * s * pad * 0.8, y: p.y + Math.sin(a) * s * pad * 0.8 })), 6, '#c8371f');
    },
    draw(trucks: Truck[]) {
      const c = canvas.getContext('2d');
      if (!c || !looks.length) return;
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.drawImage(road, 0, 0);
      // You last, on top, bigger and ringed.
      for (const i of [...trucks.keys()].sort((a, b) => Number(a === me) - Number(b === me))) {
        const t = trucks[i];
        c.beginPath();
        c.arc((t.x - x0) * k, (t.y - y0) * k, i === me ? 13 : 9, 0, 7);
        c.fillStyle = looks[i].paint;
        c.fill();
        c.lineWidth = i === me ? 6 : 3;
        c.strokeStyle = i === me ? '#ffffff' : '#2b1a14';
        c.stroke();
      }
    },
  };
}
