// What stands where. Each place is dressed in stretches, so the road keeps changing character.
import type { PlaceId } from '../contract';
import type { Side } from './land';
import { mix, noise, type V3 } from './math';
import { canal, canyon, lake, molten, sea } from './places';
import type { Scene } from './scene';

const SIDES: Side[] = [-1, 1];
const PLASTER = ['#f3dfb6', '#f2c9a0', '#f7ecd2', '#e9a98a', '#e8d3a0', '#d9e0c8', '#f0b98e', '#cfe0dc', '#f5d58c'];
const GREENS = ['#ffffff', '#e4f0c8', '#d8e6d0', '#f4ecc0', '#c8dcc4'];
const from = <T,>(s: Scene, list: T[]) => list[Math.floor(s.rand() * list.length)];

/** Scatter a kind of prop over a band beside the road. */
function scatter(c: Scene, a: number, b: number, every: number, names: string[], near: number, far: number, o: { size?: [number, number]; tint?: string[]; when?: (s: number, side: Side, e: number) => boolean; room?: number; tilt?: boolean } = {}) {
  const [lo, hi] = o.size ?? [0.8, 1.25];
  for (const side of SIDES)
    c.along(a, b, every, (s) => {
      if (!c.open(s, 5)) return;
      const e = near + (far - near) * c.rand() ** 1.5;
      if (o.when && !o.when(s, side, e)) return;
      c.put(from(c, names), s, c.out(s, side, e), { size: mix(lo, hi, c.rand()), turn: c.rand() * 6.28, tint: from(c, o.tint ?? GREENS), room: o.room });
    });
}
function posts(c: Scene, a: number, b: number, every: number, name: string, e: number, o: { side?: Side; face?: 'road'; shift?: number; tint?: string } = {}) {
  for (const side of o.side ? [o.side] : SIDES)
    for (let s = a + (side > 0 ? (o.shift ?? every / 2) : 0); s < b; s += every)
      if (c.open(s, 3) && !c.mouth(s, side) && !c.land.cut(s, side, 14)) c.put(name, s, c.out(s, side, e), { face: o.face, flat: e < 2.2, tint: o.tint, room: 0 });
}
const ads = (c: Scene, list: [number, Side][]) => list.forEach(([s, side], i) => c.put('ad' + (i % 6), s, c.out(s, side, 7.5), { turn: -side * 0.32, size: 1.25, up: -0.1 }));

