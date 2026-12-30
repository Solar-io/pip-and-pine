import { lampside } from './yonder';
import { gold, key, paper, press, type Press } from './enemy-prints';
import { inks } from './printmaking';
import type { Cabinet } from './contract';
import type { FieldOrders, Site } from './field-orders';
import { fade, quiet, splash, sparks, validPrints, type Prints } from './defense-ink';
type Moth = {
  // The next fork is saved on the moth: a restored flight never re-rolls its destination.
  turn?: number;
  weave?: number;
  moon?: boolean;
  royal?: boolean;
  daze?: number;
  row: number;
  x: number;
  hp: number;
  max: number;
  swift: boolean;
};
type Light = { power: number; guard: number; cd: number; flash: number; aim?: number };
type Lines = Prints & {
  petals?: number;
  sweep?: { row: number; x: number; hits: number; power?: number; bent?: boolean };
  chain?: number;

  lamps: Light[];
  row: number;
  night: number;
  oil: number;
  hp: number;
  queue: number;
  next: number;
  live: boolean;
  moths: Moth[];
  clock: number;
};
const end = (s: Lines) =>
  !s.hp ? 'The lights went out' : s.night === 8 && !s.live ? 'Festival saved!' : null;
const int = (v: number, n: number) => Number.isInteger(v) && v >= 0 && v <= n;
const ready = (s: Lines) => s.queue > 0 || s.moths.length > 0;
const count = (night: number) => 6 + night * 3;
// A night begins charged; the fallback also applies before the first tick of a legacy save.
const petals = (s: Lines) => s.petals ?? (s.live ? full(s.night) : 0);
const full = (night: number) => (night >= 5 ? 4 : 3);
const finale = (night: number, q: number) => night === 8 && q === 1;
const queen = (night: number, q: number) => finale(night, q) || (night >= 3 && q % 7 === 0 && q > 0);
const dart = (night: number, q: number) => !queen(night, q) && q % 4 === 0;
function nameOf(night: number, q: number) {
  return finale(night, q) ? 'Moon' : queen(night, q) ? 'Queen' : dart(night, q) ? 'Swift' : 'Dusk';
}
const flight = (s: Lines) => (s.queue ? 'Next · ' + nameOf(s.night, s.queue) : 'Last flight');
function nextLane(s: Lines, queue = s.queue) {
  return (s.night * 3 + queue * 7 + Math.floor(queue / 5)) % 4;
}
function landing(s: Lines, q: number) {
  const lane = nextLane(s, q);
  if (!dart(s.night, q) && !(s.night >= 4 && queen(s.night, q))) return;
  return lane === 3 || (lane > 0 && (s.night + q) % 2) ? lane - 1 : lane + 1;
}
const fork = (m: Moth) => (m.moon ? (m.x > 475 ? 475 : 276) : 411);
// The queen sheds her mirror mantle when caught, stunned, or past the fork.
const veiled = (m: Moth) => m.royal && m.turn !== undefined && !m.daze;
const weaveTime = 0.7;
const post = 245;
const steer = (s: Lines) => !!(s.sweep && s.sweep.x >= post && !s.sweep.bent && s.row !== s.sweep.row);
function fly(s: Lines, m: Moth, dt: number) {
  if (m.turn !== undefined) {
    if (s.row === m.turn) m.weave = Math.min(weaveTime, (m.weave ?? 0) + dt);
    else delete m.weave;
  }
  if (m.daze) {
    m.daze = Math.max(0, m.daze - dt);
    return;
  }
  const gate = fork(m);
  m.x -= (m.swift ? 86 : m.royal ? 46 : 57) * dt;
  if (m.turn === undefined) return;
  // Hold the destination in focus to spring a net. Kill it in the source row
  // instead, or let it change rows to meet a stronger wick or a moving Bloom.
  if (m.x > gate) return;
  if (m.weave === weaveTime) {
    m.hp -= 16 + 5 * s.lamps[m.turn].power;
    m.daze = 1.25;
    splash(s, gate, 120 + 101 * m.row, 1);
  } else {
    m.row = m.turn;
    splash(s, gate, 120 + 101 * m.row, 3);
  }
  delete m.turn;
  delete m.weave;
  if (m.moon && gate === 475) m.turn = m.row < 2 ? m.row + 1 : m.row - 1;
}
const wick = (power: number) => 20 * power;
/** The night on screen: the one being played, or the one Start begins. */
const coming = (s: Lines) => (s.live || end(s) ? s.night : Math.min(8, s.night + 1));
// One plain sentence before each night. Each names the next thing worth trying.
const advice = [
  'Moths are coming! Tap a lane to guard it',
  'Tap a lane to spend oil on its lantern',
  'In trouble? Tap Bloom to clear your lane',
];
const sign = (s: Lines) =>
  s.night === 7
    ? 'Moon Queen next! Shield every lane you can'
    : advice[s.night] ?? 'Blue flower? Guard its lane to stop a turn';
