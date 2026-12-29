// The chart of the Saltwind Isles, on the same sheet of paper as the wood's: 640 x 480 with
// room to spare. Whatever can be visited has a key line; the sea and its rocks do without.
import { MAP_H, MAP_W, type MapScene } from '../art';
import { type Brush, cut, glow, grain, line, oval, poly, wash } from '../../runner/ink';
import { at, clamp, cottage, EDGE, faint, fir, gold, mix, peak, plum } from './press';

const { abs, cos, floor, hypot, PI, round, sin } = Math;
const TAU = PI * 2;

export const SKY = '#6fc0cb', DEEP = '#0b2c43'; // beyond the edges of the paper
const chalk = '#fbf4e2', shade = '#cfd3c6', grass = '#8cbf74', turf = '#b3d98c', sand = '#f6dfa8', wet = '#c8a066', timber = '#d9a566', dark = '#8a5636';

const homes: Record<string, [number, number]> = {
  landing: [54, 390], brine: [138, 318], shallows: [226, 392], wreck: [300, 296], blowhole: [398, 372], squall: [468, 270], lamp: [562, 196],
};
type Spot = { x: number; y: number };
const spots = (scene: MapScene) => (id: string): Spot => scene.nodes.find((n) => n.id === id) ?? { x: homes[id][0], y: homes[id][1] };