function harbor(c: Scene) {
  const end = c.land.end;
  const town = (a: number, b: number, side: Side, tight = 1) => {
    for (let s = a; s < b; ) {
      const [name, w, d] = from(c, [['house0', 8.2, 8], ['house1', 7, 8], ['house2', 10.4, 9], ['house3', 6.6, 7.5], ['house4', 8.6, 7.5]] as [string, number, number][]);
      s += w / 2;
      if (c.open(s, 12) && c.rand() < tight) c.put(name, s, c.out(s, side, 5.4 + d / 2 + c.rand() * 0.8), { face: 'road', tint: from(c, PLASTER), room: 4, up: -0.1 });
      s += w / 2 + (c.rand() < 0.16 ? 5 : 0.5);
    }
  };
  // Up the hill behind, roof over roof.
  const hill = (a: number, b: number, side: Side) =>
    c.along(a, b, 7, (s) => {
      const e = 24 + c.rand() * 120;
      if (noise(s * 0.02, e * 0.03 + side * 9) < 0.36) return;
      c.put(from(c, ['house0', 'house1', 'house3', 'house4']), s, c.out(s, side, e), { face: 'road', turn: (c.rand() - 0.5) * 0.7, tint: from(c, PLASTER), room: 9, up: -1.1 });
    });
  town(-180, 440, -1);
  town(-180, 400, 1);
  hill(-180, 1000, -1);
  hill(-180, 420, 1);
  town(500, 1010, -1, 0.72);
  hill(1880, 2400, 1);
  town(2560, 2780, 1, 0.7);
  town(2840, end - 80, 1);
  town(2880, end - 80, -1);
  hill(2500, end - 60, 1);
  hill(2900, end - 60, -1);

  // Waterfront: wall, palms, lamps, boats at their moorings.
  for (const side of SIDES)
    for (let s = 440; s < 2860; s += 4) if (sea(s, side) > 0.5 && c.open(s, 9)) c.wall(s, s + 4, side, s > 1880 && s < 2300 ? 'rail' : 'stone');
  const shore = (every: number, draw: (s: number, side: Side) => void) => {
    for (const side of SIDES) c.along(450, 2860, every, (s) => sea(s, side) > 0.7 && draw(s, side));
  };
  shore(15, (s, side) => c.open(s, 8) && c.put(from(c, ['palm0', 'palm1']), s, c.out(s, side, 4.6), { turn: c.rand() * 6, size: 0.9 + c.rand() * 0.3 }));
  shore(17, (s, side) => {
    const e = 26 + c.rand() * 44, p = c.land.spot(s);
    c.put(c.rand() < 0.6 ? 'boat0' : 'boat1', s, c.out(s, side, e), { turn: c.rand() * 6, tint: from(c, ['#d9482b', '#2f8a83', '#f0c04a', '#ffffff', '#3f6f9c']), flat: true, up: -4 - p.y, size: 1 + c.rand() * 0.5 });
  });
  shore(38, (s, side) => {
    const p = c.land.spot(s);
    c.put('boat1', s, c.out(s, side, 90 + c.rand() * 240), { turn: c.rand() * 6, tint: from(c, ['#ffffff', '#f0c04a', '#e8856a']), flat: true, up: -4 - p.y, size: 1.7 + c.rand() * 1.2 });
  });
  for (const b of c.land.bridges) c.along(b.from + 10, b.to, 14, (s) => {
    const side: Side = c.rand() < 0.5 ? -1 : 1;
    c.put(c.rand() < 0.4 ? 'boat0' : 'boat1', s, side * (24 + c.rand() * 70), { turn: c.rand() * 6, flat: true, up: -4 - c.land.spot(s).y, size: 1.1 + c.rand() * 0.8, tint: from(c, ['#d9482b', '#2f8a83', '#ffffff', '#f0c04a']) });
  });
  for (const [s, side] of [[900, 1], [975, 1], [2700, -1]] as [number, Side][]) c.put('crane', s, c.out(s, side, 17), { flat: true, up: -1, turn: side * 1.2, size: 1.2 });
  posts(c, -190, end - 80, 26, 'lamp', 1.7, { face: 'road' });
  scatter(c, -180, 1040, 13, ['crates', 'bench', 'bush', 'bush', 'stall'], 3, 4.4, { tint: ['#ffffff', '#ec7a4a', '#2f8a83', '#e0a02f'], room: 0.4 });
  scatter(c, 2560, end - 90, 13, ['crates', 'bench', 'bush', 'bush', 'stall'], 3, 4.4, { tint: ['#ffffff', '#ec7a4a', '#2f8a83', '#e0a02f'], room: 0.4 });
  posts(c, -190, 440, 5, 'bollard', 1.15);
  posts(c, 2860, end - 80, 5, 'bollard', 1.15);
  for (const [a, b, step] of [[-60, 430, 34], [560, 800, 60], [2870, 3860, 38]]) for (let s = a; s < b; s += step) if (Math.abs(s - 5) > 14 && Math.abs(s - c.track.length) > 14) c.put('bunting', s, 0, { flat: true });

  // The headland and the cliff road, all resin and warm stone.
  c.put('lighthouse', 1602, c.out(1602, -1, 40), { room: 12, up: 0.4, size: 1.35 });
  scatter(c, 1470, 2560, 7, ['pine', 'pine', 'cypress', 'bush'], 5, 60, { when: (s, side, e) => sea(s, side) < 0.5 || (s < 1880 && e < 16) });
  scatter(c, 1470, 2560, 5, ['rock', 'tuft', 'tuft', 'bush'], 1.8, 12, { size: [0.6, 1.5], tint: ['#ffffff', '#f4ecc0', '#e8d8b0'], room: 0.3 });
  scatter(c, 420, 3000, 15, ['cypress', 'pine'], 30, 190, { size: [1, 1.7], when: (s, side) => sea(s, side) < 0.4 });
  for (const side of SIDES) for (let s = 1880; s < 2560; s += 4) if (sea(s, side) < 0.5) c.wall(s, s + 4, side, Math.abs(c.land.spot(s).curve) > 0.004 ? 'rail' : 'stone');
  ads(c, [[600, -1], [1740, 1], [2060, 1], [2620, 1]]);
  c.put('welcome', 96, c.out(96, 1, 3.4), { size: 1 });

  // Gulls, always.
  for (let i = 0; i < 26; i++) {
    const s = 420 + i * 95 + c.rand() * 60, p = c.land.spot(s), r = 9 + c.rand() * 18, w = 0.35 + c.rand() * 0.3, a = c.rand() * 6, y = p.y + 8 + c.rand() * 9, x = p.x + (c.rand() - 0.5) * 50, z = p.z + (c.rand() - 0.5) * 50;
    c.movers.push({ mesh: 'gull', at: (t) => ({ p: [x + Math.cos(a + t * w) * r, y + Math.sin(t * 0.7 + a) * 1.2, z + Math.sin(a + t * w) * r], yaw: a + t * w + Math.PI, size: 1.5, tint: [1, 1, 1] }) });
  }
}