const shield = 15;
function strip(s: Lines) {
  const charged = petals(s) >= full(s.night);
  const bend = steer(s);
  const powered = s.live && ((!s.sweep && charged) || bend);
  const { power, guard } = s.lamps[s.row];
  const flower = !s.live
    ? 'Start'
    : bend ? 'Bend here' : s.sweep ? 'In bloom' : 'Bloom';
  const help = !s.live
    ? `Night ${coming(s)}`
    : bend
      ? 'X · Once'
      : s.sweep && !s.sweep.bent
        ? s.sweep.x < post
          ? 'Pass the star'
          : 'Pick a lane to bend'
        : powered
          ? 'Ready!'
          : `${petals(s)}/${full(s.night)} petals`;
  return {
    bend,
    charged,
    powered,
    labels: ['Brighter', 'Shield', flower, 'Refund'],
    details: [
      power === 4 ? 'Max' : `${wick(power)} oil`,
      guard === 2 ? 'Full' : `${shield} oil`,
      help,
      `+${wick(power - 1)} oil`,
    ],
  };
}
export function laneOrders(s: Lines): FieldOrders {
  const { power, guard } = s.lamps[s.row];
  const { bend, powered, labels, details } = strip(s);
  const disabled = [
    power === 4 || s.oil < wick(power),
    guard === 2 || s.oil < shield,
    s.live && !powered,
    power === 1,
  ];
  let title = `Lane ${s.row + 1} · Light ${power}/4 · Shields ${guard}/2`;
  if (s.sweep && !bend) title += ' · ' + details[2];
  const commands = labels.map((label, i) => `${label} ${details[i]}`);
  if (!s.live) commands[2] = `Start night ${coming(s)}`;
  else if (s.sweep) commands[2] = labels[2];
  else commands[2] = `Bloom ${petals(s)}/${full(s.night)}`;
  return {
    title,
    actions: commands.map((label, i) => ({
      label,
      x: 82 + 165 * i,
      y: 520,
      disabled: disabled[i],
    })),
  };
}
export function lampSite(s: Lines): Site {
  const {title,actions}=laneOrders(s);
  const {labels,details}=strip(s);
  // Nothing to give back on a plain lantern, so nothing to explain.
  return {title,center:[63,120+s.row*101],choices:(s.lamps[s.row].power > 1 ? [0,1,3] : [0,1]).map(i=>({name:labels[i],price:details[i],disabled:actions[i].disabled,taps:[[actions[i].x,520]]}))};
}