export function paint(g: Brush, scene: MapScene) {
  const where = spots(scene), node = (id: string) => scene.nodes.find((n) => n.id === id);
  const L = -EDGE.left, W = MAP_W + EDGE.left + EDGE.right, foot = MAP_H + EDGE.bottom;
  const landing = where('landing'), brine = where('brine'), shallows = where('shallows'), wreck = where('wreck'), blowhole = where('blowhole'), squall = where('squall'), lamp = where('lamp');

  // Morning over the mainland on the left; weather, and then evening, on the right.
  g.fillStyle = wash(g, -110, 128, SKY, '#bfe3d6', '#ffeabb');
  g.fillRect(L, -EDGE.top, W, 330);
  g.save();
  const dusk = g.createLinearGradient(330, 0, 800, 0);
  dusk.addColorStop(0, '#6a5a9a00');
  dusk.addColorStop(1, '#5a4a8ed8');
  g.fillStyle = dusk;
  g.fillRect(330, -EDGE.top, W, 330);
  g.restore();
  glow(g, 210, 78, 190, '#fff6d2');
  oval(g, '#fffbe8', 210, 66, 18);
  for (const [x, w, h, s] of [[-250, 92, 104, 5], [-150, 100, 132, 11], [-52, 84, 96, 17], [30, 70, 66, 23]]) peak(g, x, 128, w, h, s, '#7eaeb2', '#acd0c7', '#fff7e2');
  g.fillStyle = wash(g, 34, 132, '#ffe9b900', '#ffeec6c8');
  g.fillRect(L, 34, W, 100);
  for (const [x, y, w, ink] of [[300, 30, 70, '#fffaea'], [388, 66, 46, '#fff3dc'], [130, 8, 54, '#fffaea'], [-120, -34, 70, '#fffaea'], [700, 26, 80, '#b9a3cc'], [790, 78, 60, '#d3b2c6'], [560, -70, 74, '#c8bfdc']] as const)
    cut(g, ink, `M${x - w} ${y}Q${x - w * 0.6} ${y - 10} ${x - w * 0.3} ${y - 9}Q${x} ${y - 24} ${x + w * 0.4} ${y - 9}Q${x + w * 0.8} ${y - 10} ${x + w} ${y}Z`);
  // The wood, as it looks from here.
  g.fillStyle = '#8dbb8a';
  g.beginPath();
  g.moveTo(L, 140);
  for (let x = L; x <= 130; x += 10) g.lineTo(x, 122 - 14 * clamp((110 - x) / 180) - 3 * sin(x / 17));
  g.lineTo(140, 140);
  g.fill();
  for (let i = 0; i < 46; i++) {
    const x = L + i * 8 + grain(i) * 6;
    if (x < 96) fir(g, x, 126 - 11 * clamp((110 - x) / 180), 12 + grain(i + 5) * 10, '#6da58d', '#8fbf9a', i);
  }

  // The sea, in cut sheets: pale by the sky, dark at your feet.
  const swell = (seed: number, y: number, a: number) => (x: number) => y - a * (sin(x / 47 + seed) * 0.55 + sin(x / 19 + seed * 3) * 0.3 + sin(x / 9 + seed) * 0.15);
  const seas: [number, string, string][] = [[127, '#8fd9cf', '#d6f3df'], [152, '#6fcbc8', '#a9e6d8'], [192, '#55bbc0', '#86d8cf'], [246, '#40a9b6', '#6cc9c8'], [312, '#3199ab', '#55b9c0'], [386, '#25869d', '#45a8b4'], [462, '#1d718b', '#3793a5'], [540, '#175c77', '#2a7c93'], [620, '#124862', '#1f667f'], [702, '#0e3750', '#1a546d']];
  seas.forEach(([y, ink, lit], i) => {
    const top = swell(i * 1.7, y, 1.4 + i * 0.75);
    for (const [tone, dy] of [[lit, 0], [ink, 2 + i * 0.35]] as const) {
      g.fillStyle = tone;
      g.beginPath();
      g.moveTo(L, foot);
      for (let x = L; x <= L + W; x += 8) g.lineTo(x, top(x) + dy);
      g.lineTo(L + W, foot);
      g.fill();
    }
  });
  // Evening comes over the water from the right, sunlight from the left.
  const over = g.createLinearGradient(400, 0, 910, 0);
  over.addColorStop(0, '#3a2f7000');
  over.addColorStop(1, '#3a2f7088');
  g.fillStyle = over;
  g.fillRect(400, 130, W, foot);
  for (let i = 0; i < 12; i++) line(g, '#fff6d2b0', 1.6, 210 - 16 + grain(i) * 20 - i * 0.6, 133 + i * 6, 210 + 6 + grain(i + 40) * 22, 133 + i * 6);

  // Land: a pale ring where it shelves, a lace of foam, wet sand and dry.
  const shelf = (x: number, y: number, rx: number, ry: number, seed: number, far = 1) => {
    g.save();
    g.translate(x, y);
    g.globalAlpha = 0.34;
    blob(g, '#a5f0d8', rx + 30 * far, ry + 19 * far, seed);
    g.globalAlpha = 0.6;
    blob(g, '#8fe6d0', rx + 16 * far, ry + 10 * far, seed);
    g.restore();
    at(g, x, y + 1, 0, 1, 1, () => blob(g, '#f1fff2', rx + 4, ry + 3.4, seed));
  };
  const beach = (x: number, y: number, rx: number, ry: number, seed: number) => {
    shelf(x, y, rx, ry, seed);
    at(g, x, y + 2.4, 0, 1, 1, () => blob(g, wet, rx, ry, seed));
    at(g, x, y, 0, 1, 1, () => blob(g, sand, rx, ry - 0.6, seed));
  };
  // The same cut-out, stacked: a table of rock `rise` high.
  const mesa = (x: number, y: number, rx: number, ry: number, seed: number, rise: number, side: [string, string], top: [string, string]) => {
    for (let i = 0; i <= rise; i++) at(g, x, y - i, 0, 1, 1, () => blob(g, i < rise * 0.45 ? side[1] : side[0], rx - i * 0.12, ry - i * 0.08, seed));
    for (let i = 0; i < 9; i++) {
      const u = -0.8 + i * 0.2, v = sqrt1(u) * ry * 0.92;
      line(g, side[1], 1.6, x + u * rx, y + v - rise * 0.9, x + u * rx + 1, y + v - rise * (0.2 + 0.3 * grain(seed + i)));
    }
    at(g, x, y - rise, 0, 1, 1, () => (blob(g, top[0], rx - rise * 0.12, ry - rise * 0.08, seed), at(g, -2, -1.6, 0, 0.93, 0.9, () => blob(g, top[1], rx - rise * 0.12, ry - rise * 0.08, seed))));
  };

  beach(landing.x - 4, landing.y, 54, 27, 3);
  at(g, landing.x + 20, landing.y - 3, 0, 1, 1, () => blob(g, grass, 27, 14, 8));
  beach(brine.x, brine.y + 2, 58, 27, 5);
  mesa(brine.x + 2, brine.y - 16, 46, 14, 7, 17, [chalk, shade], [grass, turf]);
  // A ring of reef with still water in it.
  shelf(shallows.x + 2, shallows.y - 2, 66, 34, 9, 1.3);
  at(g, shallows.x + 2, shallows.y + 1, 0, 1, 1, () => blob(g, '#b84f72', 64, 32, 9));
  at(g, shallows.x + 2, shallows.y - 2, 0, 1, 1, () => blob(g, '#f08a80', 64, 32, 9));
  at(g, shallows.x + 2, shallows.y - 3, 0, 1, 1, () => blob(g, '#48c9c4', 51, 23, 9));
  at(g, shallows.x + 2, shallows.y - 1, 0, 1, 1, () => blob(g, '#7fe3d2', 48, 21, 9));
  at(g, shallows.x, shallows.y + 2, 0, 1, 1, () => blob(g, sand, 26, 13, 4));
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU + grain(i) * 0.2, x = shallows.x + 2 + cos(a) * 58, y = shallows.y - 2 + sin(a) * 28;
    if (sin(a) < -0.2 || i % 3) oval(g, ['#ffb09a', '#d9638a', '#ffd3a8'][i % 3], x, y, 2.6 + grain(i + 4) * 2, 1.8 + grain(i + 7));
  }
  beach(wreck.x, wreck.y + 1, 48, 22, 12);
  for (const [x, y, r] of [[-40, 8, 7], [-52, 2, 5], [42, -4, 8], [54, 3, 5], [34, 14, 5]]) rock(g, wreck.x + x, wreck.y + y, r, '#5b5c78', '#8b8ca6');
  shelf(blowhole.x, blowhole.y, 60, 29, 15);
  mesa(blowhole.x, blowhole.y + 2, 58, 27, 15, 6, ['#7a5a92', '#59406f'], ['#8d6ba6', '#a987bf']);
  shelf(squall.x, squall.y, 44, 20, 18, 0.8);
  mesa(squall.x, squall.y + 2, 42, 19, 18, 5, ['#717a96', '#525a78'], ['#8d97ae', '#aab4c6']);
  shelf(lamp.x + 4, lamp.y + 2, 56, 25, 21, 0.9);
  mesa(lamp.x + 4, lamp.y + 4, 54, 24, 21, 8, ['#6a6a96', '#4c4b78'], ['#6f8f7c', '#8fae8a']);

  // Skerries, wherever there is water to spare.
  const clear: [number, number, number][] = [...scene.nodes.map((n): [number, number, number] => [n.x, n.y, 84]), [140, 552, 118], [470, 566, 100]];
  for (let i = 0; i < 64; i++) {
    const x = L + 20 + grain(i + 300) * (W - 40), y = 168 + grain(i + 400) * 540, s = 0.5 + (y - 150) / 420;
    if (clear.some(([u, v, r]) => hypot(x - u, (y - v) * 1.4) < r) || near(scene, x, y) < 34) continue;
    clear.push([x, y, 74 * s]);
    const deep = clamp((y - 440) / 260);
    faint(g, 1 - deep * 0.55, () => at(g, x, y, 0, s, s, () => skerry(g, i)));
  }

  // The way over. Boards where it is open, a string of floats where it is not.
  for (const r of scene.paths) {
    const a = node(r.from), b = node(r.to);
    if (!a || !b) continue;
    const d = hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
    if (!r.open) {
      const n = round(d / 12);
      line(g, '#0f3f5a88', 1.2, a.x, a.y, b.x, b.y);
      for (let i = 1; i < n; i++) {
        const x = mix(a.x, b.x, i / n), y = mix(a.y, b.y, i / n);
        oval(g, '#0f3f5a88', x + 0.6, y + 1.8, 3.6, 2);
        oval(g, plum, x, y, 3.3, 3);
        oval(g, i % 2 ? '#fff3d6' : '#e8604a', x, y - 0.2, 2.1, 1.9);
      }
      continue;
    }
    line(g, '#0f3f5a66', 12, a.x + 1, a.y + 5, b.x + 1, b.y + 5);
    line(g, plum, 11.4, a.x, a.y, b.x, b.y);
    line(g, dark, 8.4, a.x, a.y + 0.8, b.x, b.y + 0.8);
    const n = round(d / 5.4);
    for (let i = 0; i <= n; i++) {
      const x = mix(a.x, b.x, i / n), y = mix(a.y, b.y, i / n), w = 4.1 + grain(i + floor(a.x)) * 0.8;
      poly(g, i % 4 === 1 ? '#f0c98a' : timber, x - uy * w - ux * 2, y + ux * w - uy * 2, x + uy * w - ux * 2, y - ux * w - uy * 2, x + uy * w + ux * 2, y - ux * w + uy * 2, x - uy * w + ux * 2, y + ux * w + uy * 2);
    }
    for (let i = 3; i < n - 2; i += 5) for (const s of [-1, 1]) {
      const x = mix(a.x, b.x, i / n) - uy * 5.4 * s, y = mix(a.y, b.y, i / n) + ux * 5.4 * s;
      line(g, plum, 3.8, x, y + 3, x, y - 4);
      line(g, '#f0c98a', 1.6, x, y + 2.6, x, y - 3.6);
    }
  }

  const add: { y: number; draw: () => void }[] = [];
  const stand = (p: Spot, dx: number, dy: number, draw: () => void) => add.push({ y: p.y + dy, draw: () => at(g, p.x + dx, p.y + dy, 0, 1, 1, draw) });
  // Saltwind Landing: a jetty, two houses and a bollard with a cat's idea of a view.
  stand(landing, 38, -8, () => (cottage(g, -9, -3, 0.5, '#fff2d2', '#2f8f98', '#8f5146', '#ffcf6b'), cottage(g, 9, 4, 0.42, '#fbe3b8', '#dd6a42', '#8f5146', '#ffcf6b')));
  stand(landing, -24, -10, () => {
    for (const [x, y] of [[-22, -14], [-12, -8], [-1, -2]]) (line(g, plum, 4.4, x, y - 2, x, y + 9), line(g, dark, 2, x, y - 2, x, y + 8));
    cut(g, timber, 'M6 0L-24-18-30-14 0 5Z', plum, 1.8);
    for (let i = 0; i < 6; i++) line(g, dark, 1, 3 - i * 4.6, -0.4 - i * 2.8, -2.6 - i * 4.6, 3 - i * 2.8);
  });
  // Brinecombe: beach huts below, the white stack beside.
  stand(brine, 4, -34, () => {
    [['#e8604a', -30], ['#2f9fb0', -14], ['#ffc83d', 2], ['#7a6ab0', 18]].forEach(([ink, x], i) => at(g, x as number, 2 - i * 0.8, 0, 1, 1, () => {
      cut(g, chalk, 'M-6 4V-9L0-16 6-9V4Z', plum, 1.8);
      for (const u of [-4, 0, 4]) line(g, ink as string, 2, u, 3, u, u ? -8.4 : -11);
      cut(g, ink as string, 'M-9-7L0-18 9-7 6-5 0-13-6-5Z', plum, 1.4);
    }));
  });
  stand(brine, -44, -14, () => {
    cut(g, chalk, 'M-13 8L-11-26-13-40-4-46 7-44 12-38 9-20 13 8 4 10V-4Q0-12-4-4V10Z', plum, 2.4);
    cut(g, shade, 'M6-42L11-37 8-20 12 7 5 9V-6L3-22Z');
    cut(g, grass, 'M-14-37Q-12-49-2-49T13-37L8-40 4-36-2-40-7-35Z', plum, 1.6);
    for (const [x, y] of [[-8, -26], [-3, -17], [-9, -8]]) line(g, shade, 1.6, x, y, x + 6, y + 0.6);
  });
  // The lagoon: tables, fans and pipes of coral.
  stand(shallows, -36, -16, () => {
    for (const [x, h, w, ink, lit] of [[8, 26, 15, '#8a57a8', '#b98ad0'], [-6, 40, 21, '#d9577a', '#ff9a92']] as const) {
      line(g, plum, 9, x, 4, x + 1, -h + 6);
      line(g, ink, 5, x, 4, x + 1, -h + 6);
      cut(g, ink, `M${x - w} ${-h}Q${x - w * 0.5} ${-h + 10} ${x} ${-h + 9}T${x + w} ${-h}Q${x + w * 0.8} ${-h - 7} ${x} ${-h - 7}T${x - w} ${-h}Z`, plum, 2.2);
      cut(g, lit, `M${x - w + 2} ${-h - 0.6}Q${x} ${-h + 4} ${x + w - 2} ${-h - 0.6}Q${x + w * 0.7} ${-h - 5} ${x} ${-h - 5}T${x - w + 2} ${-h - 0.6}Z`);
      for (let i = -2; i < 3; i++) oval(g, '#fff3d6', x + i * w * 0.32, -h - 1.6 + abs(i) * 0.4, 1.3, 0.9);
    }
  });
  stand(shallows, 40, -14, () => {
    for (const [x, h, r] of [[-6, 24, 5], [5, 33, 5.6], [13, 17, 4.4]]) {
      cut(g, '#f0a83c', `M${x - r} 6V${-h}H${x + r}V6Z`, plum, 2);
      cut(g, '#ffd27a', `M${x - r + 1} 5V${-h}H${x - r * 0.2}V5Z`);
      oval(g, plum, x, -h, r + 1.2, 3.2);
      oval(g, '#ffd27a', x, -h, r, 2.2);
      oval(g, '#7a3f22', x, -h + 0.2, r * 0.62, 1.2);
    }
  });
  // The wreck, just as she struck.
  stand(wreck, 2, -8, () => at(g, 0, 0, -0.16, 0.92, 0.92, () => {
    for (const [x, h, w] of [[-18, 50, 14], [6, 64, 18], [27, 42, 11]]) {
      line(g, plum, 5, x, -10, x, -h - 8);
      line(g, dark, 2.2, x, -10, x, -h - 8);
      cut(g, '#f3e2bd', `M${x - w} ${-h}H${x + w}L${x + w - 3} ${-h + 23} ${x + w * 0.4} ${-h + 16} ${x + 1} ${-h + 27} ${x - w * 0.5} ${-h + 19} ${x - w + 3} ${-h + 25}Z`, plum, 2);
      cut(g, '#d3b98c', `M${x + w * 0.2} ${-h + 1.4}H${x + w - 1.6}L${x + w - 4} ${-h + 20} ${x + w * 0.4} ${-h + 14}Z`);
    }
    cut(g, '#e8503a', 'M7-72L23-69 18-65 22-60 7-62Z', plum, 1.8);
    line(g, plum, 1.4, 36, -14, 6, -66, -40, -22);
    line(g, plum, 5, 34, -15, 54, -27);
    line(g, dark, 2.2, 34, -15, 53, -26.6);
    cut(g, '#8a5a48', 'M-44-26L-26-22-22-14H22L42-20Q40-2 26 8H-30Q-42-6-44-26Z', plum, 2.6);
    cut(g, '#b57d56', 'M-41-23L-28-19-23-11H22L39-16 38-12H-34Q-40-18-41-23Z');
    cut(g, '#5f3b3f', 'M-34 0L34-2Q31 4 26 7H-29Q-32 4-34 0Z');
    cut(g, plum, 'M-2 7L-8-1 0-3 3-9 9-1 15 0 11 7Z');
    for (const x of [-20, 20, 29]) (cut(g, plum, `M${x - 3}-9h7v6h-7Z`), oval(g, '#ffd873', x + 0.4, -6, 1.8));
  }));
  // The blowhole, and the cave under it.
  stand(blowhole, 6, -12, () => {
    cut(g, '#7a5a92', 'M-40 8L-36-10-26-14-22-30-10-36H12L22-28 26-14 38-8 42 8Z', plum, 2.6);
    cut(g, '#a987bf', 'M-37 6L-34-8-24-12-20-28-9-34H2L-6-22-8-8-20 0-22 7Z');
    cut(g, '#59406f', 'M12-34L21-27 25-13 36-7 39 7H24L22-6 14-14Z');
    cut(g, plum, 'M-14 8Q-14-14 2-14T17 8Z');
    cut(g, '#2f8fa0', 'M-11 8Q-10-2 2-2T14 8Z');
    line(g, '#a5f0e0', 1.6, -6, 4, 0, 4);
    line(g, '#a5f0e0', 1.6, 4, 1.6, 9, 1.6);
    oval(g, plum, 1, -35, 11, 3.6);
    oval(g, '#2f4a68', 1, -35, 8.6, 2.2);
    for (const [x, y] of [[-30, 0], [31, 1], [-16, -24]]) oval(g, '#59406f', x, y, 2.4, 1.5);
  });
  // Gannet Stack, white with gannets.
  stand(squall, 6, -8, () => {
    cut(g, '#717a96', 'M-24 8L-20-24-10-34-6-62 2-74 11-60 14-36 22-26 26 8Z', plum, 2.6);
    cut(g, '#aab4c6', 'M-21 6L-17-23-8-32-4-60 1-70 2-40-6-26-8 6Z');
    cut(g, '#525a78', 'M4-70L10-59 12-35 20-25 23 6H12L10-20 5-34Z');
    cut(g, chalk, 'M-7-58L2-74 11-60 8-52 4-57 0-50-3-56ZM-20-22L-10-34-4-30-9-22-14-25ZM8-34L14-37 21-26 15-22Z');
    for (const [x, y] of [[-15, -29], [16, -31], [-7, -47], [11, -46], [-18, -8], [18, -9]]) (oval(g, plum, x, y, 4, 3.2), oval(g, '#fffaf0', x, y, 2.8, 2.1), oval(g, '#f0b54a', x + 2, y - 1.6, 1.5));
  });
  // Longshanks' Lamp.
  stand(lamp, 8, -14, () => {
    cut(g, '#6a6a96', 'M-42 10L-34-2-20-6-14-12H18L26-4 38 0 44 10Z', plum, 2.4);
    cut(g, '#8f8fb8', 'M-38 8L-32 0-19-4-13-10H0L-10 0-16 8Z');
    cut(g, '#fff0dc', 'M-13-9L-8-66H10L15-9Z', plum, 2.6);
    cut(g, '#d9475a', 'M-11.4-27L-10-42H12L13.4-27ZM-8.8-56L-8-65H10L10.8-56Z');
    cut(g, '#3b1c2633', 'M4-65H9L14-10H5Z');
    for (const [x, y] of [[0, -48], [2, -20]]) cut(g, '#ffd873', `M${x - 2} ${y + 4}V${y}Q${x} ${y - 4} ${x + 2} ${y}V${y + 4}Z`, plum, 1.4);
    cut(g, plum, 'M-14-64H16V-69H-14Z');
    cut(g, '#ffe28a', 'M-7-69V-82H9V-69Z', plum, 2.2);
    line(g, plum, 1.4, -1.6, -70, -1.6, -81);
    line(g, plum, 1.4, 3.6, -70, 3.6, -81);
    cut(g, '#d9475a', 'M-11-82Q-7-93 1-95 9-93 13-82Z', plum, 2.2);
    cut(g, '#ff8a80', 'M-7-83.4Q-4-91 1-93L-1-83.4Z');
    line(g, plum, 2.2, 1, -95, 1, -101);
    cottage(g, 29, 0, 0.36, '#f3e3cf', '#7a4a78', '#5f3b58', '#ffd873');
  });
  add.sort((a, b) => a.y - b.y).forEach((o) => o.draw());

  // Out in the deep, for whoever holds the phone upright: a whale, and which way is which.
  at(g, 128, 556, -0.08, 1.15, 1.15, () => {
    cut(g, '#0e3d57', 'M-58 6Q-50-26-8-26 30-24 48-2L62-16 60 2 74 6 58 12Q40 22 6 22-46 22-58 6Z');
    cut(g, '#2f7f98', 'M-56 4Q-48-24-8-24 28-22 46-1 20 6-8 4T-56 4Z');
    cut(g, '#c8ecdf', 'M-55 8Q-30 12-8 10T32 8Q18 20-6 20-42 20-55 8Z');
    for (const x of [-38, -26, -14, -2]) line(g, '#6fb8c0', 1.4, x, 12, x + 4, 18);
    oval(g, '#0e2c43', -36, 2, 2.4), oval(g, '#ffffff', -36.8, 1.2, 0.8);
    line(g, '#d6f3df', 2.6, -14, -27, -15, -38, -24, -44);
    line(g, '#d6f3df', 2.6, -14, -30, -12, -39, -4, -45);
  });
  at(g, 470, 566, 0.12, 1, 1, () => {
    for (const r of [46, 41]) {
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.lineWidth = r > 42 ? 2.4 : 1;
      g.strokeStyle = '#8fd0c8aa';
      g.stroke();
    }
    for (const [k, r, ink, lit] of [[PI / 4, 34, '#3f8fa0', '#8fd0c8'], [0, 56, '#d3a04a', '#ffe5a0']] as const) for (let i = 0; i < 4; i++) at(g, 0, 0, k + (i * PI) / 2, 1, 1, () => {
      poly(g, ink, 0, 0, r * 0.17, -r * 0.17, 0, -r);
      poly(g, lit, 0, 0, -r * 0.17, -r * 0.17, 0, -r);
    });
    cut(g, '#e8604a', 'M-5-60L0-70 5-60 0-63Z');
    oval(g, '#fff3d6', 0, 0, 3.4);
  });
  g.fillStyle = wash(g, 520, foot, DEEP + '00', DEEP + '55', DEEP);
  g.fillRect(L, 520, W, foot - 520);
  // Tooth of the paper.
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = i % 2 ? '#ffffff20' : '#0b2c4318';
    g.fillRect(L + grain(i + 8000) * W, -EDGE.top + grain(i + 9500) * 920, 1 + grain(i) * 1.8, 1);
  }
  g.globalCompositeOperation = 'source-over';
}
// Any piece of land, seen from the masthead: closed, rounded, never quite an oval.
function blob(g: Brush, ink: string, rx: number, ry: number, seed: number) {
  const n = 11, p = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU + (grain(seed * 13 + i) - 0.5) * 0.3, k = 0.9 + 0.2 * grain(seed * 31 + i);
    return [cos(a) * rx * k, sin(a) * ry * k];
  });
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const [x, y] = p[i % n], [u, v] = p[(i + 1) % n];
    if (i) g.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2);
    else g.moveTo((x + u) / 2, (y + v) / 2);
  }
  g.closePath();
  g.fillStyle = ink;
  g.fill();
}
const sqrt1 = (u: number) => Math.sqrt(1 - u * u);