function mesa(c: Scene) {
  const end = c.land.end;
  const deep = (s: number) => canyon(s);
  // Canyon walls, close enough to touch.
  for (const side of SIDES)
    for (let s = 740; s < 3480; s += 14.5) {
      if (deep(s) < 0.45 || !c.open(s, 11)) continue;
      const room = c.land.clear(s, side);
      if (noise(s * 0.013, side * 7) < 0.24 && room < 1) continue;
      c.put('cliff', s, c.out(s, side, 7.5 + noise(s * 0.05, side) * 5), { face: 'road', turn: (c.rand() - 0.5) * 0.16, stretch: [1.05, 0.72 + c.rand() * 0.55, 1], up: -1.5, tint: from(c, ['#ffffff', '#ffe6d0', '#f0cdb8']), room: 0 });
    }
  for (const s of [872, 1020, 1226, 1330, 3300]) if (c.open(s, 14)) c.put('arch', s, 0, { flat: true, tint: '#fff0e0', stretch: [c.land.cut(s, 1, 6) || c.land.cut(s, -1, 6) ? 1.7 : 1.06, 1.1, 1.3] });
  scatter(c, -180, end - 60, 42, ['butte0', 'butte1', 'butte2'], 90, 380, { size: [0.7, 1.9], tint: ['#ffffff', '#ffe4d0', '#f2ccb8'], room: 48, when: (s) => deep(s) < 0.6 });
  scatter(c, 1880, 3140, 19, ['hoodoo'], 8, 60, { size: [0.8, 2.2], tint: ['#ffffff', '#ffe4d0', '#f2ccb8'], room: 3 });
  scatter(c, -180, 760, 60, ['hoodoo'], 24, 90, { size: [1.2, 2.6], tint: ['#ffffff', '#ffe4d0'], room: 4 });
  scatter(c, -180, end - 60, 9, ['cactus0', 'cactus1', 'cactus0', 'pear'], 4, 60, { size: [0.8, 1.6], when: (s) => deep(s) < 0.6 });
  scatter(c, -190, end - 60, 3.4, ['scrub', 'scrub', 'rock', 'pear'], 1.9, 16, { size: [0.45, 1.3], tint: ['#ffffff', '#ffe9c0', '#f0dca8'], room: 0.3 });
  scatter(c, -190, end - 60, 8, ['rock', 'scrub'], 12, 90, { size: [1, 3.2], tint: ['#ffffff', '#ffe4d0'], room: 2 });
  // Telegraph line on one side, all the way: the best metronome a road can have.
  let last: { s: number; x: number } | undefined;
  for (let s = -180; s < end - 60; s += 38) {
    const side: Side = s < 1900 ? 1 : -1;
    if (deep(s) > 0.5 || !c.open(s, 10)) {
      last = undefined;
      continue;
    }
    const x = c.out(s, side, 5.4), p = c.land.place(s, x), up = c.land.beside(5.4 + c.land.clear(s, side), side, s, p[0], p[2]) - c.land.spot(s).y;
    c.put('pole', s, x, { room: 0 });
    if (last && Math.sign(last.x) === side)
      for (const k of [-1.15, 1.15]) {
        c.bulk(last.s).ink('#4a3a34');
        const sag = 5;
        for (let i = 0; i < sag; i++) {
          const a = i / sag, b = (i + 1) / sag, dip = (t: number) => up + 8.25 - 4 * t * (1 - t) * 0.9;
          c.beam([mix(last.s, s, a), mix(last.x, x, a) + k, dip(a)], [mix(last.s, s, b), mix(last.x, x, b) + k, dip(b)], 0.022, 3);
        }
      }
    last = { s, x };
  }
  posts(c, -190, 700, 4, 'fence', 1.6, { face: 'road', shift: 0 });
  posts(c, 3500, end - 60, 4, 'fence', 1.6, { face: 'road', shift: 0 });
  for (const side of SIDES) for (let s = 700; s < 3500; s += 4) if (c.open(s, 1) && Math.sign(c.land.spot(s).curve) === -side && Math.abs(c.land.spot(s).curve) > 0.004) c.wall(s, s + 4, side, 'rail');
  // The ranch at one end and the fairground at the other.
  const spread = (a: number, b: number) => {
    for (const side of SIDES)
      c.along(a, b, 27, (s) => {
        const name = from(c, ['adobe0', 'adobe0', 'barn', 'pump']);
        c.put(name, s + side * 6, c.out(s, side, name === 'pump' ? 11 : 13 + c.rand() * 5), { face: 'road', turn: (c.rand() - 0.5) * 0.3, tint: from(c, ['#e8b184', '#f0cfa0', '#d99a70', '#f4e2c4']), room: 7, up: -0.1 });
      });
  };
  spread(-170, 260);
  spread(3560, end - 160);
  for (const [a, b] of [[-40, 260], [3560, 3940]]) for (let s = a; s < b; s += 48) if (Math.abs(s - 5) > 14 && Math.abs(s - c.track.length) > 14) c.put('bunting', s, 0, { flat: true });
  ads(c, [[330, 1], [600, -1], [1960, 1], [2300, -1], [2520, 1], [3540, -1]]);
  c.put('welcome', 60, c.out(60, 1, 3.6));
  for (let i = 0; i < 11; i++) {
    const s = 60 + i * 370, side = i % 2 ? 1 : -1, e = 70 + c.rand() * 120, p = c.land.place(s, side * e), y = 34 + c.rand() * 40, a = c.rand() * 6, size = 1.1 + c.rand() * 0.6;
    c.movers.push({ mesh: 'balloon', at: (t) => ({ p: [p[0] + Math.sin(t * 0.05 + a) * 14, p[1] + y + Math.sin(t * 0.21 + a) * 2.5, p[2] + Math.cos(t * 0.04 + a) * 14], yaw: a + t * 0.05, size, tint: [1, 1, 1] }) });
  }
}