function act(s: Lines, kind: number) {
  const l = s.lamps[s.row];
  if (kind === 0 && l.power < 4 && s.oil >= wick(l.power)) {
    s.oil -= wick(l.power);
    l.power++;
  }
  if (kind === 1 && l.guard < 2 && s.oil >= shield) {
    l.guard++;
    s.oil -= shield;
  }
  if (kind === 2 && s.sweep && steer(s)) {
    s.sweep.row = s.row;
    s.sweep.bent = true;
    splash(s, s.sweep.x, 120 + 101 * s.row, 3);
  }
  if (kind === 2 && s.live && !s.sweep && petals(s) >= full(s.night)) {
    s.petals = 0;
    s.sweep = { row: s.row, x: 81, hits: 0, power: l.power };
  }
  if (kind === 2 && !s.live && s.night < 8) {
    s.live = true;
    s.night++;
    s.petals = full(s.night);
    s.chain = 0;
    delete s.sweep;
    s.queue = count(s.night);
    s.next = 0.65;
  }
  if (kind === 3 && l.power > 1) {
    l.power--;
    s.oil += wick(l.power);
  }
}
export const lanes: Cabinet<Lines> = {
  id: 'lanes',
  name: 'Lantern Lines',
  minutes: '3–6 min',
  modes: ['solo'],
  width: 660,
  height: 570,
  blurb: 'Shift lantern oil between terraces to stop the dusk moths.',
  pitch:
    'Guard four garden terraces for eight nights. Read the moths’ flight paths, net them before they turn and steer a flower through the swarm to catch the Moon Queen.',
  rules: [
    'Each lane has a lantern that fires automatically. Tap a lane or use Up and Down to guard it. The lantern you guard fires nearly three times faster.',
    'Tap a lane and choose Brighter, or press Space, to buy a stronger light for it with oil. Each level increases damage. Refund (Left) returns the last upgrade at full cost so you can move oil between lanes.',
    'Shield (Right) costs 15 oil. Each lantern holds two shields and one shield stops a moth. Every other breach costs one of your six hearts.',
    'During a night, tap Bloom or press X to send a golden flower down the lane you guard. It stuns and hits every moth it crosses. A brighter light makes a stronger flower. Each night starts charged. Refill the petals by defeating moths in the lane you guard; change lanes between kills to earn two petals instead of one.',
    'Orange swifts and, from night four, queens dive into the lane at the blue arrow. Guard that lane for the last 0.7 seconds before the fork to weave a net. A full blue iris keeps them in the old lane, hurts them and stuns them. Queens take half beam damage before a turn unless stunned.',
    'When the flower passes the first gold star, tap another lane, then tap Bend or press X once to send it there. It keeps its original strength. Aim ahead of a crossing or catch a second group. Night eight ends with the Moon Queen, who turns twice and costs two hearts if unshielded.',
    'The right edge shows the next two arrivals. Orange moths fly fast. From night three, crowned queens fly with extra health. From night five, Bloom takes four petals instead of three but hits harder. A red border warns of an unshielded breach.',
    'Tap Start or press X to begin a night. Gold chevrons warn where the next moth will arrive. Survive eight nights.',
  ],
  controls: {
    up: 'Lane up',
    down: 'Lane down',
    left: 'Refund',
    right: 'Shield',
    a: 'Brighter',
    b: 'Start / bloom / bend',
  },
  hint: '↑ ↓ Pick a lane · Space Brighter · → Shield · ← Refund · X Start / bloom / bend',
  initial: () => ({
    lamps: Array.from({ length: 4 }, () => ({ power: 1, guard: 0, cd: 0, flash: 0 })),
    row: 1,
    night: 0,
    oil: 70,
    hp: 6,
    queue: 0,
    next: 0,
    live: false,
    moths: [],
    clock: 0,
  }),
  result: end,
  valid(v) {
    const s = v as Lines;
    return (
      !!s &&
      validPrints(s) &&
      int(s.night, 8) &&
      (s.petals === undefined || int(s.petals, full(s.night))) &&
      (s.chain === undefined || int(s.chain, 4)) &&
      (s.sweep === undefined ||
        (!!s.sweep &&
          s.live &&
          (s.sweep.bent === undefined || (s.sweep.bent === true && s.sweep.x >= post)) &&
          int(s.sweep.row, 3) &&
          Number.isFinite(s.sweep.x) &&
          s.sweep.x >= 81 &&
          s.sweep.x <= 690 &&
          int(s.sweep.hits, 30) &&
          (s.sweep.power === undefined || (int(s.sweep.power, 4) && s.sweep.power > 0)))) &&
      int(s.row, 3) &&
      int(s.queue, 30) &&
      Array.isArray(s.moths) &&
      s.queue + s.moths.length <= count(8) &&
      int(s.hp, 6) &&
      int(s.oil, 5000) &&
      Number.isFinite(s.clock) &&
      Number.isFinite(s.next) &&
      Array.isArray(s.lamps) &&
      s.lamps.length === 4 &&
      s.lamps.every(
        (l) =>
          l &&
          int(l.power, 4) &&
          l.power > 0 &&
          int(l.guard, 2) &&
          Number.isFinite(l.cd) &&
          (l.aim === undefined || (Number.isFinite(l.aim) && l.aim >= 0 && l.aim <= 680)) &&
          Number.isFinite(l.flash),
      ) &&
      s.moths.every(
        (m) =>
          m &&
          (m.moon === undefined || (m.moon === true && m.royal && !m.swift && s.night === 8)) &&
          (m.turn === undefined ||
            (int(m.turn, 3) &&
              Math.abs(m.turn - m.row) === 1 &&
              (m.swift ? !m.royal : m.royal && s.night >= 4) &&
              m.x > fork(m))) &&
          (m.weave === undefined ||
            (m.turn !== undefined && Number.isFinite(m.weave) && m.weave >= 0 && m.weave <= weaveTime)) &&
          (m.royal === undefined || typeof m.royal === 'boolean') &&
          (m.daze === undefined || (Number.isFinite(m.daze) && m.daze >= 0 && m.daze <= 1.5)) &&
          int(m.row, 3) &&
          Number.isFinite(m.x) &&
          m.x >= 0 &&
          m.x <= 680 &&
          int(m.hp, 500) &&
          int(m.max, 500) &&
          m.max > 0 &&
          m.hp > 0 &&
          m.hp <= m.max &&
          typeof m.swift === 'boolean',
      ) &&
      s.live === ready(s)
    );
  },
  status: (s) => `Night ${coming(s)}/8 · ${s.oil} oil · ${s.hp} ♥`,
  tap(s, x, y) {
    if (end(s) || x < 0 || x >= 660) return;
    if (y >= 70 && y < 475) s.row = Math.min(3, Math.floor((y - 70) / 101));
    else if (y >= 475) act(s, Math.min(3, Math.floor(x / 165)));
  },
  tick(s, { pressed: k }, dt) {
    if (end(s)) return;
    if (k.up || k.down) s.row = (s.row + (k.up ? 3 : 1)) % 4;
    if (k.a) act(s, 0);
    if (k.right) act(s, 1);
    if (k.b) act(s, 2);
    if (k.left) act(s, 3);
    fade(s, dt);
    s.clock += dt;
    if (!s.live) {
      s.lamps.forEach((l) => (l.flash = 0));
      return;
    }
    if (s.queue && (s.next -= dt) <= 0) {
      const royal = queen(s.night, s.queue);
      const swift = dart(s.night, s.queue);
      const moon = finale(s.night, s.queue);
      const max = Math.round((18 + s.night * 8) * (moon ? 2.4 : royal ? 1.45 : swift ? 0.8 : 1));
      s.moths.push({
        row: nextLane(s),
        x: 652,
        hp: max,
        max,
        swift,
        royal,
        turn: landing(s, s.queue),
        ...(moon && { moon }),
      });
      s.queue--;
      s.next = 1.1 - s.night * 0.07;
    }
    if (s.sweep) {
      const w = s.sweep;
      const start = w.x;
      w.x += 510 * dt;
      for (const m of s.moths) {
        // Include the distance a swift moth can travel in the previous frame.
        if (m.row !== w.row || m.x < start - 86 * dt || m.x > w.x || m.daze) continue;
        m.hp -= 24 + 9 * (w.power ?? s.lamps[w.row].power) + (s.night >= 5 ? 12 : 0);
        m.daze = 1.5;
        w.hits = Math.min(count(8), w.hits + 1);
        splash(s, m.x, 120 + m.row * 101, 3);
      }
      if (w.x >= 680) delete s.sweep;
    }
    s.lamps.forEach((l, i) => {
      l.flash = Math.max(0, l.flash - dt);
      if ((l.cd -= dt) > 0) return;
      const m = s.moths.filter((m) => m.hp > 0 && m.row === i).sort((a, b) => a.x - b.x)[0];
      if (!m) return;
      const damage = [0, 9, 13, 17, 22][l.power];
      m.hp -= veiled(m) ? Math.ceil(damage / 2) : damage;
      l.cd = i === s.row ? 0.34 : 0.91;
      l.flash = 0.15;
      l.aim = m.x;
    });
    s.moths = s.moths.filter((m) => {
      if (m.hp > 0) fly(s, m, dt);
      if (m.hp <= 0) {
        splash(s, m.x, 120 + 101 * m.row, 0);
        if (m.row === s.row) {
          const relay = s.chain && s.chain !== s.row + 1;
          s.petals = Math.min(full(s.night), petals(s) + (relay ? 2 : 1));
          s.chain = s.row + 1;
        }
        s.oil += 2;
        return false;
      }
      if (m.x >= 83) return true;
      const l = s.lamps[m.row];
      splash(s, 87, 120 + 101 * m.row, l.guard ? 1 : 2);
      if (l.guard) l.guard--;
      else s.hp = Math.max(0, s.hp - (m.moon ? 2 : 1));
      return false;
    });
    if (!ready(s)) {
      delete s.sweep;
      s.live = false;
      s.oil += 10;
    }
  },
  surround: { key: () => 0, paint: (c, _, v) => lampside(c, v) },
  paint(c, s) {
    const box = (x: number, y: number, w: number, h: number, color: string | CanvasGradient, r = 0) => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
    };
    const oval = (x: number, y: number, w: number, h: number, color: string, a = 0) => {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, w, h, a, 0, 7);
      c.fill();
    };
    const word = (x: number, y: number, label: string, color = '#fff6da', size = 21) => {
      c.fillStyle = color;
      c.font = `bold ${size}px system-ui`;
      c.textAlign = 'center';
      c.fillText(label, x, y, y === 37 ? 436 : 180);
    };
    const { path, wash, beam, star, stroke } = inks(c);
    const still = quiet();
    const moon = s.moths.find((m) => m.moon);
    const ratio = c.canvas?.width / 1320 || 1;
    const { labels, details, charged, bend, powered } = strip(s);
    box(0, 0, 660, 570, '#161e34');
    box(0, 0, 660, 86, wash(0, 82, '#122544', '#503d69', '#f6a47e'));
    for (let i = 0; i < 54; i++) star((i * 137) % 660, (i * 37) % 66, 1 + (i % 4), '#ffe3ab');
    beam(567, 43, 75, '#ffaf5780');
    oval(567, 43, 28, 28, '#ffe7a6');
    oval(577, 34, 24, 24, '#493c62');
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 15; i++) {
        const x = i * 52 - 30 + j * 25,
          y = 51 + Math.sin(i * 8 + j * 16) * 16 + j * 14;
        path(j ? '#1d2945' : '#414567', [x - 84, 79, x - 17, y + 10, x, y, x + 20, y + 8, x + 73, 80]);
      }
    c.save();
    c.translate(330,0);c.scale(1/ratio,1);c.translate(-313,0);
    box(84, 8, 458, 43, '#19223bda', 22);
    if (!moon)
      word(
        313,
        37,
        s.live
          ? `${s.moths.length + s.queue} left  ·  ${flight(s)}  ·  ${s.sweep ? s.sweep.hits + (s.sweep.hits === 1 ? ' hit' : ' hits') : charged ? 'Bloom ready' : `Bloom ${petals(s)}/${full(s.night)}`}`
          : sign(s),
      );
    c.restore();
    for (const x of [10, 633]) {
      stroke('#182033', 5, x, 73, x, 14);
      stroke('#182033', 4, x - 7, 22, x + 21, 22);
      box(x + 4, 25, 11, 18, '#ff9661', 4);
      beam(x + 9, 32, 16, '#ffcf577a');
    }
    s.lamps.forEach((l, i) => {
      const y = 120 + i * 101,
        active = s.row === i;
      const danger = !l.guard && s.moths.some((m) => m.row === i && m.x < (m.swift ? 262 : 202));
      box(6, y - 47, 648, 96, danger ? '#fa6158' : active ? '#eab35d' : '#121b32', 13);
      box(
        9,
        y - 44,
        642,
        90,
        active
          ? wash(y - 44, 90, '#11555a', '#218579', '#1d4c54')
          : wash(y - 44, 90, '#192643', '#393e69', '#22345a'),
        11,
      );
      for (let j = 0; j < 45; j++) {
        const x = 104 + ((j * 157 + i * 49) % 542),
          deep = y + 35 - ((j * 31 + i) % 11);
        const base = active ? '#17414d' : '#171f40';
        path(base, [x - 10, y + 42, x - 3, deep, x + 3, deep - 13 - (j % 7), x + 5, deep, x + 11, y + 42]);
        oval(x - 4, deep, 4, 11, active ? '#48a394' : '#45618a', -0.82);
        oval(x + 4, deep + 3, 4, 9, active ? '#367b70' : '#374666', 0.89);
        if (j % 3 === 0) {
          const col = ['#f88e7b', '#c2a3e6', '#ffd47d'][(i + j / 3) % 3];
          for (let k = 0; k < 5; k++)
            oval(x + Math.cos(k * 1.26) * 4, deep - 9 + Math.sin(k * 1.26) * 4, 3, 3, col);
          oval(x, deep - 9, 2, 2, '#ffe4a3');
        }
        if (j % 2 === 0)
          star(x, y - 34 + ((j * 37 + i) % 57), still ? 2 : 1.8 + Math.sin(s.clock + j), '#ffecb7ac');
      }
      path('#121e37', [post - 12, y + 40, post, y + 24, post + 12, y + 40]);
      star(post, y + 35, 7, '#ffe391');
      box(15, y + 40, 628, 4, '#111d33', 2);
      if (active) {
        const g = c.createLinearGradient(56, 0, 626, 0);
        g.addColorStop(0, '#fff49950');
        g.addColorStop(1, '#ffe85900');
        box(56, y - 20, 568, 40, g);
      }
      if (danger) {
        box(16, y - 39, 186, 77, '#ff413b32', 14);
        box(134, y - 40, 36, 30, '#ad323c', 10);
        word(152, y - 16, '!', '#fff7c8', 26);
      }
      // Layered, backlit festival awning with hanging glass beads.
      for (let j = 0; j < 8; j++) {
        const a = 119 + j * 65;
        path(active ? '#074447' : '#211d40', [
          a,
          y - 43,
          a + 65,
          y - 43,
          a + 53,
          y - 33,
          a + 32,
          y - 30,
          a + 14,
          y - 33,
        ]);
        stroke(
          active ? '#f9db8aa6' : '#cca7e493',
          1.6,
          a,
          y - 42,
          a + 15,
          y - 35,
          a + 32,
          y - 33,
          a + 50,
          y - 35,
          a + 65,
          y - 42,
        );
        stroke('#161c38', 2, a + 32, y - 31, a + 32, y - 24);
        oval(a + 32, y - 24, 3, 4, active ? '#fff29a' : '#e798c1');
      }
      const w = s.sweep;
      if (w && w.row === i) {
        stroke('#ffbc7077', 48, 70, y, w.x, y);
        stroke('#fff5ab', 5, 70, y, w.x, y);
        for (let k = 0; k < 13; k++) star(w.x - 14 * k, y + Math.sin(k * 8) * 18, 9 - k * 0.5, '#fff1ba');
        beam(w.x, y, 70, '#ffd564cc');
        for (let n = 0; n < 8; n++) {
          const a = (n * Math.PI) / 4;
          oval(w.x + Math.cos(a) * 22, y + Math.sin(a) * 22, 18, 8, n % 2 ? '#ff89ab' : '#fffadc', a);
        }
        star(w.x, y, 24, '#ffde45');
      }
      // Lock the flash to the actual hit, including a kill. Never jump to the next moth.
      if (l.flash && l.aim !== undefined) {
        const ty = y + (still ? 0 : Math.sin(s.clock * 4 + l.aim / 22) * 9);
        glow(c, l.aim, y, ty, l.power, l.flash / 0.15, still);
      }
      c.save(); c.translate(63,0); c.scale(1/ratio,1); c.translate(-63,0);
      beam(63, y, active ? 74 : 54, active ? '#ffde62ba' : '#fe955860');
      path('#141c36', [
        58,
        y - 41,
        69,
        y - 41,
        91,
        y - 29,
        99,
        y - 27,
        86,
        y - 21,
        39,
        y - 21,
        28,
        y - 27,
        36,
        y - 29,
      ]);
      stroke('#f7b550', 3, 31, y - 28, 46, y - 30, 63, y - 40, 80, y - 30, 96, y - 28);
      box(36, y - 24, 55, 48, wash(y - 23, 45, '#bd413d', '#fa7652', '#bc3932'), 15);
      for (let n = -2; n <= 2; n++) oval(63 + n * 8, y, 8, 23, active ? '#ffc043' : '#ff9153');
      oval(63, y, 18, 23, active ? '#ffef9b' : '#ffc272');
      word(63, y + 8, String(l.power), '#692a2c', 24);
      // The oil glass drains between shots. Its tick shows when the wick can fire again.
      box(42, y + 20, 42, 7, '#192034', 3);
      box(43, y + 21, 40 * Math.max(0, Math.min(1, 1 - l.cd / (active ? 0.34 : 0.91))), 5, '#fff39e', 2);
      box(55, y + 26, 16, 4, '#ffbb44', 2);
      for (let j = -1; j < 2; j++) box(62 + j * 4, y + 30, 2, 10, '#ef6551');
      for (let j = 0; j < l.guard; j++) {
        const x = 104 + j * 11;
        stroke('#8ceff6', 5, x, y - 28, x + 5, y, x, y + 28);
        star(x + 5, y, 9, '#ebffff');
      }
      c.restore();
      const weaving = s.moths.some((m) => m.turn === i);
      if (s.live && charged && !s.sweep && active && !weaving) {
        for (let z = 0; z < 3; z++) {
          const a = 150 + z * 17;
          path('#ffeb9a', [a, y + 22, a + 12, y + 28, a, y + 34, a + 4, y + 28]);
        }
      }
      if (!s.live || weaving) {
        box(116, y + 13, 80, 26, '#11213b', 11);
        word(
          156,
          y + 32,
          weaving ? (active ? 'Hold' : 'Net!') : `Lane ${i + 1}`,
          weaving ? '#95fcff' : '#fff8cf',
          17,
        );
      }
      if (s.queue > 1 && i === nextLane(s, s.queue - 1)) {
        box(577, y - 40, 66, 31, '#1a203d', 10);
        word(610, y - 18, '2nd', '#b4e8fc', 19);
      }
    });
    // Lay cords behind the pieces. A moth may be flying over another fork.
    for (const m of s.moths) if (m.turn !== undefined) bridge(c, m);
    if (bend && s.sweep) {
      const { x, row } = s.sweep;
      const y = 120 + 101 * row,
        to = 120 + 101 * s.row;
      stroke('#25183a', 7, x, y, x, to);
      stroke('#ffe99d', 3, x, y, x, to);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        oval(x + Math.cos(a) * 16, to + Math.sin(a) * 16, 14, 6, '#fff6aa9e', a);
      }
      star(x, to, 18, '#fffac3');
    }
    const pieces = press(c);
    for (const m of s.moths) {
      const y = m.row * 101 + 119;
      const resting = still || m.daze;
      const bob = resting ? 0 : Math.sin(s.clock * 4 + m.x / 22) * (m.royal ? 3 : 6);
      const flutter = resting ? 0 : Math.sin(s.clock * (m.swift ? 28 : 19) + m.row * 2 + m.x / 48);
      c.save();
      c.translate(m.x, y);
      c.scale(1 / ratio, 1);
      c.lineJoin = c.lineCap = 'round';
      c.save();
      c.translate(0, bob);
      beam(0, 0, m.royal ? 54 : 35, m.moon ? '#79fcff98' : m.royal ? '#ffcb7966' : '#c290ff59');
      moth(pieces, m, flutter);
      c.restore();
      pieces.meter(m.royal ? -44 : -39, m.moon ? 56 : m.royal ? 44 : 34, m.hp / m.max, m.moon ? '#94fff6' : '#ffd56c');
      c.restore();
    }
    sparks(c, s);
    if (s.queue) {
      const y = 120 + 101 * nextLane(s);
      box(578, y - 15, 70, 34, '#311d3b', 10);
      word(613, y + 8, nameOf(s.night, s.queue), '#ffe394', 18);
      box(583, y + 13, 60 * Math.max(0, Math.min(1, 1 - s.next)), 4, '#ffe485');
    }
    if (s.queue) {
      const to = landing(s, s.queue);
      if (to !== undefined) {
        const y = 120 + 101 * to;
        box(553, y + 12, 88, 29, '#18213e', 12);
        word(597, y + 33, '↳ Turn', '#9bf9ff', 18);
      }
    }
    if (moon) {
      c.save();
      c.translate(330, 0);
      c.scale(1 / ratio, 1);
      c.translate(-313, 0);
      const x = 84;
      box(x, 7, 458, 44, '#121631', 20);
      box(x + 22, 43, 414, 4, '#42304c', 2);
      box(x + 22, 43, (414 * moon.hp) / moon.max, 4, '#94fff6', 2);
      word(
        313,
        37,
        `Moon Queen · ${moon.hp} HP · ${moon.turn !== undefined ? 'Net lane ' + (moon.turn + 1) : 'Last stand'}`,
        '#ffefac',
        20,
      );
      c.restore();
    }
    if (c.canvas?.height === 950) return;
    labels.forEach((label, i) => {
      const x = 7 + i * 164;
      box(x, 486, 153, 79, '#8a533c', 14);
      box(
        x,
        483,
        153,
        78,
        i === 2 ? wash(483, 78, '#ffb857', '#ea7853') : wash(483, 78, '#fff0bb', '#ebc87c'),
        14,
      );
      if (i === 2 && s.live) {
        box(x, 483, 153, 78, powered ? '#ffe486' : '#4e4068', 14);
        for (let j = 0; j < full(s.night); j++) {
          const a = x + 76 + (j - (full(s.night) - 1) / 2) * 24;
          oval(a, 486, 10, 6, j < petals(s) ? '#fff4bd' : '#2c2353', -0.44);
        }
      }
      word(x + 76, 515, label, i === 2 && s.live && !powered ? '#fff6da' : '#243241');
      word(
        x + 76,
        543,
        details[i],
        i === 2 && s.live && !powered ? '#fff6da' : '#493b37',
        18,
      );
    });
  },
};

