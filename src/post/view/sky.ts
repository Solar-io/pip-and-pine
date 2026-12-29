// Sky, weather and the far range. The sun crosses once in a match; then the stars come out.
import { type Brush, cut, glow, grain, line, oval, poly, wash } from '../../runner/ink';
import { SIZE } from './ground';
import type { Light } from './light';

const CLOUD = 'M-64 0Q-66-13-47-15-42-33-23-29-9-46 10-34 28-41 34-21 54-21 56-8 66-5 64 0Z';
const CLOUD_LIT = 'M-44-14Q-40-32-22-28-9-44 10-33 27-39 33-20 16-31 4-24-10-33-20-22-32-24-44-14Z';

export interface View { left: number; right: number; top: number } // edges of the picture, top is negative

/** Sun and moon take turns: [across 0-1, height] at each hour. */
function lights(hour: number) {
  const at = ((hour % 4) + 4) % 4;
  const sun = at > 3 ? at - 4 : at; // rises through the last hour
  return {
    sun: { u: 0.3 + sun * 0.27, y: -8 - 92 * Math.cos((sun - 1) * 1.05), up: at < 2.6 || at > 3.2 },
    moon: { u: 0.98 - (at - 2) * 0.17, y: 20 - 112 * Math.min(1, Math.max(0, (at - 2.2) * 1.4)) + Math.max(0, at - 3.2) * 260, up: at > 2.2 && at < 3.8 },
  };
}

function peak(c: Brush, p: Light, x: number, base: number, w: number, h: number, seed: number) {
  const top = base - h;
  const lean = w * 0.1 * (grain(seed) - 0.5);
  poly(c, p.far, x - w, base, x - w * 0.52, base - h * 0.5, x - w * 0.4, base - h * 0.5, x + lean, top, x + w * 0.36, base - h * 0.52, x + w * 0.5, base - h * 0.47, x + w, base);
  poly(c, p.slope, x - w, base, x - w * 0.52, base - h * 0.5, x - w * 0.4, base - h * 0.5, x + lean, top, x - w * 0.02, base - h * 0.62, x - w * 0.14, base - h * 0.42, x - w * 0.1, base - h * 0.2, x - w * 0.34, base);
  poly(c, p.ice, x - w * 0.3, base - h * 0.62, x + lean, top, x + w * 0.27, base - h * 0.64, x + w * 0.16, base - h * 0.6, x + w * 0.09, base - h * 0.7, x, base - h * 0.57, x - w * 0.1, base - h * 0.7, x - w * 0.18, base - h * 0.6);
}

export function paintSky(c: Brush, v: View, p: Light, hour: number, time: number) {
  const [x0, x1] = [v.left - 4, SIZE + v.right + 4];
  const wide = x1 - x0;
  c.fillStyle = wash(c, v.top, 330, ...p.sky);
  c.fillRect(x0, v.top - 4, wide, 760 - v.top);
  if (p.stars > 0.02) {
    for (let i = 0; i < 46 + wide / 12; i++) {
      c.globalAlpha = p.stars * (0.55 + 0.45 * Math.sin(time * (0.6 + grain(i)) + i * 2));
      oval(c, i % 4 ? '#fffbe0' : '#b9f5ee', x0 + wide * grain(i), v.top + (330 - v.top) * grain(-i - 3) ** 1.3, 1 + 1.6 * grain(i + 52));
    }
    // Now and then one falls.
    const fall = time % 17;
    if (fall < 0.9) {
      const n = Math.floor(time / 17);
      const [x, y] = [x0 + wide * (0.35 + 0.5 * grain(n)) - fall * 150, v.top + 12 + fall * 62];
      c.globalAlpha = p.stars * Math.sin((fall / 0.9) * Math.PI);
      line(c, wash(c, y - 26, y, '#ffffff00', '#ffffff'), 2.6, x + 58, y - 24, x, y);
    }
    c.globalAlpha = 1;
  }
  const { sun, moon } = lights(hour);
  if (sun.up) {
    const x = x0 + wide * sun.u;
    glow(c, x, sun.y, 170, p.halo + 'd0');
    oval(c, p.sun + '45', x, sun.y, 45);
    oval(c, p.sun, x, sun.y, 34);
  }
  if (moon.up) {
    const x = x0 + wide * moon.u;
    c.globalAlpha = Math.min(1, p.stars * 1.4);
    glow(c, x, moon.y, 130, p.halo + '90');
    oval(c, p.sun, x, moon.y, 29);
    for (const [dx, dy, r] of [[-9, -7, 6], [10, 7, 8.5], [11, -11, 3.6], [-6, 12, 3.4]]) oval(c, '#b8dccb', x + dx, moon.y + dy, r);
    c.globalAlpha = 1;
  }
  const drift = time * 5;
  const count = Math.ceil(wide / 250) + 1;
  for (let i = 0; i < count; i++) {
    const loop = count * 250;
    const x = x0 - 90 + ((((i * 250 + 130 * grain(i) + drift * (0.7 + 0.5 * grain(i + 5))) % loop) + loop) % loop);
    const s = 0.55 + 0.6 * grain(i * 3 + 1);
    c.save();
    c.translate(x, v.top + 34 + 62 * grain(i + 8) + (i % 3 === 2 ? 88 : 0));
    c.scale(s, s * 0.92);
    c.globalAlpha = 0.78;
    cut(c, p.cloud, CLOUD);
    c.globalAlpha = 1;
    cut(c, p.cloud, CLOUD_LIT);
    c.restore();
  }
  range(c, v, p);
  if (p.stars < 0.6) birds(c, x0, wide, v.top, time, p, 1 - p.stars);
  balloon(c, x0, wide, v.top, time, p);
}