function lantern(c: Scene) {
  const end = c.land.end;
  const TOWERS: [string, number][] = [['tower0', 13], ['tower1', 11], ['tower2', 17], ['tower3', 10]];
  const TONES = ['#4a5b66', '#5c5a66', '#3f5a5c', '#6a5550', '#54606e', '#705a4c'];
  const row = (a: number, b: number, side: Side, low: number) => {
    for (let s = a; s < b; ) {
      const small = c.rand() < low;
      const [name, w] = small ? from(c, [['shop0', 8], ['shop1', 9.4], ['shop2', 7]] as [string, number][]) : from(c, TOWERS);
      s += w / 2;
      if (c.open(s, 10) && !(side > 0 && canal(s) > 0.2)) c.put(name, s, c.out(s, side, small ? 9.2 : 12.4), { face: 'road', tint: small ? from(c, ['#8a5a48', '#6f6a5c', '#7d4a40', '#5f6a62']) : from(c, TONES), room: 5 });
      s += w / 2 + (small ? 1.2 : 3 + c.rand() * 3);
    }
  };
  for (const side of SIDES) {
    row(-180, 640, side, 0.62);
    row(640, 1040, side, 0.12);
    row(1240, 1740, side, 0.8);
    row(2040, 2470, side, 0.2);
    row(2470, 2880, side, 0.75);
    row(3140, end - 60, side, 0.45);
    // City behind the city.
    c.along(-180, end - 60, 15, (s) => c.put(from(c, TOWERS)[0], s, c.out(s, side, 44 + c.rand() * 150), { turn: Math.round(c.rand() * 4) * 1.57, tint: from(c, TONES), room: 22, size: 0.9 + c.rand() * 0.5 }));
  }
  // The far bank of the canal.
  c.along(1270, 1720, 10, (s) => c.put(from(c, ['shop0', 'shop1', 'shop2']), s, c.out(s, 1, 51), { face: 'road', tint: from(c, ['#8a5a48', '#6f6a5c', '#7d4a40']), room: 5 }));
  for (let s = 1250; s < 1740; s += 4) c.wall(s, s + 4, 1, 'stone');
  scatter(c, 1240, 1740, 9, ['cherry'], 3.4, 5.6, { tint: ['#ffffff', '#ffe0dc', '#fff0e4'], size: [0.9, 1.25], when: () => true });
  scatter(c, 2470, end - 60, 26, ['cherry'], 3.6, 4.6, { tint: ['#ffffff', '#ffe0dc'], size: [0.8, 1.1] });
  // Lanterns over the road in the market streets.
  for (const [a, b, step] of [[-50, 620, 17], [1260, 1730, 24], [2480, 2870, 17], [3340, end - 420, 21]])
    for (let s = a; s < b; s += step) if (Math.abs(s - 5) > 9 && Math.abs(s - c.track.length) > 9 && c.open(s, 6)) c.put('string', s, 0, { flat: true, up: noise(s, 3) * 1.4, turn: (c.rand() - 0.5) * 0.3 });
  posts(c, -190, end - 60, 18, 'lamp', 1.6, { face: 'road' });
  scatter(c, -180, 640, 8, ['stall', 'planter', 'vending', 'planter'], 2.9, 3.7, { tint: ['#ec5a2c', '#2b7f86', '#ffbf43', '#ffffff'], room: 0, size: [0.95, 1.05] });
  scatter(c, 2470, 2880, 8, ['stall', 'planter', 'vending', 'planter'], 2.9, 3.7, { tint: ['#ec5a2c', '#2b7f86', '#ffbf43', '#ffffff'], room: 0, size: [0.95, 1.05] });
  scatter(c, 3140, end - 60, 14, ['stall', 'planter', 'vending'], 2.9, 3.7, { tint: ['#ec5a2c', '#2b7f86', '#ffbf43', '#ffffff'], room: 0, size: [0.95, 1.05] });
  posts(c, 640, end - 60, 34, 'neon', 3.2);
  for (const side of SIDES) {
    c.wall(-190, -30, side, 'jersey');
    for (const [a, b] of [[60, 1040], [2040, 2880], [3140, end - 80]]) for (let s = a; s < b; s += 4) if (Math.abs(c.land.spot(s).curve) > 0.0045 || (s > 780 && s < 1040) || (s > 3140 && s < 3340)) c.wall(s, s + 4, side, 'lit');
  }
  for (const s of [150, 1420, 2560, 3420, 3640]) c.put('pagoda', s, 0, { flat: true });
  ads(c, [[300, 1], [820, -1], [1300, -1], [2300, -1], [2760, 1], [3560, 1]]);
  // The railway crosses overhead three times, and the train is never late.
  for (const s of [560, 2130, 2640]) {
    const p = c.land.spot(s);
    for (let i = -14; i <= 14; i++) if (i) c.put('viaduct', s, i * 16.1 + Math.sign(i) * 0, { flat: true, room: 0 });
    c.put('viaduct', s, 0, { flat: true, up: 0, stretch: [1.02, 1, 1] });
    for (let k = 0; k < 4; k++)
      c.movers.push({
        mesh: 'train',
        at: (t) => {
          const run = ((t * 24 + s * 1.3) % 620) - 310 - k * 14.6;
          return { p: [p.x + Math.cos(p.heading) * run, p.y + 10.3, p.z + Math.sin(p.heading) * run], yaw: p.heading, size: Math.abs(run) > 232 ? 0 : 1, tint: [1, 1, 1] };
        },
      });
  }
  c.put('welcome', 62, c.out(62, -1, 3.2));
}