// Lamplight, not a ray: it opens out from the lantern, pools around the moth and carries a few
// motes of dust with it. A brighter wick throws a wider light. `lit` runs from 1 down to 0.
function glow(c: CanvasRenderingContext2D, x: number, y: number, ty: number, power: number, lit: number, still: boolean) {
  const { path, beam, star } = inks(c);
  const from = 74,
    wide = 17 + 3 * power;
  c.save();
  c.globalAlpha *= Math.min(1, lit * 1.8);
  // Added to the night rather than laid over it, so it warms the garden instead of dulling it.
  c.globalCompositeOperation = 'screen';
  for (const [k, ink] of [[1, '#ff9a2e52'], [0.68, '#ffb23c5c'], [0.36, '#ffd76a70']] as const) {
    const r = wide * k;
    path(ink, [from, y - 9 * k, x, ty - r, x + r * 0.7, ty - r * 0.6, x + r, ty, x + r * 0.7, ty + r * 0.6, x, ty + r, from, y + 9 * k]);
  }
  beam(x, ty, wide * 1.9, '#ffc65ce0');
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 6; i++) {
    const t = (i * 0.17 + 0.08 + (still ? 0 : (1 - lit) * 0.16)) % 1,
      off = Math.sin(i * 2.4 + x) * (6 + (wide - 8) * t);
    star(from + (x - from) * t, y + (ty - y) * t + off, 3 + (i % 3) * 1.6, '#fff3bd');
  }
  star(x, ty, 15 + power, '#fff48d');
  c.restore();
}