function range(c: Brush, v: View, p: Light) {
  const [x0, x1] = [v.left - 60, SIZE + v.right + 60];
  const n = Math.ceil((x1 - x0) / 150);
  for (let i = 0; i <= n; i++) peak(c, p, x0 + 150 * i + 40 * grain(i), 96, 150 + 40 * grain(i + 3), 92 + 72 * grain(i * 5 + 2), i);
  c.fillStyle = wash(c, 0, 150, p.haze + '00', p.haze);
  c.fillRect(x0, 0, x1 - x0, 150);
  c.fillStyle = p.haze;
  c.fillRect(x0, 149, x1 - x0, 420);
  // Wooded ridges in the valley, paler with distance.
  for (let row = 0; row < 3; row++) {
    const y = 190 + row * 120;
    c.globalAlpha = 0.42 + row * 0.26;
    c.fillStyle = p.near;
    c.beginPath();
    c.moveTo(x0, 760);
    for (let x = x0; x <= x1; x += 13) {
      const rise = 26 * Math.sin(x / 88 + row * 2) + 14 * Math.sin(x / 37 + row);
      c.lineTo(x, y - rise);
      c.lineTo(x + 6.5, y - rise - 14 - 15 * grain(Math.round(x) + row));
    }
    c.lineTo(x1, 760);
    c.fill();
  }
  c.globalAlpha = 1;
}

function birds(c: Brush, x0: number, wide: number, top: number, time: number, p: Light, show: number) {
  const lap = (time * 15) % (wide + 700);
  c.globalAlpha = show;
  for (let i = 0; i < 5; i++) {
    const x = x0 + lap - i * 21 - (i % 2) * 5;
    const y = top + 46 + (i % 2 ? 1 : -1) * i * 5 + 7 * Math.sin(time * 0.5);
    const flap = 5 * Math.sin(time * 6 + i);
    c.beginPath();
    c.moveTo(x - 9, y - flap);
    c.quadraticCurveTo(x - 3, y - 3, x, y + 1);
    c.quadraticCurveTo(x + 3, y - 3, x + 9, y - flap);
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.strokeStyle = p.near;
    c.stroke();
  }
  c.globalAlpha = 1;
}
/** The air mail. */
function balloon(c: Brush, x0: number, wide: number, top: number, time: number, p: Light) {
  const lap = wide + 160;
  const x = x0 + wide + 70 - ((time * 6.5 + wide * 0.32) % lap);
  c.save();
  c.translate(x, top + 38 + 5 * Math.sin(time * 0.7));
  c.rotate(0.05 * Math.sin(time * 0.5));
  line(c, p.near, 1.6, -9, 14, -5, 27);
  line(c, p.near, 1.6, 9, 14, 5, 27);
  cut(c, '#fff3d6', 'M0-24C17-24 23-12 21-2 19 7 11 11 9 17H-9C-11 11-19 7-21-2-23-12-17-24 0-24Z');
  cut(c, '#d9452f', 'M0-24C-17-24-23-12-21-2-19 7-11 11-9 17H-5C-8 6-14-10 0-24ZM0-24C17-24 23-12 21-2 19 7 11 11 9 17H5C8 6 14-10 0-24Z');
  cut(c, '#8a5432', 'M-6 26H6L5 35H-5Z');
  if (p.lamp > 0.2) glow(c, 0, 8, 34, '#ffb84d90');
  c.restore();
}