function glacier(c: Scene) {
  const end = c.land.end;
  const cold = (s: number, side: Side) => side < 0 && lake(s) > 0.3;
  const village = (a: number, b: number) => {
    for (const side of SIDES)
      c.along(a, b, 15, (s) => {
        c.put(from(c, ['chalet0', 'chalet1', 'chalet2']), s, c.out(s, side, 11.5 + c.rand() * 3), { face: 'road', turn: (c.rand() - 0.5) * 0.35, tint: from(c, ['#b5794a', '#9a6238', '#c98f5c', '#8a5a3c']), room: 7, up: -0.5 });
      });
    for (const side of SIDES) c.along(a, b, 24, (s) => c.put(from(c, ['chalet0', 'chalet1', 'chalet2']), s, c.out(s, side, 34 + c.rand() * 60), { face: 'road', turn: (c.rand() - 0.5) * 0.9, tint: from(c, ['#b5794a', '#9a6238', '#c98f5c']), room: 12, up: -1 }));
    posts(c, a, b, 22, 'lamp', 1.8, { face: 'road' });
    for (let s = a; s < b; s += 40) if (Math.abs(s - 5) > 14 && Math.abs(s - c.track.length) > 14) c.put('bunting', s, 0, { flat: true });
    scatter(c, a, b, 26, ['snowman', 'bell', 'drift'], 3.4, 6.5, { tint: ['#ffffff'], size: [0.9, 1.1], room: 0.5 });
  };
  village(-170, 250);
  village(3600, end - 140);
  // Snow on either hand, orange poles to steer by.
  for (const side of SIDES)
    for (let s = -190; s < end - 40; s += 4) {
      if (!c.open(s, 1)) continue;
      const bend = c.land.spot(s).curve;
      c.wall(s, s + 4, side, Math.abs(bend) > 0.004 && Math.sign(bend) === -side ? 'rail' : 'snow');
    }
  posts(c, -190, end - 40, 9, 'marker', 1.75);
  scatter(c, 240, 3620, 4.2, ['pine0', 'pine1', 'pine2', 'pine0'], 5, 44, { size: [0.75, 1.35], when: (s, side) => !cold(s, side) && !(s > 1500 && s < 1920) });
  scatter(c, -180, end - 40, 6, ['pine0', 'pine1'], 40, 210, { size: [0.9, 1.7], when: (s, side) => !cold(s, side), room: 5 });
  scatter(c, -180, 260, 14, ['pine2', 'pine0'], 5, 30, {});
  scatter(c, 3600, end - 60, 14, ['pine2', 'pine0'], 5, 30, {});
  scatter(c, 200, 3640, 8, ['rock', 'drift', 'drift', 'tuft'], 2.8, 14, { size: [0.7, 1.9], tint: ['#ffffff', '#e4ecf4'], room: 0.6 });
  scatter(c, 200, 3640, 30, ['rock'], 16, 120, { size: [2, 6], tint: ['#ffffff', '#dce6f0'], room: 6 });
  // Blue ice: a gallery before the cave, seracs round the lake.
  for (const side of SIDES)
    for (let s = 1700; s < 2420; s += 15) if (c.open(s, 9) && (s < 1920 || s > 2230)) c.put('wall', s, c.out(s, side, 6.5 + c.rand() * 2), { face: 'road', turn: (c.rand() - 0.5) * 0.2, stretch: [1, 0.8 + c.rand() * 0.5, 1], room: 0, up: -0.4 });
  scatter(c, 1000, 2480, 15, ['shard0', 'shard1'], 4, 14, { size: [0.6, 1.5], tint: ['#ffffff'], room: 1 });
  c.along(2960, 3560, 12, (s) => c.put(from(c, ['shard0', 'shard1']), s, c.out(s, -1, 18 + c.rand() * 120), { size: 1 + c.rand() * 2.4, room: 3, turn: c.rand() * 6, flat: true, up: -87.6 - c.land.spot(s).y }));
  ads(c, [[330, -1], [1040, 1], [1420, -1], [2480, 1], [3640, -1]]);
  c.put('welcome', 70, c.out(70, 1, 3.8));
  // A cable car over the pass, crossing the road four times.
  for (const s of [430, 1230, 2350, 3330]) {
    const p = c.land.spot(s), c1 = Math.cos(p.heading + 0.5), s1 = Math.sin(p.heading + 0.5), tall = p.y + 21;
    const spots = [-190, -80, 80, 190];
    for (const u of spots) {
      const x = p.x + c1 * u, z = p.z + s1 * u, y = c.land.height(x, z);
      const list = c.placed.get('pylon') ?? c.placed.set('pylon', []).get('pylon')!;
      list.push(x, y - 1, z, p.heading + 0.5 - Math.PI / 2, 1, (tall - y + 1) / 15, 1, 0, 1, 1, 1, 1, s);
    }
    const sag = (u: number) => tall - 1.1 * (1 - ((u % 110) / 55 - 1) ** 2) * 1.4;
    const m = c.bulk(s).ink('#3f4c55');
    for (const k of [-2.9, 2.9]) for (let u = -190; u < 190; u += 19) m.bar([p.x + c1 * u - s1 * k, sag(u + 220), p.z + s1 * u + c1 * k], [p.x + c1 * (u + 19) - s1 * k, sag(u + 239), p.z + s1 * (u + 19) + c1 * k], 0.045, 3);
    for (let i = 0; i < 6; i++) {
      const k = i % 2 ? 2.9 : -2.9, tint: V3 = i % 3 ? [0.85, 0.32, 0.24] : [0.95, 0.72, 0.3];
      c.movers.push({
        mesh: 'gondola',
        at: (t) => {
          const run = ((((t * 4 + i * 63) % 380) + 380) % 380) - 190, u = i % 2 ? run : -run;
          return { p: [p.x + c1 * u - s1 * k, sag(u + 220), p.z + s1 * u + c1 * k], yaw: p.heading + 0.5 + Math.PI / 2, size: 1, tint };
        },
      });
    }
  }
}