// How far a point is from the nearest road.
function near(scene: MapScene, x: number, y: number) {
  let best = 1e9;
  for (const r of scene.paths) {
    const a = scene.nodes.find((n) => n.id === r.from), b = scene.nodes.find((n) => n.id === r.to);
    if (!a || !b) continue;
    const k = clamp(((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2));
    best = Math.min(best, hypot(x - mix(a.x, b.x, k), y - mix(a.y, b.y, k)));
  }
  return best;
}
function rock(g: Brush, x: number, y: number, r: number, ink: string, lit: string) {
  oval(g, '#e9fbefcc', x, y + 1.6, r * 1.35, r * 0.5);
  poly(g, ink, x - r, y + 2, x - r * 0.7, y - r * 0.7, x - r * 0.1, y - r * 1.15, x + r * 0.6, y - r * 0.6, x + r, y + 2);
  poly(g, lit, x - r, y + 2, x - r * 0.7, y - r * 0.7, x - r * 0.1, y - r * 1.15, x - r * 0.2, y + 2);
}
// Four things a sailor might pass: a stack, some teeth of rock, a tuft of an island, a boat.
function skerry(g: Brush, i: number) {
  const kind = floor(grain(i + 700) * 4);
  if (kind === 0) {
    oval(g, '#c8f5e4aa', 0, 2, 20, 6);
    poly(g, chalk, -10, 3, -8, -26, -3, -31, 5, -29, 8, -22, 10, 3);
    poly(g, shade, 3, 3, 2, -20, 5, -29, 8, -22, 10, 3);
    poly(g, grass, -10, -23, -6, -33, 5, -32, 10, -22, 5, -25, 0, -21, -5, -25);
  } else if (kind === 1) for (const [x, r] of [[-11, 6], [2, 9], [14, 5]]) rock(g, x, (r - 7) * 0.5, r, '#4f6f8a', '#86a8b4');
  else if (kind === 2) {
    at(g, 0, 2, 0, 1, 1, () => (blob(g, '#c8f5e4aa', 27, 11, i), blob(g, wet, 21, 7.6, i)));
    at(g, 0, 0.6, 0, 1, 1, () => blob(g, sand, 21, 7, i));
    at(g, 0, -1, 0, 1, 1, () => blob(g, grass, 14, 4.4, i));
    for (const [x, h] of [[-7, 17], [0, 24], [7, 15]]) fir(g, x, 0, h, '#3f8567', '#74b06d', i + x);
  } else {
    oval(g, '#c8f5e4aa', 0, 3, 17, 4);
    cut(g, '#fffaea', 'M1-2V-27Q13-15 14-2Z');
    cut(g, '#e2d3b0', 'M-1-2V-22Q-9-12-11-2Z');
    cut(g, i % 2 ? '#d9573f' : '#1f7f8c', 'M-15-1H17L12 5H-10Z');
  }
}

// What moves: water, wings, the ferry and the light.
export function alive(c: Brush, scene: MapScene, t: number) {
  const where = spots(scene);
  for (let i = 0; i < 34; i++) {
    const x = -220 + ((i * 137) % 1080), y = 146 + ((i * 89) % 420), u = (t * 0.22 + grain(i + 50)) % 1;
    if (near(scene, x, y) < 26 || scene.nodes.some((n) => hypot(n.x - x, (n.y - y) * 1.7) < 78)) continue;
    const s = 0.6 + (y - 140) / 500;
    faint(c, 0.75 * sin(u * PI), () => line(c, '#dff8ec', 1.7 * s, x - 9 * s + u * 6, y, x - 3 * s + u * 6, y - 2.2 * s, x + 3 * s + u * 6, y, x + 9 * s + u * 6, y - 1.6 * s));
  }
  const landing = where('landing');
  at(c, landing.x - 34, landing.y - 32 + sin(t * 1.3) * 1.2, 0.03 * sin(t * 1.1), 0.92, 0.92, () => ferry(c, t));
  // Up it goes, every so often.
  const hole = where('blowhole'), beat = (t * 0.3) % 1, up = beat < 0.45 ? sin((beat / 0.45) * PI) : 0;
  if (up > 0.02) at(c, hole.x + 7, hole.y - 47, 0, 1, 1, () => {
    const h = 34 * up;
    cut(c, '#8fe0e6', `M-5 1L${-3.4 - up} ${-h}H${3.4 + up}L5 1Z`, plum, 2);
    line(c, '#f4fffb', 1.6, -1.6, -1, -1.6, -h);
    for (const [x, y, r] of [[-7, 2, 4.4], [7, 2, 4.4], [0, -2, 5.6]]) oval(c, plum, x * up, -h + y, r * up + 1.4);
    for (const [x, y, r] of [[-7, 2, 4.4], [7, 2, 4.4], [0, -2, 5.6]]) oval(c, '#f4fffb', x * up, -h + y, r * up);
  });
  // Weather over the stack, and its people.
  const rockAt = where('squall');
  at(c, rockAt.x + 4 + 4 * sin(t * 0.4), rockAt.y - 92, 0, 1, 1, () => {
    for (let i = 0; i < 7; i++) {
      const u = (t * 1.5 + i / 7) % 1, x = -24 + i * 8 - u * 5;
      faint(c, 0.85 * (1 - u * 0.6), () => line(c, '#cfe6f2', 1.4, x, 6 + u * 22, x - 1.6, 13 + u * 22));
    }
    cut(c, '#5d6284', 'M-36 8Q-44-4-28-8-24-22-8-18 4-30 18-18 36-18 34-4 44 4 32 9Z', plum, 2);
    cut(c, '#8a90ae', 'M-33 0Q-34-6-25-6-22-18-8-15 4-26 16-16 6-14 2-6-12-10-18-2-26-4-33 0Z');
  });
  for (let i = 0; i < 4; i++) {
    const a = t * (0.7 + i * 0.07) + i * 1.7, x = rockAt.x + 6 + cos(a) * (32 + i * 5), y = rockAt.y - 42 + sin(a) * 11 - i * 5, f = 3.4 * sin(t * 7 + i * 2);
    line(c, plum, 3.6, x - 8, y - f, x - 3, y - 2, x, y, x + 3, y - 2, x + 8, y - f);
    line(c, '#fffaf0', 1.8, x - 8, y - f, x - 3, y - 2, x, y, x + 3, y - 2, x + 8, y - f);
  }
  // The great light goes round; what it touches is only air and water.
  const lamp = where('lamp'), lx = lamp.x + 9, ly = lamp.y - 89.5, turn = t * 0.55;
  c.save();
  for (const s of [0, PI]) {
    const a = turn + s, reach = cos(a), front = sin(a);
    const spread = 7 + 20 * (0.5 + front * 0.5), x = lx + reach * 230, y = ly + front * 26 + 6;
    if (abs(reach) < 0.12) continue;
    const beam = c.createLinearGradient(lx, 0, x, 0);
    beam.addColorStop(0, '#fff3b0c8');
    beam.addColorStop(1, '#fff3b000');
    poly(c, beam, lx, ly - 4, x, y - spread, x, y + spread, lx, ly + 4);
  }
  c.restore();
  glow(c, lx, ly, 24 + 5 * abs(sin(turn)), '#fff0a0');
  oval(c, '#fffbe2', lx, ly, 4.4, 5);
  const ship = where('wreck');
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.4 + i / 3) % 1;
    faint(c, 0.8 * (1 - u), () => line(c, '#f1fff2', 1.8, ship.x - 44 + i * 40, ship.y + 14 + u * 9, ship.x - 34 + i * 40, ship.y + 16 + u * 9, ship.x - 22 + i * 40, ship.y + 14 + u * 9));
  }
}

