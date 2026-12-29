// Three stacked pictures: the sky, the mountain, and the life on it. The mountain is repainted only
// when the light changes. Nothing moves by itself while the page is hidden, the app shows a window,
// or the player asked for reduced motion.
import { el } from '../../journeys/table';
import { type Brush, glow, grain, line, oval } from '../../runner/ink';
import type { Spot } from '../types';
import { corner, curve, DEPOT, foot, type Point, SIZE, SKY } from './ground';
import { lamps, paintLand, type Trail } from './land';
import { type Light, lightAt } from './light';
import { paintSky } from './sky';
import { flow } from './ways';

interface Bit { x: number; y: number; dx: number; dy: number; spin: number; age: number; life: number; ink: string; letter: boolean }

export function paintScene(host: HTMLElement, trail: Trail, startHour: number) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dialog = document.querySelector<HTMLDialogElement>('body > dialog');
  const sheets = ['sky', 'land', 'life'].map((name) => {
    const canvas = el('canvas', `sp-${name}`);
    canvas.setAttribute('aria-hidden', 'true');
    host.append(canvas);
    return canvas;
  });
  const [skyInk, landInk, lifeInk] = sheets.map((s) => s.getContext('2d')!);
  const runs = [...trail.chutes].map(([top, bottom]) => curve(top, bottom));
  let width = 0;
  let height = 0;
  let px = 0; // screen pixels in a hundredth of a square
  let left = 0;
  let rise = 0; // sky above the trail, in hundredths
  let depot = DEPOT;
  let hour = startHour;
  let target = startHour;
  let painted = NaN;
  let light: Light = lightAt(hour);
  let time = 3;
  let last = 0;
  let frame = 0;
  let resting = false;
  let beat = 0;
  let bits: Bit[] = [];
  let marks: { at: Spot; ink: string }[] = [];

  const on = (c: Brush) => {
    const k = (px * sheets[0].width) / width;
    c.setTransform(k, 0, 0, k, left * k, rise * k);
  };
  function wipe(c: Brush) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, sheets[0].width, sheets[0].height);
    on(c);
  }
  function sky() {
    on(skyInk);
    paintSky(skyInk, { left: -left, right: left, top: -rise }, light, hour, time);
  }
  function land() {
    wipe(landInk);
    paintLand(landInk, trail, light, { left, right: left, px });
    painted = hour;
  }

  function life() {
    const c = lifeInk;
    wipe(c);
    flow(c, runs, calm.matches ? 1.4 : time);
    // Dots on the squares a courier has just crossed.
    for (const { at, ink } of marks) {
      const p = foot(at);
      oval(c, '#2a2233', p.x, p.y - 14, 10.5);
      oval(c, '#fff8e6', p.x, p.y - 14, 8.8);
      oval(c, ink, p.x, p.y - 14, 6.2);
    }
    flag(c, 0.5 + 50, -62);
    smoke(c, 79, -70, 1);
    if (left >= 110) smoke(c, -left * 0.5 + 24 * Math.min(1.5, left / 118), 748 - 82 * Math.min(1.5, left / 118), 1.2);
    // Snow in the high country only.
    for (let i = 0; i < 34 + left / 8; i++) {
      const wide = SIZE + left * 1.2;
      const y = ((grain(i) * 330 + time * (13 + 12 * grain(i + 9))) % 330) - rise * 0.9;
      const x = -left * 0.6 + ((((grain(-i) * wide + 14 * Math.sin(time * 0.6 + i) + time * 5) % wide) + wide) % wide);
      c.globalAlpha = 0.95 * Math.min(1, (205 - y) / 90);
      if (y < 205) oval(c, '#ffffff', x, y, 1.7 + 1.9 * grain(i + 3));
    }
    c.globalAlpha = 1;
    if (light.lamp < 0.5) butterflies(c, 1 - light.lamp * 2);
    if (light.lamp > 0.5) fireflies(c, light.lamp * 2 - 1);
    if (light.lamp > 0.3) {
      c.save();
      c.globalCompositeOperation = 'screen';
      lamps({ left, right: left, px }).forEach((p, i) => {
        c.globalAlpha = light.lamp * (0.16 + 0.1 * Math.sin(time * 2.3 + i * 1.9));
        glow(c, p.x, p.y, p.r * 0.7, '#ffb24d');
      });
      c.restore();
    }
    if (left >= 110) gondola(c);
    for (const b of bits) {
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.spin * b.age);
      c.globalAlpha = Math.min(1, (b.life - b.age) * 2.5);
      if (b.letter) {
        c.fillStyle = '#5b3a2c';
        c.fillRect(-12, -8.5, 24, 17);
        c.fillStyle = b.ink;
        c.fillRect(-10, -6.5, 20, 13);
        line(c, '#c8452f', 1.8, -10, -6, 0, 1.5, 10, -6);
      } else oval(c, b.ink, 0, 0, 7 + 9 * b.age);
      c.restore();
    }
  }
  function flag(c: Brush, x: number, y: number) {
    line(c, '#4a2f24', 4, x, y + 16, x, y - 48);
    oval(c, '#ffce4a', x, y - 49, 4.6);
    c.beginPath();
    const wave = (i: number) => 4.4 * Math.sin(i * 1.05 - time * 4.4) * (i / 5);
    c.moveTo(x + 2, y - 45);
    for (let i = 1; i <= 5; i++) c.lineTo(x + 2 + i * 8, y - 45 + wave(i));
    for (let i = 5; i >= 0; i--) c.lineTo(x + 2 + i * 8 - (i === 5 ? 8 : 0), y - 45 + (i === 5 ? 11 : 22) + wave(i));
    c.fillStyle = light.lamp > 0.8 ? '#b03d33' : '#e24b32';
    c.fill();
    line(c, '#fff3d6', 3.4, x + 3, y - 34 + wave(0), x + 14, y - 34 + wave(1.4), x + 28, y - 34 + wave(3.4));
  }
  function smoke(c: Brush, x: number, y: number, s: number) {
    for (let i = 0; i < 5; i++) {
      const age = (time * 0.21 + i / 5) % 1;
      c.globalAlpha = 0.6 * Math.sin(Math.PI * Math.min(1, age * 1.1 + 0.05));
      oval(c, light.lamp > 0.7 ? '#a9c7cc' : '#ffffff', x + age * 25 + 5 * Math.sin(time + i * 2), y - age * 52 * s, (4 + 9 * age) * s);
    }
    c.globalAlpha = 1;
  }
  function butterflies(c: Brush, show: number) {
    for (let i = 0; i < 3; i++) {
      const x = 170 + i * 235 + 80 * Math.sin(time * 0.31 + i * 2) + 18 * Math.sin(time * 1.3 + i);
      const y = 690 + 62 * Math.sin(time * 0.43 + i * 1.7) - 14 * Math.abs(Math.sin(time * 1.7 + i));
      const open = 0.35 + 0.65 * Math.abs(Math.sin(time * 8 + i));
      c.save();
      c.globalAlpha = show;
      c.translate(x, y);
      c.rotate(0.4 * Math.sin(time * 0.8 + i));
      for (const side of [-1, 1]) {
        oval(c, ['#f47b3f', '#ffffff', '#ffd23f'][i], side * 5.4 * open, -2.5, 5.6 * open, 5.8);
        oval(c, ['#d85a2c', '#dcebe6', '#f0a928'][i], side * 4.2 * open, 4, 4 * open, 4);
      }
      line(c, '#2a2233', 2, 0, -5, 0, 6);
      c.restore();
    }
  }
  function fireflies(c: Brush, show: number) {
    for (let i = 0; i < 22; i++) {
      const x = -left * 0.8 + (SIZE + left * 1.6) * grain(i * 3) + 26 * Math.sin(time * 0.4 + i);
      const y = 430 + 350 * grain(i * 7 + 1) + 17 * Math.sin(time * 0.57 + i * 2);
      c.globalAlpha = show * Math.max(0, Math.sin(time * 0.9 + i * 1.3));
      glow(c, x, y, 15, '#d8ff7a');
      oval(c, '#fbffd0', x, y, 2.7);
    }
    c.globalAlpha = 1;
  }
  /** The mail car, on its wire from the depot to the top. */
  function gondola(c: Brush) {
    const a = { x: SIZE + left * 0.86, y: 806 };
    const b = { x: SIZE + left * 0.24, y: -34 };
    const ink = light.lamp > 0.6 ? '#0d2632' : '#3b4a4f';
    line(c, ink, 2.4, a.x, a.y, b.x, b.y);
    line(c, ink, 5, b.x, b.y - 8, b.x, b.y + 62);
    const part = 0.5 - 0.46 * Math.cos(time * 0.085);
    const x = a.x + (b.x - a.x) * part;
    const y = a.y + (b.y - a.y) * part;
    c.save();
    c.translate(x, y);
    c.rotate(0.05 * Math.sin(time * 1.6));
    line(c, ink, 3, 0, 0, 0, 19);
    c.fillStyle = '#2a2233';
    c.beginPath();
    c.roundRect(-23, 17, 46, 37, 8);
    c.fill();
    c.fillStyle = light.lamp > 0.6 ? '#a93a31' : '#dd4a33';
    c.beginPath();
    c.roundRect(-20.5, 19.5, 41, 32, 6);
    c.fill();
    c.fillStyle = light.lamp > 0.3 ? '#ffdf80' : '#d5f1ee';
    c.fillRect(-15, 24, 13, 11);
    c.fillRect(2, 24, 13, 11);
    c.fillStyle = '#fff3d6';
    c.fillRect(-20.5, 40, 41, 4);
    c.restore();
  }

  function tick(now: number) {
    frame = window.requestAnimationFrame(tick);
    if (now - last < 30) return;
    const spent = last ? Math.min(0.08, (now - last) / 1000) : 0;
    last = now;
    if (resting || dialog?.open || !px) return;
    time += spent;
    if (Math.abs(target - hour) > 0.002) {
      hour += (target - hour) * Math.min(1, spent * 1.7);
      if (Math.abs(target - hour) <= 0.002) hour = target;
      light = lightAt(hour);
      host.style.setProperty('--night', light.lamp.toFixed(2));
      if (Math.abs(hour - painted) > 0.012 || hour === target) land();
    }
    bits = bits.filter((b) => (b.age += spent) < b.life);
    for (const b of bits) {
      b.x += b.dx * spent;
      b.y += b.dy * spent;
      if (b.letter) b.dy += 260 * spent;
    }
    if (beat++ % 2 === 0) sky();
    life();
  }
  function still() {
    if (!px) return;
    light = lightAt(hour);
    host.style.setProperty('--night', light.lamp.toFixed(2));
    sky();
    land();
    life();
  }
  function begin() {
    window.cancelAnimationFrame(frame);
    last = 0;
    if (calm.matches) {
      hour = target;
      still();
    } else frame = window.requestAnimationFrame(tick);
  }
  calm.addEventListener('change', begin);

  const scene = {
    /** Fit the picture to its box. Returns the size of one square in pixels. */
    fit() {
      const [w, h] = [host.clientWidth, host.clientHeight];
      if (!w || !h) return px * 100;
      if (w === width && h === height) return px * 100;
      width = w;
      height = h;
      depot = w < 560 ? 142 : DEPOT; // small screens need the room for names
      px = Math.min(w / (SIZE + 48), h / (SIZE + SKY + depot));
      left = (w / px - SIZE) / 2;
      rise = h / px - SIZE - depot;
      const dense = Math.min(2.5, window.devicePixelRatio || 1);
      for (const s of sheets) {
        s.width = Math.round(w * dense);
        s.height = Math.round(h * dense);
      }
      still();
      return px * 100;
    },
    /** A point in hundredths of a square, as pixels in the picture. */
    at: (p: Point): Point => ({ x: (p.x + left) * px, y: (p.y + rise) * px }),
    get square() {
      return px * 100;
    },
    /** Pixels from the bottom of the trail to the bottom of the picture. */
    get deck() {
      return depot * px;
    },
    /** Glides there, or jumps when nothing should move. */
    hour(next: number, now = false) {
      target = next;
      if (!now && !calm.matches) return;
      hour = next;
      still();
    },
    marks(list: Spot[], ink: string) {
      marks = list.map((at) => ({ at, ink }));
      if (calm.matches && px) life();
    },
    letters(spot: Spot, many = 16) {
      if (calm.matches) return;
      const p = corner(spot);
      for (let i = 0; i < many; i++)
        bits.push({
          x: p.x + 50, y: p.y + 10, dx: (Math.random() - 0.35) * 330, dy: -150 - Math.random() * 190, spin: (Math.random() - 0.5) * 9,
          age: 0, life: 1.7 + Math.random() * 0.8, ink: i % 4 ? '#fff8e6' : '#ffce4a', letter: true,
        });
    },
    dust(spot: Spot) {
      if (calm.matches) return;
      const p = foot(spot);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.3;
        bits.push({ x: p.x, y: p.y - 12, dx: Math.cos(a) * 95, dy: Math.sin(a) * 60 - 18, spin: 0, age: 0, life: 0.6, ink: '#fff8e6', letter: false });
      }
    },
    rest(on: boolean) {
      resting = on;
    },
    destroy() {
      window.cancelAnimationFrame(frame);
      calm.removeEventListener('change', begin);
      for (const s of sheets) s.remove();
    },
  };
  host.style.setProperty('--night', light.lamp.toFixed(2));
  begin();
  return scene;
}
export type Scene = ReturnType<typeof paintScene>;