function ember(c: Scene) {
  const end = c.land.end, hot = (s: number) => molten(s) > 0.4;
  const wild = (s: number) => !hot(s);
  scatter(c, -190, end - 40, 7, ['giant0', 'giant1', 'giant0', 'palm0'], 9, 70, { size: [0.8, 1.4], when: wild, room: 4 });
  scatter(c, -190, end - 40, 9, ['giant0', 'giant1'], 60, 220, { size: [1.1, 1.9], room: 8, when: wild });
  scatter(c, -190, end - 40, 5.5, ['palm0', 'palm1', 'banana', 'banana'], 4.2, 20, { size: [0.8, 1.35], when: wild });
  scatter(c, -190, end - 40, 2.6, ['fern', 'fern', 'tuft', 'flower', 'tuft', 'rock'], 1.7, 8, { size: [0.6, 1.4], when: wild, room: 0.2 });
  // Stacks beside the bridges, near enough to pass between.
  for (const side of SIDES)
    for (const [a, b] of [[1130, 1470], [2480, 2880], [3060, 3330]])
      c.along(a + (side > 0 ? 14 : 0), b, 31, (s, i) => {
        if (c.land.cut(s, side, 14)) return;
        const far = i % 3 === 2, size = far ? 1.5 : 0.8 + c.rand() * 0.35;
        c.put(i % 2 ? 'stack1' : 'stack0', s, c.out(s, side, far ? 42 : 12 + c.rand() * 7), { face: 'road', flat: true, up: -24, size, turn: (c.rand() - 0.5) * 0.5, room: 0 });
      }, 0.3);
  // Black glass and columns where the lava runs.
  scatter(c, 960, 3440, 5, ['basalt0', 'basalt1', 'basalt1', 'rock'], 3.4, 12, { size: [0.6, 1.3], tint: ['#ffffff', '#e8d8d0', '#d0c8c8'], when: hot, room: 1.4 });
  scatter(c, 960, 3440, 11, ['basalt2', 'basalt0', 'vent'], 14, 90, { size: [1, 2.6], tint: ['#ffffff', '#e0d4d0'], when: hot, room: 5 });
  scatter(c, 960, 3440, 9, ['rock', 'rock', 'tuft'], 1.9, 6, { size: [0.5, 1.2], tint: ['#ffffff', '#c8bcb8'], when: hot, room: 0.4 });
  for (const s of [130, 330, 610, 2180, 2290, 2440, 3560, 3820]) if (c.open(s, 9)) c.put('vines', s, 0, { flat: true, turn: (c.rand() - 0.5) * 0.2, stretch: [c.land.cut(s, 1, 6) || c.land.cut(s, -1, 6) ? 1.7 : 1, 1, 1] });
  posts(c, -190, 960, 4, 'rail', 1.1, { face: 'road', shift: 0 });
  posts(c, 2100, 2500, 4, 'rail', 1.1, { face: 'road', shift: 0 });
  posts(c, 3440, end - 50, 4, 'rail', 1.1, { face: 'road', shift: 0 });
  for (const side of SIDES) for (const [a, b] of [[960, 1840], [2500, 3440]]) for (let s = a; s < b; s += 4) if (c.open(s, 9)) c.wall(s, s + 4, side, 'stone');
  posts(c, 640, 1180, 20, 'torch', 1.9);
  posts(c, 1410, 1830, 30, 'torch', 2.2);
  posts(c, 2830, 3440, 30, 'torch', 2.2);
  posts(c, 3700, end - 60, 20, 'torch', 1.9);
  // The temple, its avenue and its keepers.
  for (const [s, side, e] of [[860, 1, 58], [3900, -1, 62], [2230, 1, 60]] as [number, Side, number][]) c.put('temple', s, c.out(s, side, e), { face: 'road', room: 22, up: -2, size: 1.25 });
  for (const s of [690, 3720]) for (const side of SIDES) c.put('idol', s, c.out(s, side, 4.6), { turn: side * -0.35, size: 1.15 });
  posts(c, 720, 960, 17, 'pillar', 3.4);
  posts(c, 3740, 4080, 17, 'pillar', 3.4);
  for (const side of SIDES) c.along(-160, 270, 24, (s) => c.put('hut', s, c.out(s, side, 9 + c.rand() * 4), { face: 'road', turn: (c.rand() - 0.5) * 0.4, room: 4 }));
  for (const [a, b] of [[-40, 260], [3860, 4120]]) for (let s = a; s < b; s += 44) if (Math.abs(s - 5) > 14 && Math.abs(s - c.track.length) > 14) c.put('bunting', s, 0, { flat: true });
  ads(c, [[380, -1], [2380, 1], [3500, 1], [3660, -1]]);
  c.put('welcome', 60, c.out(60, 1, 3.4));
}

export function dress(c: Scene) {
  const go: Record<PlaceId, (c: Scene) => void> = { harbor, mesa, lantern, glacier, ember };
  go[c.id](c);
}