// Enamel bridge over the garden wall. A red cord is the uncaught route; the
// destination flower fills from its centre, so timing is readable without motion.
function bridge(c: CanvasRenderingContext2D, m: Moth) {
  const { stroke, path, beam, star } = inks(c);
  const x = fork(m),
    y = 120 + m.row * 101,
    dir = m.turn! - m.row;
  const fill = (m.weave ?? 0) / weaveTime;
  const ink = fill === 1 ? '#ffde79' : '#89fff6';
  c.save();
  c.translate(x, y);
  c.scale(1, dir);
  c.lineJoin = c.lineCap = 'round';
  stroke('#170f32bf', 10, m.x - x, 0, 0, 0, -23, 40, -23, 72, -42, 101);
  stroke('#ff9674', 3, m.x - x, 0, 0, 0, -23, 40, -23, 72, -42, 101);
  for (const h of [22, 55]) {
    const u = h === 22 ? -13 : -23;
    path('#24183a', [u - 12, h - 4, u, h + 11, u + 12, h - 4, u, h]);
    stroke('#fff6c6', 3, u - 7, h - 3, u, h + 5, u + 7, h - 3);
  }
  c.translate(-42, 101);
  beam(0, 0, 48, ink + '8a');
  for (let i = 0; i < 8; i++) {
    c.rotate(Math.PI / 4);
    path('#151a3a', [0, -31, 10, -16, 0, -6, -10, -16]);
    path(ink, [0, -27, 7, -16, 0, -10, -7, -16]);
    path('#135370', [0, -25, 0, -14, -5, -16]);
  }
  c.beginPath();
  c.arc(0, 0, 17, 0, 7);
  c.fillStyle = '#131833';
  c.fill();
  if (fill) {
    c.beginPath();
    c.arc(0, 0, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fill);
    c.lineWidth = 5;
    c.strokeStyle = ink;
    c.stroke();
  }
  if (fill === 1) star(0, 0, 14, '#fff5ab');
  else {
    stroke(ink, 3, 0, -8, 0, 8, -6, 2);
    stroke(ink, 3, 0, 8, 6, 2);
  }
  c.restore();
}