// The Wednesday ferry. She waits at both ends of the crossing, so both charts have her.
export function ferry(c: Brush, t: number) {
  oval(c, '#e9fbefcc', 0, 9, 29, 4.6);
  line(c, plum, 3.6, -2, -8, -2, -42);
  line(c, dark, 1.6, -2, -8, -2, -41);
  cut(c, '#fffaea', 'M0-39Q19-27 21-11H0Z', plum, 2);
  cut(c, '#f0cf96', 'M1-16H20.4L20.8-12H1Z');
  cut(c, '#e8604a', 'M-4-35Q-14-24-16-11H-4Z', plum, 2);
  const w = 1.6 * sin(t * 5);
  cut(c, gold, `M-2-43L9 ${round((-41 + w) * 10) / 10} -2-37Z`, plum, 1.4);
  cut(c, '#1f8d96', 'M-28-8H27L20 9H-19Z', plum, 2.4);
  cut(c, '#5cc7c4', 'M-25-6H24.4L23.4-3H-24Z');
  cut(c, '#fff3d6', 'M-22 1H22L21 4H-20.8Z');
  for (const x of [-12, 0, 12]) (oval(c, plum, x, -1, 2.8), oval(c, gold, x, -1, 1.5));
}

// Where the valley meets the sea: only on the wood's chart, and only once she may sail.
export function bay(g: Brush, quay: Spot) {
  const coast = (grow: number, ink: string, dy = 0) => {
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(quay.x + 330, quay.y - 86 - grow);
    g.bezierCurveTo(quay.x + 190, quay.y - 96 - grow, quay.x + 96, quay.y - 60 - grow, quay.x + 40 - grow * 0.6, quay.y - 40 - grow * 0.6 + dy);
    g.bezierCurveTo(quay.x - 6 - grow, quay.y - 26 - grow * 0.4 + dy, quay.x - 8 - grow, quay.y + 22 + dy, quay.x + 34 - grow * 0.5, quay.y + 34 + grow * 0.5 + dy);
    g.bezierCurveTo(quay.x + 96, quay.y + 56 + grow + dy, quay.x + 150, quay.y + 92 + grow + dy, quay.x + 330, quay.y + 104 + grow + dy);
    g.fill();
  };
  coast(9, '#c8a066', 2.4);
  coast(9, sand);
  coast(3, '#f1fff2');
  coast(0, '#8fe6d0');
  coast(-7, '#55bbc0');
  coast(-20, '#3199ab');
  for (const [x, y] of [[96, -34], [150, 14], [118, 34], [214, -40], [190, 48], [246, 6]]) line(g, '#a9e6d8', 1.8, quay.x + x - 8, quay.y + y, quay.x + x - 3, quay.y + y - 2, quay.x + x + 3, quay.y + y, quay.x + x + 8, quay.y + y - 1.6);
  at(g, quay.x + 180, quay.y - 20, 0, 0.9, 0.9, () => skerry(g, 1));
}
export function jetty(g: Brush) {
  for (const x of [6, 18, 30]) (line(g, plum, 4.4, x, -4, x, 9), line(g, dark, 2, x, -4, x, 8));
  cut(g, timber, 'M-14 2L-10-6H36V2Z', plum, 1.8);
  for (let i = 0; i < 8; i++) line(g, dark, 1, -6 + i * 5.4, -5, -7 + i * 5.4, 1);
}
export const anchor = 'M-1.4-3.4V3.6Q-4 3.2-5.2 0.6L-7 2.4Q-4.6 6.4 0 6.6 4.6 6.4 7 2.4L5.2 0.6Q4 3.2 1.4 3.6V-3.4H4V-5.4H1.6A2.6 2.6 0 1 0-1.6-5.4H-4V-3.4Z';