// Swallowtails with paired moon eyes. Each queen has an individual brocade train.
// The head always leads the flight to the left. The four species are cut from
// different wing outlines, so speed and royalty still read with the wings still.
function moth(p: Press, m: Moth, flutter: number) {
  const { c, cut, spot, dazed } = p;
  const queen = !!m.royal;
  if (veiled(m)) {
    c.save();
    c.translate(m.moon ? -48 : -41, 0);
    cut('M14 -24Q-9 0 14 24', '', 8);
    cut('M14 -24Q-9 0 14 24', '', 4, '#7efff5');
    cut('M2 -11L9 0L2 11L-5 0Z', paper, 2, '#2783a1');
    c.restore();
  }
  if (m.swift) cut('M20 -6L46 -4L21 -2ZM20 1L53 3L19 5Z', '#ffae62');
  c.save();
  if (m.moon) c.scale(1.2, 1.05);
  // Banded abdomen and streamers clear the fork indicator, even on the last lane.
  cut('M-10 -5Q4 -10 25 0Q5 11 -10 5Z', queen ? gold : '#f28168', 3);
  cut('M4 -5L6 5M11 -4L13 4', '', 3.5);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(1, side);
    c.save();
    c.scale(1, 0.94 + 0.18 * flutter);
    if (queen) {
      const edge = m.moon ? '#8dfff2' : '#ffca4c';
      const field = m.moon ? '#167b98' : '#b12e57';
      cut('M-12 5L-5 23L8 31L11 23Q20 24 22 15L38 24L30 7L10 1Z', edge, 2.8);
      cut('M-9 6L-3 20L6 26L9 18L17 19L21 11L32 18L27 9L8 4Z', field);
      cut('M9 3L20 12L29 12L38 4L30 4L24 1Z', edge, 2);
      spot(3, 15, 8, key, 1.8, paper);
      if (m.moon) cut('M5 9A6 6 0 1 0 8 18Q0 18 5 9Z', paper);
      else cut('M2 9L8 15L3 21L-2 15Z', gold);
      spot(15, 13, 2.5, paper);
    } else if (m.swift) {
      cut('M-14 4L-3 15L31 22L17 9L27 9L11 2Z', '#f35529', 2.6);
      cut('M-7 6L-1 13L23 18L12 10L16 7Z', '#ffab2d');
      cut('M-4 6L3 12L14 15L7 8Z', paper);
      cut('M9 6L18 16L23 17L13 7Z');
    } else {
      cut('M-13 5Q-16 26 3 23L7 18Q21 24 22 10L16 4L0 2Z', '#ca9aff', 2.7);
      cut('M-10 7Q-11 20 1 20L8 12L14 17L19 11L8 6Z', '#8852b4');
      spot(-2, 13, 5.5, key, 1.6, '#ffe8b7');
      spot(-3, 14, 2.5, '#fff6c9');
      cut('M7 6L13 14L16 9Z', '#ffb4c8');
    }
    c.restore();
    cut('M-17 4Q-28 6 -27 14', '', 2, queen ? gold : paper);
    spot(-27, 14, 2.3, queen ? gold : paper);
    c.restore();
  }
  cut('M-16 -5L-9 -10L-5 -6L1 -8L-2 0L1 8L-5 6L-9 10L-16 5Z', queen ? gold : paper, 2.4);
  spot(-14, 0, 9, '#412449', 2.6);
  for (const side of [-1, 1]) {
    spot(-16, side * 4, 3.8, '#ffef92');
    spot(-17.4, side * 4, 1.9, key);
  }
  if (queen) {
    cut('M-21 -8L-26 -19L-18 -16L-14 -24L-9 -16L-3 -20L-7 -8Z', gold, 2.4);
    spot(-14, -13, 3.1, m.moon ? '#247bb1' : '#ac1744');
  }
  c.restore();
  if (m.daze) dazed(queen ? 36 : 25);
}
