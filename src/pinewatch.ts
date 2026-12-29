import { passes } from './yonder';
import { gold, key, paper, press, type Press } from './enemy-prints';
import type { Cabinet } from './contract';
import type { FieldOrders, Site, SiteChoice } from './field-orders';
import { fade, quiet, sparks, splash, validPrints, type Prints } from './defense-ink';
type Point = [number, number];
type Tower = { order?: number; kind: number; level: number; cd: number; aim: Point };
type Creep = {
  rush?: number;
  marked?: number;
  ice?: number;
  d: number;
  hp: number;
  max: number;
  speed: number;
  slow: number;
  kind: number;
};
type Watch = Prints & {
  // Optional in pre-power saves. Missing means the wave's allowance is unspent.
  signals?: number;
  call?: { site: number; age: number };

  wave: number;
  gold: number;
  lives: number;
  selected: number;
  choice: number;
  left: number;
  clock: number;
  live: boolean;
  towers: (Tower | null)[];
  enemies: Creep[];
  time: number;
};
const road: Point[] = [
  [-10, 107],
  [174, 107],
  [174, 251],
  [69, 251],
  [69, 436],
  [301, 436],
  [301, 113],
  [483, 113],
  [483, 268],
  [413, 268],
  [413, 433],
  [601, 433],
  [601, 189],
];
const pads: Point[] = [
  [97, 176],
  [236, 154],
  [223, 323],
  [141, 373],
  [371, 193],
  [542, 190],
  [354, 369],
  [506, 351],
];
const tools = [
  { name: 'Archer', cost: 50, color: '#f8cb61', range: 145, reload: 0.47, hit: 12 },
  { name: 'Frost', cost: 65, color: '#70e2eb', range: 132, reload: 0.82, hit: 11 },
  { name: 'Ember', cost: 90, color: '#ff865b', range: 148, reload: 1.32, hit: 24 },
];
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lengths = road.slice(1).map((p, i) => gap(p, road[i]));
const distance = lengths.reduce((a, b) => a + b);
function loc(d: number): Point {
  for (let i = 0; i < lengths.length; i++) {
    const len = lengths[i];
    if (d <= len) {
      const [x, y] = road[i];
      return [x + ((road[i + 1][0] - x) * d) / len, y + ((road[i + 1][1] - y) * d) / len];
    }
    d -= len;
  }
  return road[road.length - 1];
}
const cost = (s: Watch) => {
  const t = s.towers[s.selected];
  return t ? t.level * 45 : tools[s.choice].cost;
};
function build(s: Watch) {
  const t = s.towers[s.selected];
  if (t?.level === 3 || s.gold < cost(s)) return;
  s.gold -= cost(s);
  if (t) t.level++;
  else s.towers[s.selected] = { kind: s.choice, level: 1, cd: 0, aim: [0, 0] };
}
const stock = (wave: number) => (wave >= 7 ? 3 : wave >= 4 ? 2 : 1);
const shots = (s: Watch) => s.signals ?? stock(s.wave);
const rangeOf = (t: Tower) => tools[t.kind].range + 10 * (t.level - 1);
// The first card keeps old saves and old upgrade paths exactly on the front target.
const orders = ['Vanguard', 'Hunter', 'Volley'];
const jobs = ['Hit the leader', 'Chill / mark +50%', '2 × 70%'];
function order(s: Watch, dir: number, card?: number) {
  const t = s.towers[s.selected];
  if (!t || t.level < 2) s.choice = card ?? (s.choice + dir) % 3;
  else t.order = card ?? ((t.order ?? 0) + dir) % 3;
}
const skills = ['Mark', 'Freeze', 'Erupt'];
function targets(s: Watch, t: Tower, site: number) {
  const foes = s.enemies.filter((e) => gap(loc(e.d), pads[site]) <= rangeOf(t));
  if (t.kind !== 0) return foes;
  // The longbow hunts kings and armored beetles before the smaller runners.
  return foes.sort((a, b) => b.max - a.max || b.d - a.d).slice(0, 1);
}
function aimAt(s: Watch, t: Tower, i: number, positions: Point[]) {
  const ids: number[] = [];
  s.enemies.forEach((e, j) => {
    if (e.hp > 0 && gap(positions[j], pads[i]) <= rangeOf(t)) ids.push(j);
  });
  ids.sort((a, b) => {
    const x = s.enemies[a],
      y = s.enemies[b];
    return (t.order === 1 ? y.max - x.max : 0) || y.d - x.d;
  });
  return ids.slice(0, t.order === 2 ? 2 : 1);
}
function signal(s: Watch) {
  const t = s.towers[s.selected];
  if (!t || !shots(s)) return;
  const inReach = targets(s, t, s.selected);
  if (!inReach.length) return;
  s.signals = shots(s) - 1;
  s.call = { site: s.selected, age: 0 };
  for (const e of inReach) {
    if (t.kind === 0) {
      e.marked = 6;
      e.hp -= 50 * t.level;
    }
    if (t.kind === 1) {
      e.ice = 2 + t.level * 0.5;
      e.slow = 5;
    }
    if (t.kind === 2) e.hp -= (e.slow > 0 ? 96 : 48) * t.level;
    if (e.marked || e.ice) delete e.rush;
    splash(s, ...loc(e.d), t.kind);
  }
  collect(s);
}
function collect(s: Watch) {
  s.enemies = s.enemies.filter((e) => {
    if (e.hp > 0) return true;
    s.gold += 4;
    splash(s, ...loc(e.d), 0);
    return false;
  });
  if (!s.left && !s.enemies.length) {
    s.live = false;
    s.gold += 24;
  }
}
function launch(s: Watch) {
  if (s.live) return signal(s);
  if (s.wave >= 10 || !s.towers.some(Boolean)) return;
  s.wave++;
  s.signals = stock(s.wave);
  delete s.call;
  s.live = true;
  s.clock = 0;
  s.left = 5 + s.wave * 2;
}
// Both crowns use the same armor, targeting and speed. Only the king ends the run on escape.
const crown = (wave: number) => (wave === 6 ? 'Prince' : wave === 10 ? 'King' : null);
// A crown rallies at the bridge and again beyond the high switchback. Use the
// crossing itself as the event so that loading midway never repeats a charge.
const horns = [818, 1620];
function ward(s: Watch, d: number) {
  const point = loc(d);
  return s.towers.some((t, i) => t?.kind === 1 && gap(point, pads[i]) <= rangeOf(t));
}
function march(s: Watch, e: Creep, dt: number) {
  if (e.ice || e.marked) delete e.rush;
  const before = e.d;
  if (!e.ice) e.d += dt * e.speed * (e.rush ? 1.8 : e.slow > 0 ? 0.55 : 1);
  if (e.rush && (e.rush -= dt) <= 0) delete e.rush;
  if (e.kind !== 3 || e.ice || e.marked || e.slow > 0) return;
  const crossing = horns.find((h) => before <= h && e.d > h);
  if (crossing !== undefined) {
    // The Frost aura protects a crossing even if its bolt is busy elsewhere.
    if (ward(s, crossing)) {
      splash(s, ...loc(e.d), 1);
      return;
    }
    e.rush = 2;
  }
}
function incoming(s: Watch) {
  const boss = s.left === 1 && crown(s.wave);
  const fast = s.wave >= 2 && s.left % 3 === 0;
  const tank = s.wave >= 4 && s.left % 4 === 0;
  const max = boss
    ? boss === 'Prince'
      ? 1350
      : 2050
    : Math.round((32 + s.wave * s.wave * 2.2) * (tank ? 1.85 : fast ? 0.72 : 1));
  return {
    d: 0,
    hp: max,
    max,
    kind: boss ? 3 : tank ? 2 : fast ? 1 : 0,
    speed: boss ? 43 : tank ? 47 : fast ? 108 : 66,
    slow: 0,
  };
}
function spawn(s: Watch) {
  s.enemies.push(incoming(s));
  s.left--;
  s.clock = 1.08 - s.wave * 0.065;
}
const end = (s: Watch) =>
  s.lives <= 0
    ? 'The pass fell · Wave ' + s.wave
    : !s.live && s.wave === 10
      ? 'Mountain pass defended!'
      : null;
const natural = (n: number, cap: number) => Number.isInteger(n) && n >= 0 && n <= cap;
const finite = (n: number) => Number.isFinite(n) && n >= 0 && n < 1e7;
function castTargets(s: Watch, t: Tower | null) {
  return s.live && t && shots(s) ? targets(s, t, s.selected) : [];
}
function strip(s: Watch, tower: Tower | null, count: number) {
  const max = tower?.level === 3;
  const buildable = !max && s.gold >= cost(s);
  const ready = s.live ? count > 0 : !end(s) && s.towers.some(Boolean);
  let wave = ready ? `Send wave ${s.wave + 1}` : 'Build a tower first';
  if (end(s)) wave = 'Game over';
  else if (s.live) {
    if (!shots(s)) wave = 'Signals spent';
    else if (!tower) wave = 'Pick a tower';
    else wave = `${skills[tower.kind]} · ${count ? `Cast on ${count}` : 'No target'}`;
  }
  return { max, buildable, ready, wave };
}
export function watchOrders(s: Watch): FieldOrders {
  const tower = s.towers[s.selected];
  const tactics = tower && tower.level > 1;
  const count = castTargets(s, tower).length;
  const { max, buildable, ready, wave } = strip(s, tower, count);
  const detail = tower ? `${tools[tower.kind].name} Lv ${tower.level}` : 'Choose a tower';
  const site = `Site ${s.selected + 1} · ${detail}`;
  const title = s.live ? `${site} · ${shots(s)} signal${shots(s) === 1 ? '' : 's'}` : site;
  const cards = tools.map((tool, i) => ({
    x: 107 + 214 * i,
    y: 540,
    label: tactics ? `${orders[i]} · ${jobs[i]}` : `${tool.name} ${tower ? skills[i] : tool.cost}`,
    // A level-one tower still lets you pick the next build, not change its kind.
    selected: (tactics ? tower.order ?? 0 : s.choice) === i,
  }));
  const verb = tower?.level === 1 ? 'Lv 2 + orders' : tower ? 'Upgrade' : 'Build';
  const build = max ? 'Max level' : `${verb} ${cost(s)} gold`;
  const launch = !s.live && !ready && !end(s) ? 'Build first' : wave;
  return {
    title,
    actions: [
      ...cards,
      { label: build, x: 160, y: 605, disabled: !buildable },
      { label: launch, x: 480, y: 605, disabled: !ready },
    ],
  };
}
export function watchSite(s: Watch): Site {
  const {title,actions}=watchOrders(s);
  const center=pads[s.selected], tower=s.towers[s.selected];
  const choices: SiteChoice[]=[];
  if(!tower) tools.forEach((tool,i)=>choices.push({name:tool.name,price:String(tool.cost),disabled:s.gold<tool.cost,taps:[[actions[i].x,540],[160,605]]}));
  else {
    if(tower.level<3)choices.push({name:'Upgrade',price:String(cost(s)),disabled:actions[3].disabled,taps:[[160,605]]});
    if(tower.level>1) orders.forEach((name,i)=>choices.push({name,price:'',detail:jobs[i],selected:actions[i].selected,taps:[[actions[i].x,540]]}));
    if(s.live) choices.push({name:skills[tower.kind],price:`${shots(s)} left`,disabled:actions[4].disabled,taps:[[480,605]]});
  }
  return {center,title,choices};
}

export const pinewatch: Cabinet<Watch> = {
  id: 'pinewatch',
  name: 'Pinewatch',
  modes: ['solo'],
  minutes: '5–10 min',
  width: 640,
  height: 640,
  blurb: 'Build a line of towers and defend a mountain pass for ten waves.',
  pitch:
    'Defend the pass against ten waves of stone beetles with three kinds of towers. Split volleys across runners or hunt the king and stop his charge at the bridge.',
  rules: [
    'Tap a numbered clearing, choose an Archer, Frost or Ember tower, then tap Build. You start with 150 gold. A good first spot covers several turns of the trail.',
    'Start each wave with Send wave. Archers hit quickly, frost slows enemies and ember blasts a group. Tap a built tower to upgrade it twice. You can build during a wave.',
    'At level two, tap an order card or use Up and Down to change tactics for free. Vanguard shoots the leader. Hunter aims for the toughest shell and hits chilled or marked targets 50% harder. Volley splits fire between the two leaders at 70% each. Frost chills both; Ember makes two blasts.',
    'At each red horn the prince and king charge for two seconds. Mark or Freeze before crossing to prevent the rush, or during it to stop it. Cover a horn with a Frost ring to turn its flag blue and prevent the charge. Frost hits also break it.',
    'During a wave, select a built tower and press X or tap the red button. The ring shows its reach. Spend one signal to Mark the strongest target for double damage for six seconds, Freeze every target in range, or Erupt for area damage. Erupt hits twice as hard against chilled beetles.',
    'Your towers share one signal each wave, two from wave four and three from wave seven. Upgrade a tower to strengthen its power. Orange runners resist Ember, horned beetles resist arrows and the king resists both. Frost or Mark removes these resistances. Watch the sky for the next beetles.',
    'Earn gold from defeated enemies and after each wave. The prince closes wave six. Like the king, he resists arrows and Ember. Build Frost beside your attackers or save signals to Mark him with an Archer. His escape costs one heart like any other beetle. If the king escapes on wave ten, you lose every heart.',
    'Keyboard: left/right select a clearing, up/down choose a tower or order. Space builds or upgrades and X sends the next wave. P pauses.',
  ],
  controls: {
    left: 'Previous',
    right: 'Next',
    up: 'Type / order up',
    down: 'Type / order down',
    a: 'Build',
    b: 'Wave / cast',
  },
  hint: '← → Site · ↑ ↓ Type / order · Space Build · X Wave / cast at selected tower',
  initial: () => ({
    wave: 0,
    lives: 8,
    gold: 150,
    selected: 2,
    choice: 0,
    left: 0,
    clock: 0,
    live: false,
    towers: pads.map(() => null),
    enemies: [],
    time: 0,
  }),
  valid(x) {
    const s = x as Watch;
    return (
      !!s &&
      validPrints(s) &&
      natural(s.wave, 10) &&
      (s.signals === undefined || natural(s.signals, stock(s.wave))) &&
      (s.call === undefined ||
        (!!s.call &&
          natural(s.call.site, 7) &&
          finite(s.call.age) &&
          s.call.age <= 0.8 &&
          !!s.towers?.[s.call.site])) &&
      natural(s.lives, 8) &&
      natural(s.gold, 10000) &&
      natural(s.selected, 7) &&
      natural(s.choice, 2) &&
      natural(s.left, 25) &&
      finite(s.time) &&
      Number.isFinite(s.clock) &&
      typeof s.live === 'boolean' &&
      Array.isArray(s.towers) &&
      s.towers.length === 8 &&
      s.towers.every(
        (t) =>
          t === null ||
          (t &&
            (t.order === undefined || (t.level >= 2 && natural(t.order, 2))) &&
            natural(t.kind, 2) &&
            natural(t.level, 3) &&
            t.level > 0 &&
            Number.isFinite(t.cd) &&
            Array.isArray(t.aim) &&
            t.aim.length === 2 &&
            t.aim.every(Number.isFinite)),
      ) &&
      Array.isArray(s.enemies) &&
      s.enemies.length <= 25 &&
      s.enemies.every(
        (e) =>
          e &&
          (e.rush === undefined ||
            (e.kind === 3 &&
              !!crown(s.wave) &&
              e.slow <= 0 &&
              finite(e.rush) &&
              e.rush > 0 &&
              e.rush <= 2 &&
              !e.ice &&
              !e.marked)) &&
          (e.marked === undefined || (finite(e.marked) && e.marked <= 6)) &&
          (e.ice === undefined || (finite(e.ice) && e.ice <= 3.5)) &&
          natural(e.kind, 3) &&
          finite(e.d) &&
          e.d < distance &&
          finite(e.hp) &&
          finite(e.max) &&
          e.max > 0 &&
          e.hp > 0 &&
          e.hp <= e.max &&
          finite(e.speed) &&
          e.speed > 0 &&
          Number.isFinite(e.slow),
      ) &&
      s.live === !!(s.left || s.enemies.length)
    );
  },
  status: (s) => `Wave ${s.wave}/10   ·   ${s.gold} gold   ·   ${s.lives} ♥`,
  result: end,
  tap(s, x, y) {
    if (end(s) || x < 0 || x >= 640) return;
    const i = pads.findIndex((p) => gap(p, [x, y]) < 39);
    if (i >= 0) s.selected = i;
    else if (y >= 510 && y < 575) order(s, 0, Math.min(2, Math.floor(x / 214)));
    else if (y >= 575) {
      if (x < 320) build(s);
      else launch(s);
    }
  },
  tick(s, { pressed: k }, dt) {
    if (end(s)) return;
    fade(s, dt);
    if (s.call && (s.call.age += dt) > 0.8) delete s.call;
    if (k.left || k.right) s.selected = (s.selected + (k.left ? 7 : 1)) % 8;
    if (k.up || k.down) order(s, k.up ? 2 : 1);
    if (k.a) build(s);
    if (k.b) launch(s);
    if (!s.live) return;
    s.time += dt;
    if (s.left && (s.clock -= dt) <= 0) spawn(s);
    for (const e of s.enemies) {
      march(s, e, dt);
      if (e.ice) e.ice = Math.max(0, e.ice - dt);
      if (e.marked) e.marked = Math.max(0, e.marked - dt);
      if (e.d >= distance) {
        splash(s, 601, 189, 2);
        s.lives = e.kind === 3 && s.wave === 10 ? 0 : Math.max(0, s.lives - 1);
      }
      e.slow -= dt;
    }
    s.enemies = s.enemies.filter((e) => e.d < distance);
    const positions = s.enemies.map((e) => loc(e.d));
    s.towers.forEach((t, i) => {
      if (!t || (t.cd -= dt) > 0) return;
      const spec = tools[t.kind];
      const volleys = aimAt(s, t, i, positions);
      if (!volleys.length) return;
      t.aim = positions[volleys[0]];
      t.cd = spec.reload;
      for (const j of volleys) {
        if (j !== volleys[0]) splash(s, ...positions[j], t.kind);
        s.enemies.forEach((e, k) => {
          if (j !== k && (t.kind !== 2 || gap(positions[j], positions[k]) > 56)) return;
          const open = e.marked || e.slow > 0;
          const resisted =
            !open && ((t.kind === 0 && e.kind >= 2) || (t.kind === 2 && (e.kind === 1 || e.kind === 3)));
          const combo = t.order === 1 && open ? 1.5 : volleys.length > 1 ? 0.7 : 1;
          e.hp -= spec.hit * t.level * (e.marked ? 2 : resisted ? 0.28 : 1) * combo;
          if (t.kind === 1) {
            delete e.rush;
            e.slow = 2.5;
          }
        });
      }
    });
    collect(s);
  },
  surround: { key: () => 0, paint: (c, _, v) => passes(c, v, 0, 640, 504, true) },
  paint(c, s) {
    c.save();
    c.lineCap = c.lineJoin = 'round';
    c.drawImage(landscape(), 0, 0, 640, 504);
    const art = pens(c);
    const ratio = c.canvas?.width / 1280 || 1;
    const selected = s.towers[s.selected];
    const kind = selected?.kind ?? s.choice;
    const [x, y] = pads[s.selected];
    const range = selected ? rangeOf(selected) : tools[kind].range;
    art.oval(x, y, range, range, '#fff9c913', '#29433960', 4);
    c.setLineDash([10, 6]);
    art.oval(x, y, range, range, '', '#fffadaed', 2.4);
    c.setLineDash([]);
    // Show automatic priorities independently of the larger signal ring.
    if (selected && selected.level > 1 && s.live) {
      const positions = s.enemies.map((e) => loc(e.d));
      for (const j of aimAt(s, selected, s.selected, positions)) {
        const [a, b] = positions[j];
        c.save();
        c.translate(a, b);
        const r = s.enemies[j].kind === 3 ? 43 : 27;
        for (let n = 0; n < 4; n++) {
          c.rotate(Math.PI / 2);
          art.shape(`M-7 ${r + 5}L0 ${r - 2}L7 ${r + 5}`, '', bark, 6);
          art.shape(`M-7 ${r + 5}L0 ${r - 2}L7 ${r + 5}`, '', cream, 3);
        }
        c.restore();
      }
    }
    if (crown(s.live ? s.wave : s.wave + 1)) {
      const boss = s.enemies.find((e) => e.kind === 3);
      for (const d of horns) if (!boss || boss.d <= d) horn(art, d, !!boss && d - boss.d < 145, ward(s, d));
    }
    pads.forEach(([px, py], i) => {
      c.save();
      c.translate(px, py);
      c.scale(1/ratio,1);
      const t = s.towers[i];
      clearing(art, t, i + 1, i === s.selected);
      if (t && t.level >= 2) pennant(art, t.order ?? 0);
      c.restore();
    });
    // Highlight every tower that can spend a signal, not just the selected one.
    if (s.live && shots(s))
      s.towers.forEach((t, i) => {
        if (!t || !targets(s, t, i).length) return;
        const [a, b] = pads[i];
        art.oval(a + 23, b + 16, 11, 11, pine, bark, 2);
        art.shape(`M${a + 23} ${b + 7}l3 6l6 3l-6 3l-3 6l-3 -6l-6 -3l6 -3Z`, tools[t.kind].color);
      });
    const canCast = castTargets(s, selected);
    for (const e of canCast) {
      const [a, b] = loc(e.d);
      art.oval(a, b, e.kind === 3 ? 40 : 24, e.kind === 3 ? 40 : 24, '', tools[kind].color, 3);
    }
    const pieces = press(c), still = quiet();
    for (const e of s.enemies) beetle(pieces, e, s.wave === 6, still);

    s.towers.forEach((t, i) => {
      if (t && s.live && t.cd > tools[t.kind].reload - 0.19) impact(art, t, pads[i]);
    });
    if (s.call) seal(art, s.call, s.towers[s.call.site]!);
    sparks(c, s);
    c.save();
    if (c.canvas?.height===1008 && ratio>1) { c.translate(310,0); c.scale(Math.min(0.54,1/ratio),1); c.translate(-320,0); }
    if (s.live) forecast(art, s);
    else if (!end(s)) {
      const n = s.wave + 1;
      art.box(8, 7, 245, 46, 13, pine, bark);
      if (crown(n)) {
        art.label(n === 6 ? 'Prince escapes: −1 ♥' : 'King escapes: defeat', 130, 27, 20, brass, 225);
        art.label('Mark / Freeze at horns', 130, 47, 18, cream, 225);
      } else {
        const threat = n >= 4 ? 'Armor + runners' : n >= 2 ? 'Runners' : 'Scouts';
        art.label('Next · ' + threat, 130, 37, 21, cream, 222);
      }
      art.box(380, 7, 250, 46, 13, pine, bark);
      art.label(`Wave ${n} · ${stock(n)} signal${stock(n) === 1 ? '' : 's'}`, 505, 37, 21, cream, 230);
    }
    c.restore();
    if (c.canvas?.height !== 1008) controls(art, s, kind, selected, canCast.length);
    c.restore();
  },
};

type Ink = string | CanvasGradient;
const pine = '#123c35',
  cream = '#fff5cf',
  brass = '#ffcb55',
  bark = '#472e26';

// Small shared drawing vocabulary for the landscape plate and the moving pieces.
function pens(c: CanvasRenderingContext2D) {
  function finish(p: Path2D, fill: Ink, edge = '', w = 2) {
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = w;
      c.stroke(p);
    }
  }
  function shape(d: string, fill: Ink, edge = '', w = 2) {
    finish(new Path2D(d), fill, edge, w);
  }
  function oval(x: number, y: number, rx: number, ry: number, fill: Ink, edge = '', w = 2) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    finish(p, fill, edge, w);
  }
  function box(x: number, y: number, w: number, h: number, r: number, fill: Ink, edge = '', weight = 2) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    finish(p, fill, edge, weight);
  }
  function wash(y: number, h: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function label(str: string, x: number, y: number, size: number, color: string, max = 290) {
    c.fillStyle = color;
    c.font = `800 ${size}px system-ui,sans-serif`;
    c.textAlign = 'center';
    c.fillText(str, x, y, max);
  }
  return { c, shape, oval, box, wash, label };
}
type Art = ReturnType<typeof pens>;

// The cabinet works at 2x. Keep one immutable print, never put it in a save.
let plate: HTMLCanvasElement | undefined;
function landscape() {
  if (plate) return plate;
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 1008;
  const c = canvas.getContext('2d')!;
  c.scale(2, 2);
  c.lineCap = c.lineJoin = 'round';
  const art = pens(c);
  let seed = 1347;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  meadow(art, random);
  skyline(art, random);
  creek(art, random);
  trail(art, random);
  woods(art, random);
  lodge(art);
  // Fine two-tone paper tooth, including the sky and trail.
  for (let i = 0; i < 54000; i++) {
    c.fillStyle = random() < 0.5 ? '#fff8c920' : '#4c291519';
    c.fillRect(random() * 640, random() * 504, 0.5 + random() * 1.5, 0.75);
  }
  plate = canvas;
  return plate;
}

type Dice = () => number;
function skyline({ c, shape, oval, box, wash }: Art, rand: Dice) {
  box(0, 0, 640, 82, 0, wash(0, 80, '#53b6c8', '#ffe9a7', '#ffb565'));
  oval(411, 42, 36, 36, '#ffeda261');
  oval(411, 42, 28, 28, '#fff1ad');
  oval(411, 42, 25, 25, wash(17, 49, '#ffdc67', '#ff7d3f'));
  for (const [x, y, scale] of [[-22, 21, 1.3], [203, 31, 0.95], [347, 43, 0.58], [519, 19, 0.86]]) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    shape('M0 0L26 -3Q29 -9 40 -7Q53 -22 70 -6Q87 -8 92 -3L128 0Z M22 5L68 3L99 5Z', '#fff5d6');
    c.restore();
  }
  shape('M0 61L58 33L125 48L208 25L243 52L271 37L300 48L319 34L363 53L389 45L428 59L473 33L510 48L565 22L640 51V81H0Z', '#80a9a2');
  // Broken ridges, snow gullies and long, cool faces on the lee side.
  shape('M0 42L38 26L67 39L107 12L119 19L135 10L148 18L164 6L191 27L208 30L244 54L274 42L321 67L393 80H0Z', '#457587');
  shape('M2 56L38 26L27 46L51 41L95 24L107 12L95 36L114 27L103 42L131 29L164 6L153 26L168 20L144 48L171 35L160 51L204 39L208 30L244 54L274 42L257 61L302 62L328 74H0Z', '#76a1a0');
  shape('M68 39L107 12L119 19L135 10L148 18L164 6L191 27L208 30L222 40L195 34L200 40L181 30L169 30L176 25L165 18L143 39L147 29L131 39L136 27L116 34L125 24L105 29L108 22Z', '#fff4d7');
  shape('M164 6L191 27L208 30L195 34L178 26L168 17L173 26L159 28L165 18L148 32Z M107 12L119 19L129 15L113 27Z', '#c7e1df');
  shape('M348 78L415 64L461 45L490 19L502 25L517 13L541 30L558 34L593 18L640 41V80Z', '#417288');
  shape('M387 76L461 45L490 19L481 44L498 34L478 59L520 31L538 33L518 52L560 40L593 18L581 38L630 30L640 34V78Z', '#709d99');
  shape('M447 52L490 19L502 25L517 13L541 30L558 34L531 33L519 25L503 42L507 29L485 42L489 32L473 43L477 36Z M567 30L593 18L607 25L591 23L588 28L582 25Z', '#fff3d4');
  shape('M517 13L541 30L531 33L519 25L510 34Z M490 19L502 25L494 31Z', '#bbd9db');
  shape('M0 49L85 42L132 61L214 45L271 60L292 56L354 69L422 61L447 64L537 46L581 53L640 37V83H0Z', '#39736c');
  shape('M0 42Q79 67 169 61T334 77Q429 69 502 61T640 41V81H0Z', '#225754');
  for (let x = 0; x < 640; x += 1.7) {
    const y = 64 + 9 * Math.sin((x - 120) / 103) + 4 * Math.sin(x / 32);
    shape(`M${x - 3} 81L${x} ${y - rand() * 10}L${x + 3} 81Z`, '#225754');
  }
  shape('M0 74Q130 81 202 74T365 76T640 69V86L508 94L172 90L0 84Z', '#53824c');
  shape('M302 18q6 -1 9 4q2 -6 10 -7M330 11q4 0 6 3q1 -4 6 -4M322 28q3 -1 6 2q2 -4 6 -4', '', pine, 1.8);
}

function meadow({ c, shape, oval, box, wash }: Art, rand: Dice) {
  box(0, 0, 640, 504, 0, wash(75, 440, '#8db951', '#b3ca57', '#78ad4f'));
  for (let i = 0; i < 190; i++) {
    const x = rand() * 680 - 20, y = rand() * 440 + 83;
    c.save();
    c.translate(x, y);
    c.scale(0.3 + rand() * 1.4, 0.35 + rand());
    shape('M-46 9Q-43 1 -10 -4L-23 -6Q4 -21 37 -8L24 -6Q50 -4 53 7L29 5Q15 16 -19 13L-12 8Z', i % 3 ? '#fcdf6527' : '#3379492b');
    c.restore();
  }
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 640, y = rand() * 425 + 80;
    const light = rand() < 0.47;
    if (i % 3) oval(x, y, 0.8 + rand() * 3, 1, light ? '#ffea8680' : '#47864066');
    else {
      c.save();
      c.translate(x, y);
      const size = 0.4 + rand() * 0.9;
      c.scale(size, size);
      shape('M-3 0L-6 -5L-2 -2L-1 -8L1 -2L5 -5L3 0Z', light ? '#fcf29099' : '#35784488');
      if (rand() < 0.15) {
        oval(-3, -5, 2, 2, '#ff862d');
        oval(2, -7, 2, 2, cream);
      }
      c.restore();
    }
  }
}

function creek({ c, shape, oval }: Art, rand: Dice) {
  const river = 'M262 70Q271 105 260 145C236 191 204 207 229 240S281 295 251 336S182 370 195 412Q205 453 173 472T140 520';
  for (const [width, color] of [[38, '#518044'], [33, '#826044'], [29, '#f2cd89'], [25, '#b8f4d2'], [21, '#34a9a5'], [12, '#288ba0']] as const) {
    shape(river, '', color, width);
  }
  // A cascade through a notch in the distant tree line.
  shape('M232 78L241 60L254 54L277 55L289 64L294 83L273 90L251 89Z', '#355954');
  shape('M234 77L241 60L254 54L277 55L290 67L276 61L258 65L245 66Z', '#518176');
  shape('M241 82L247 66L257 65L252 85Z M271 79L275 65L288 80L282 85Z', '#688077');
  shape('M253 88L258 63L267 63L274 89Z', '#a2e4db');
  shape('M256 88L259 67L260 79L263 64L264 82L266 68L271 88Z', '#45adb8');
  for (let i = 0; i < 10; i++) oval(251 + i * 2.7, 88 + 2 * Math.sin(i * 2), 3, 2.6, '#dcffeb');
  for (const [x, y] of [[262, 93], [238, 186], [221, 216], [247, 261], [263, 303], [247, 342], [195, 395], [187, 455], [162, 478]]) {
    for (let i = 0; i < 6; i++) oval(x + rand() * 13 - 7, y + rand() * 14 - 7, 2 + rand() * 5, 0.9, '#ceffe5');
  }
  // Little shelves of exposed granite along the banks and in the meadow.
  for (const [x, y, s] of [[222, 193, 0.8], [234, 221, 0.52], [238, 279, 1], [270, 322, 0.9], [212, 385, 0.7], [171, 393, 0.6], [188, 482, 1.3], [203, 472, 0.48], [376, 298, 1], [109, 303, 0.8], [518, 246, 0.55], [459, 390, 0.7], [477, 398, 0.52]]) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    oval(3, 6, 17, 7, '#294e4159');
    shape('M-15 3L-9 -9L1 -12L10 -7L15 4L7 8L-12 7Z', '#536566');
    shape('M-15 3L-9 -9L1 -12L10 -7L1 -5L-3 4Z', '#d6cf9f');
    shape('M1 -5L10 -7L7 2L-3 4Z', '#879389');
    c.restore();
  }
}

function trail({ c, shape, oval, box }: Art, rand: Dice) {
  const path = 'M' + road.map(p => p.join(' ')).join('L');
  for (const [width, offset, color] of [[52, 1, '#6d9242'], [46, 3, '#835832'], [44, 0, '#aa6e39'], [40, 0, '#ffe298'], [36, 1, '#e8a858'], [32, 1, '#f3be70'], [24, 1, '#f8ca7c']] as const) {
    c.save();
    c.translate(0, offset);
    shape(path, '', color, width);
    c.restore();
  }
  for (let d = 0; d < distance; d += 1.2) {
    const [x, y] = loc(d), [a, b] = loc(d + 1);
    const sign = rand() > 0.5 ? 1 : -1;
    const r = (rand() < 0.55 ? rand() * 16 : 12 + rand() * 12) * sign;
    const px = x + (b - y) * r, py = y + (x - a) * r;
    const w = 0.8 + rand() * 2.7;
    if (Math.abs(r) > 20) {
      oval(px, py, w + 1, w, rand() < 0.5 ? '#73983f' : '#91b547');
      oval(px - 1, py - 2, w, w / 2, '#c4d458');
    } else {
      oval(px, py, w, w * 0.53, rand() < 0.6 ? '#bd6a3044' : '#fff3b276');
    }
  }
  // Small trail blazes show the direction through the switchbacks.
  for (let d = 50; d < distance - 32; d += 99) {
    const [x, y] = loc(d), [a, b] = loc(d + 1);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(b - y, a - x));
    shape('M-4 -6L4 0L-4 6L-1 0Z', '#ba662a87');
    c.restore();
  }
  // Timber crossing centred on the original straightaway.
  box(162, 415, 65, 49, 5, '#513728');
  for (let i = 0; i < 8; i++) {
    const x = 163 + 8 * i;
    box(x, 414, 7.2, 44, 1, i % 3 ? '#c98241' : '#dfa353');
    box(x, 415, 1.6, 41, 1, '#f8c572');
    oval(x + 4, 429 + rand() * 13, 0.7, 7, '#8a4b28');
  }
  for (const y of [415, 455]) {
    box(159, y - 2, 71, 7, 2, bark);
    box(159, y - 2, 71, 3, 1, '#f5b35e');
    for (const x of [163, 194, 225]) {
      box(x - 4, y - 7, 8, 12, 2, '#754327', bark, 1.4);
      oval(x, y - 6, 4, 3, '#ffdb8d', bark, 1);
      oval(x, y - 6, 1.5, 1, '#a76634');
    }
  }
}

function woods({ c, shape, oval }: Art, rand: Dice) {
  // Hand-place groves in the negative space; order by roots, not tree height.
  const trees: number[][] = [];
  for (const [cx, cy, rx, ry, count, size] of [
    [29, 78, 64, 4, 12, 42], [191, 83, 44, 6, 8, 33], [343, 84, 50, 4, 9, 21], [550, 89, 48, 12, 13, 37], [623, 119, 28, 15, 10, 69],
    [16, 200, 41, 23, 11, 55], [115, 220, 25, 4, 4, 20], [19, 312, 20, 67, 13, 70], [13, 437, 24, 66, 14, 64],
    [126, 332, 18, 8, 6, 38], [256, 404, 20, 6, 7, 44], [364, 277, 27, 31, 11, 48], [353, 328, 18, 5, 4, 31],
    [436, 206, 12, 28, 6, 43], [549, 283, 14, 45, 8, 53], [458, 355, 10, 27, 6, 35], [556, 399, 14, 7, 4, 40],
    [114, 507, 64, 17, 12, 44], [289, 514, 77, 24, 19, 48], [407, 503, 39, 17, 9, 42], [562, 516, 76, 18, 17, 53], [644, 353, 12, 147, 19, 76],
  ]) {
    for (let i = 0; i < count; i++) {
      const x = cx + (rand() * 2 - 1) * rx, y = cy + (rand() * 2 - 1) * ry;
      const h = size * (0.64 + rand() * 0.62);
      if (!pads.some(([a, b]) => Math.abs(a - x) < 32 && y > b - 29 && y - h < b + 22)) trees.push([x, y, h]);
    }
  }
  trees.sort((a, b) => a[1] - b[1]);
  for (const [x, y, h] of trees) {
    const w = h * (0.78 + rand() * 0.39);
    c.save();
    c.translate(x, y);
    c.scale(w / 60, h / 60);
    oval(7, 0, 22, 7, '#20493669');
    shape('M-3 1L-2 -25H3L4 0Z', bark);
    if (rand() < 0.17 && y > 93) {
      // Mountain ash amid the conifers.
      const autumn = rand() < 0.6;
      for (const [a, b, r] of [[0, -22, 16], [10, -27, 11], [-10, -28, 11], [1, -39, 13], [-6, -44, 10]]) {
        oval(a, b, r, r + 1, autumn ? '#ab4926' : '#397344');
        oval(a - 2, b - 4, r - 1, r - 1, autumn ? '#f08724' : '#73a839');
        oval(a - 4, b - 7, r - 4, r - 5, autumn ? '#ffbf36' : '#bdd340');
      }
      shape('M0 0V-29M0 -11L-11 -22M0 -16L10 -26', '', '#613c22', 2.6);
    } else {
      const [dark, mid, lit] = [
        ['#103f39', '#166451', '#459459'], ['#164838', '#2e7143', '#80ac42'],
        ['#102f32', '#155047', '#33816a'], ['#1e5539', '#438842', '#a4c547'],
      ][Math.floor(rand() * 4)];
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(i * 0.6, -6 - i * 12);
        c.scale(1 - i * 0.22, 1 - i * 0.08);
        shape('M0 -37Q-8 -15 -20 -3L-12 -4L-15 0L-5 -2L-6 1L5 0L4 -3L15 -1L13 -5L20 -4Q6 -20 0 -37Z', dark);
        shape('M0 -37Q-6 -18 -20 -3L-8 -8L-10 -5L0 -9L8 -7L6 -11L13 -9Z', mid);
        shape('M0 -37Q-7 -18 -17 -7L-6 -14L-8 -10L-2 -14L-3 -21L1 -19Z', lit);
        c.restore();
      }
    }
    c.restore();
  }
}

function lodge({ c, shape, box, oval }: Art) {
  c.save();
  c.translate(601, 189);
  oval(1, 2, 38, 9, '#64342966');
  box(-28, -43, 56, 46, 2, '#934025', bark, 3);
  for (let y = -30; y <= -4; y += 6) box(-29, y, 58, 3, 1, '#ca6233');
  box(13, -64, 10, 25, 1, '#ad522a', bark, 2.5);
  box(11, -66, 14, 5, 1, '#ffce79', bark, 2);
  shape('M-36 -35L-3 -66L35 -35L29 -29L0 -50L-31 -29Z', '#174139', bark, 3);
  shape('M-36 -36L-3 -66L34 -36L0 -55Z', '#36715a');
  shape('M-37 -35L-3 -66L36 -35', '', '#ffe1a0', 3);
  shape('M-28 -31L0 -54L28 -31Z', '#f7bb66', bark, 2);
  oval(0, -40, 4, 4, '#ec752c', bark);
  for (const x of [-19, 19]) {
    box(x - 5, -24, 10, 13, 1, '#ffe57b', bark);
    box(x - 6, -10, 12, 3, 1, cream);
    box(x - 5, -19, 10, 2, 0, '#955532');
  }
  box(-10, -24, 20, 27, 3, '#392922', '#f6ac52', 3);
  box(-13, 1, 26, 4, 1, '#ffc66e', bark, 1.5);
  shape('M-3 -67V-86L16 -81L-3 -75Z', '#ef572b', bark, 1.7);
  c.restore();
}

function clearing(art: Art, t: Tower | null, number: number, active: boolean) {
  const { c, oval, shape, label, wash } = art;
  oval(4, 7, 32, 28, '#22452968');
  oval(0, 4, 28, 26, '#865029', '#483b24', 2.5);
  oval(0, 0, 28, 26, wash(-26, 54, cream, '#edb865'), '#513e23', 2.5);
  oval(0, 0, 23, 21, active && !t ? brass : wash(-21, 42, '#103f35', '#28624b'), '#895928', 1.6);
  if (active) {
    oval(0, 1, 32, 31, '', pine, 6);
    oval(0, 1, 32, 31, '', '#ffe94c', 4);
  }
  if (!t) {
    if (active) shape('M-10 -44H10L0 -31Z', brass, pine, 2.5);
    label(String(number), 0, 9, 26, active ? pine : cream);
    return;
  }
  c.save();
  c.translate(0, 10);
  turret(art, t.kind, t.level);
  c.restore();
  for (let i = 0; i < t.level; i++) {
    c.save();
    c.translate((i - (t.level - 1) / 2) * 12, 19);
    shape('M0 -7L2 -2L7 -2L3 1L4 6L0 3L-4 6L-3 1L-7 -2L-2 -2Z', '#ffe65d', bark, 1.5);
    c.restore();
  }
}

// Each tower has a different silhouette, carried through to the build tray.
function turret({ c, shape, box, oval, wash }: Art, kind: number, level: number) {
  const lift = (level - 1) * 5;
  const trim = level === 3 ? brass : '#d3984a';
  const stone = ['#ffe3a1', '#d7fffb', '#ffb267'][kind];
  const shade = ['#c27436', '#5893ad', '#a33121'][kind];
  shape(`M-19 0L-14 ${-32 - lift}H14L19 0Z`, stone, bark, 3);
  shape(`M6 0V${-31 - lift}H13L17 0Z`, shade);
  box(-21, -5, 42, 7, 2, trim, bark, 2.6);
  for (let y = -9; y > -30 - lift; y -= 7) {
    box(-14, y, 7, 2.5, 1, shade);
    box(9, y + 2, 5, 2, 1, '#67301c84');
  }
  shape('M-6 0V-13Q0 -22 6 -13V0Z', bark);
  box(-2, -13, 4, 7, 2, tools[kind].color);
  c.save();
  c.translate(0, -lift);
  if (level > 1) {
    box(-19, -21, 38, 5, 1, trim, bark);
    for (const x of [-15, 15]) shape(`M${x - 4} -20h8v13l-4 -4l-4 4Z`, tools[kind].color, bark, 1.5);
  }
  if (kind === 0) {
    box(-19, -39, 38, 15, 2, '#4e3426', bark, 3);
    for (const x of [-16, 0, 16]) box(x - 2, -39, 4, 15, 1, '#ffdb7e');
    box(-23, -27, 46, 6, 1, '#e39134', bark, 2.4);
    shape('M-26 -37L-17 -43L0 -60L17 -43L26 -37Z', '#d77121', bark, 3);
    shape('M-22 -38L0 -58L-5 -40Z', '#ffd353');
    shape('M0 -58L10 -40H-4Z', '#ffb22e');
    shape('M-23 -37H23', '', cream, 2.4);
    shape('M0 -57V-71L16 -66L0 -62Z', '#e85525', bark, 2);
    shape('M-9 -46L9 -31M9 -46L-9 -31M-9 -41V-46H-4M9 -41V-46H4', '', bark, 3);
    shape('M-9 -46L9 -31M9 -46L-9 -31', '', cream, 1.6);
  } else if (kind === 1) {
    shape('M-9 -27L-24 -51L-12 -46L-3 -32L10 -44L23 -53L14 -28Z', '#4fdfea', '#133c54', 2.6);
    shape('M0 -67L13 -46L6 -24H-7L-13 -46Z', '#53e2fa', '#153950', 3);
    shape('M0 -64L-2 -43L-12 -46Z', '#f2ffff');
    shape('M-2 -43L11 -46L5 -27Z', '#1788c0');
    shape('M-2 -43L0 -64L6 -47Z', '#baffff');
    shape('M-22 -32L-13 -27H13L22 -32L18 -20H-18Z', '#38839e', '#153950', 2.6);
    shape('M-21 -31L-15 -27H15L21 -31', '', cream, 2.6);
    oval(0, -24, 4, 4, '#84ffff', pine);
  } else {
    shape('M-18 -29Q-26 -41 -13 -53Q-14 -44 -10 -44Q-2 -52 -6 -67Q10 -61 11 -44L18 -51Q26 -34 12 -27Z', wash(-65, 38, '#ef3620', '#ff8c15'), '#62251c', 2.8);
    shape('M-9 -29Q-15 -38 -6 -44Q-6 -39 -3 -39Q3 -45 2 -53Q16 -36 7 -28Z', '#ffea47');
    shape('M-4 -29L2 -42L6 -29Z', cream);
    shape('M-23 -33H23L17 -21H-17Z', '#703228', bark, 3);
    box(-24, -34, 48, 5, 2, brass, bark);
    for (const x of [-12, 0, 12]) oval(x, -25, 2, 2, '#ffb42d');
  }
  if (level === 3) {
    for (const x of [-22, 22]) {
      box(x - 3, -42, 6, 20, 1, trim, bark);
      oval(x, -43, 4, 4, cream, bark);
    }
  }
  c.restore();
}

// A carved ram horn hung on two oak posts; the banner unfurls on approach.
function horn({ c, shape, oval, box, label, wash }: Art, d: number, near: boolean, warded: boolean) {
  const [x, y] = loc(d);
  c.save();
  c.translate(x, y);
  for (const sign of [-1, 1]) {
    box(sign * 20 - 3, -17, 6, 24, 2, '#b65b33', bark);
    oval(sign * 20, -16, 4, 4, brass, bark);
  }
  shape(
    'M-22 -16H22V3L0 15L-22 3Z',
    warded ? wash(-18, 31, '#4bbbe3', '#175073') : wash(-18, 31, '#e85b29', '#902129'),
    bark,
    3,
  );
  shape('M-20 -14H20M-18 1L0 10L18 1', '', brass, 1.7);
  shape('M-12 -8Q-6 8 5 -10L12 0Q-6 13 -15 -7Z', brass, bark);
  shape('M4 -10L13 0M-15 -7L-11 -9', '', cream, 3);
  if (near) {
    box(-90, 23, 180, 31, 10, warded ? '#15445a' : '#852024', brass);
    label(warded ? 'Frost ward' : 'Mark or Freeze!', 0, 45, 19, cream, 166);
  }
  c.restore();
}
function pennant({ c, shape, oval }: Art, order: number) {
  c.save();
  c.translate(-25, -1);
  shape('M-13 -12H13V9L0 17L-13 9Z', ['#1c5948', '#842c32', '#294978'][order], bark, 3);
  shape('M-12 -10H12V8L0 14L-12 8Z', '', brass, 1.5);
  if (order === 1) oval(0, 0, 6, 6, '', cream);
  shape(['M-6 5L0 -5L6 5L0 2Z', 'M0 -9V9M-9 0H9', 'M-7 5L-3 -5L1 5M0 5L4 -5L8 5'][order], '', cream, 2.7);
  c.restore();
}
// Seen from above: the antennae, jaws, wings and stride turn with the trail.
// Keep the crown, effects and health rail upright as the beetle rounds a bend.
function beetle(p: Press, e: Creep, prince: boolean, still: boolean) {
  const { c, cut, spot, meter } = p;
  const [x, y] = loc(e.d), [a, b] = loc(e.d + 1);
  const r = [14, 11, 18, 27][e.kind], boss = e.kind === 3;
  const angle = Math.atan2(b - y, a - x);
  const stride = still ? 0 : Math.sin(e.d * 0.31);
  const cold = e.slow > 0;
  const shell = cold ? '#279ec7' : ['#c62649', '#ed4c1b', '#55638e', prince ? '#256585' : '#a41939'][e.kind];
  const shine = cold ? '#98ffff' : ['#ff7380', '#ffae2e', '#aac8dc', prince ? '#75dbdc' : '#fc5940'][e.kind];
  c.save();
  c.translate(x, y);
  c.scale(1 / (c.canvas?.width / 1280 || 1), 1);
  c.beginPath();
  c.ellipse(0, r * 0.6, r * 1.23, r * 0.6, 0, 0, Math.PI * 2);
  c.fillStyle = '#67331877';
  c.fill();
  c.save();
  c.rotate(angle);
  if (e.rush) {
    cut('M-14 -24L-64 -13L-40 -6L-83 0L-35 9L-56 18L-13 22L-24 0Z', '#f93c1fc9');
    cut('M-42 -13L-31 0L-42 13M-57 -10L-47 0L-57 10', '', 4, paper);
  }
  c.scale(r / 14, r / 14);
  const small = e.kind < 2;
  for (const side of [-1, 1]) {
    c.save();
    c.scale(1, side);
    c.save();
    c.translate(stride * side * 3, 0);
    cut('M-7 7L-12 13L-10 17M5 7L11 12L15 10', '', 2.9);
    c.restore();
    c.translate(-stride * side * 3, 0);
    cut('M0 6L1 15L5 18', '', 2.8);
    c.restore();
    c.save();
    c.scale(1, side);
    if (small) {
      cut('M10 4Q14 12 19 10', '', 2.2);
      spot(19, 10, 2.4, key);
    } else if (boss) {
      // Stag mandibles, forked like the pines. A second tine for the king.
      cut('M9 6L13 14L23 11L19 10L22 5L15 8L12 3Z', gold, 1.7);
      if (!prince) cut('M12 11L12 17L17 12Z', gold, 1.5);
      cut('M7 9Q-5 22 -20 19L-14 12L-19 7L-5 3Z', shell, 1.8);
      cut('M3 11L-13 16L-8 11L-12 8Z', shine);
      cut('M0 13L-16 17', '', 1.6, gold);
    } else {
      cut('M7 6Q19 9 20 2L22 9L17 14L8 13Z', shine, 2.2);
    }
    c.restore();
  }
  cut('M4 -9Q16 -11 16 0Q16 11 4 9Z', key, 2);
  cut('M7 -7L14 -5L13 -2L9 -3ZM7 7L14 5L13 2L9 3Z', cold ? '#94ffff' : '#fff474');
  cut('M14 -2L20 -4L17 -1ZM14 2L20 4L17 1Z', paper, 1);
  if (e.kind === 0) {
    // Two cherry wing cases, black pips and a single big ivory catchlight.
    cut('M6 -10Q-12 -18 -16 0Q-12 18 6 10Q2 0 6 -10Z', shell, 2.6);
    cut('M-14 0Q-9 -12 4 -9L2 -3L-9 -3Z', shine);
    cut('M-14 0H4', '', 2);
    for (const side of [-1, 1]) spot(-3, side * 6, 3.1, key);
    cut('M-12 -3Q-10 -9 -5 -9L-8 -5Z', paper);
  } else if (e.kind === 1) {
    cut('M7 -7L-5 -9L-21 0L-5 9L7 7Z', shell, 2.5);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(1, side * (1 + stride * 0.16));
      cut('M4 6L-20 16L-14 7L-5 3Z', shine, 2.2);
      cut('M-13 12L-6 6L-3 7Z', paper);
      c.restore();
    }
    cut('M-12 -4L-7 0L-12 4M-4 -5L2 0L-4 5', '', 3, paper);
  } else {
    cut('M7 -10L-3 -14L-13 -10L-16 0L-13 10L-3 14L7 10L4 0Z', shell, 2.3);
    cut('M-13 -8L-3 -12L4 -9L-4 -6L-12 -1ZM-12 8L-7 5L1 10L-4 12Z', shine);
    cut('M-10 -10L-6 0L-10 10M0 -11L3 0L0 11', '', 1.8);
    if (!cold && !e.marked) {
      c.save();
      c.translate(-3, 0);
      c.rotate(-angle);
      c.translate(3, 0);
      cut('M-9 -6L-3 -8L4 -6L3 2L-3 8L-9 2Z', '#21334f', 1.6, boss ? gold : paper);
      cut('M-3 -6L2 -4L1 1L-3 5Z', shine);
      c.restore();
    }
  }
  c.restore();
  if (boss) {
    c.save();
    if (b < y) c.translate(0, -9);
    cut('M-15 -20L-20 -37L-8 -31L0 -43L8 -31L20 -37L15 -20Z', gold, 3);
    cut('M-14 -25L-16 -32L-8 -27L0 -38L0 -24Z', paper);
    cut('M0 -35L5 -29L0 -23L-5 -29Z', prince ? '#209fa2' : '#e02621', 2);
    c.restore();
  }
  if (e.marked) {
    spot(0, 0, r + 9, '', 6);
    spot(0, 0, r + 9, '', 3, gold);
    c.save();
    c.translate(0, r + 9);
    cut('M-8 -5L0 5L8 -5Z', paper, 2);
    c.restore();
  }
  if (e.ice) {
    cut('M-22 9L-30 -15L-15 -6L-11 6L6 13L19 -5L29 -14L24 12L0 25Z', '#70e2ebac', 2, '#efffff');
    cut('M-19 10L2 19L19 6L4 23Z', '#e0ffff');
  }
  const top = boss ? (b < y ? -62 : -53) : -Math.ceil(r * 1.52) - 9;
  meter(top, 2 * r, e.hp / e.max, cold ? '#78ffff' : '#bcf75a');
  c.restore();
}

function impact({ c, shape, oval }: Art, t: Tower, [x, y]: Point) {
  const spec = tools[t.kind],
    [a, b] = t.aim;
  const progress = Math.max(0, Math.min(1, 1 - (spec.reload - t.cd) / 0.19));
  const from = y - 24 - t.level * 5;
  const ray = `M${x} ${from}L${a} ${b}`;
  c.save();
  c.globalAlpha = Math.sqrt(progress);
  shape(ray, '', spec.color + '77', 10);
  shape(ray, '', t.kind === 0 ? '#9f4f1d' : spec.color, 5);
  shape(ray, '', '#fffde4', 2.4);
  const radius = t.kind === 2 ? 56 : 24;
  const glow = c.createRadialGradient(a, b, 0, a, b, radius);
  glow.addColorStop(0, '#fffed0');
  glow.addColorStop(0.34, spec.color + 'b8');
  glow.addColorStop(1, spec.color + '00');
  oval(a, b, radius, radius, glow);
  const ring = radius * (1 - progress * 0.8);
  oval(a, b, ring, ring, '', spec.color, 3);
  c.translate(a, b);
  for (let i = 0; i < 8; i++) {
    c.rotate(Math.PI / 4);
    shape(`M0 ${ring - 1}l-2 5l2 ${i % 2 ? 6 : 11}l2 -7Z`, cream);
  }
  c.restore();
}

function seal({ c, shape, oval }: Art, call: NonNullable<Watch['call']>, t: Tower) {
  const [x, y] = pads[call.site],
    color = tools[t.kind].color;
  const r = rangeOf(t),
    radius = quiet() ? r : Math.min(r, 35 + call.age * 320);
  c.save();
  c.globalAlpha = 1 - call.age / 0.8;
  c.translate(x, y);
  oval(0, 0, radius, radius, color + '25', color, 6);
  oval(0, 0, radius - 6, radius - 6, '', cream, 2);
  for (let j = 0; j < 16; j++) {
    c.rotate(Math.PI / 8);
    c.save();
    c.translate(radius, 0);
    shape(
      ['M-6 -5L9 0L-6 5L-2 0Z', 'M-10 0L0 -6L10 0L0 6Z', 'M-5 5Q-8 -3 7 -10L4 -2L12 -4Q6 9 -5 5Z'][t.kind],
      color,
      bark,
      1.5,
    );
    c.restore();
  }
  c.restore();
}
function forecast(art: Art, s: Watch) {
  const { box, label, c, shape } = art;
  const boss = s.enemies.find((e) => e.kind === 3);
  const name = crown(s.wave);
  const warn = name && s.left > 0 && s.left <= 6;
  box(8, 7, 245, 46, 13, pine, bark);
  if (boss) {
    box(19, 40, 221, 7, 3, bark);
    box(19, 40, (221 * boss.hp) / boss.max, 7, 3, brass);
    label(
      name +
        (boss.rush
          ? ' · RUSH!'
          : boss.ice
            ? ' · Frozen'
            : boss.marked
              ? ' · Marked'
              : ' · ' + Math.ceil(boss.hp) + ' HP'),
      130,
      32,
      20,
      cream,
      222,
    );
  } else if (s.left) {
    const kind = incoming(s).kind;
    label(
      warn ? name + ' in ' + s.left : 'Next · ' + ['Scout', 'Runner', 'Armor'][kind],
      106,
      37,
      22,
      cream,
      163,
    );
    box(20, 44, 181 * Math.max(0, Math.min(1, 1 - s.clock / (1.08 - s.wave * 0.065))), 4, 2, brass);
    c.save();
    c.translate(216, 29);
    c.scale(0.82, 0.82);
    shape(
      'M-19 0L-10 -13L0 -16L10 -13L19 0L10 13L-10 13Z',
      ['#bb4065', '#f56225', '#6678a5', '#c43234'][kind],
      bark,
    );
    if (kind === 3 || warn) shape('M-14 -9L-17 -23L-7 -18L0 -26L7 -18L17 -23L14 -9Z', brass, bark);
    shape('M-11 0L-3 3L-7 7ZM11 0L3 3L7 7Z', cream);
    c.restore();
  } else label('Trail clear behind', 130, 37, 20, cream, 222);
  box(380, 7, 250, 46, 13, pine, bark);
  const danger = s.enemies.some((e) => distance - e.d < e.speed * 3);
  if (danger) box(380, 7, 250, 46, 13, '#8a291e', bark);
  label(
    `${danger ? 'At lodge!' : s.left + s.enemies.length + ' left'}  ·  ${shots(s)} signal${shots(s) === 1 ? '' : 's'}`,
    505,
    37,
    22,
    cream,
    230,
  );
}
function controls(art: Art, s: Watch, kind: number, selected: Tower | null, count: number) {
  const { c, box, oval, label, wash } = art;
  box(0, 503, 640, 137, 0, '#102e29');
  box(0, 503, 640, 3, 0, '#e5b56b');
  tools.forEach((tool, i) => {
    const x = 8 + i * 213,
      ordersOpen = selected && selected.level > 1,
      active = ordersOpen ? (selected.order ?? 0) === i : kind === i;
    box(x, 513, 198, 57, 9, active ? '#a66936' : '#081e1e');
    box(
      x,
      512,
      198,
      54,
      9,
      active ? wash(512, 55, cream, tool.color) : '#245448',
      active ? cream : '#527764',
      1.8,
    );
    c.save();
    if (ordersOpen) {
      c.translate(x + 54, 539);
      c.scale(1.34, 1.34);
      pennant(art, i);
    } else {
      c.translate(x + 30, 561);
      c.scale(0.64, 0.64);
      turret(art, i, 1);
    }
    c.restore();
    const ink = active ? '#112e28' : cream;
    if (ordersOpen) {
      label(orders[i], x + 119, 536, 21, ink, 141);
      label(jobs[i], x + 119, 558, 18, ink, 143);
      return;
    }
    if (selected) {
      label(tool.name, x + 125, 536, 21, ink, 135);
      label(skills[i] + (selected.kind === i ? ' · ' + selected.level : ''), x + 125, 558, 18, ink, 137);
      return;
    }
    label(tool.name, x + 92, 547, 22, ink, 79);
    oval(x + 144, 539, 7, 8, '#ffe279', '#83421e', 2);
    oval(x + 144, 539, 3, 5, '#e99022');
    label(String(tool.cost), x + 173, 547, 22, ink);
  });
  const { max, buildable, ready, wave } = strip(s, selected, count);
  const action =
    selected?.level === 1
      ? `Orders + Lv 2 · ${cost(s)} gold`
      : max
        ? 'Fully upgraded'
        : `${selected ? 'Upgrade' : 'Build'} · ${cost(s)} gold`;
  box(8, 581, 308, 52, 9, buildable ? '#bb7026' : '#081e1e');
  box(
    8,
    578,
    308,
    51,
    9,
    buildable ? wash(578, 51, '#ffdc79', '#ffb939') : '#34564a',
    buildable ? cream : '#527764',
    1.5,
  );
  label(action, 162, 612, 24, buildable ? '#292d1a' : cream, 280);
  box(324, 581, 308, 52, 9, ready ? '#762e21' : '#081e1e');
  box(
    324,
    578,
    308,
    51,
    9,
    ready ? wash(578, 51, '#c74a25', '#a42d1b') : '#34564a',
    ready ? '#ffa059' : '#527764',
    1.5,
  );
  label(wave, 478, 612, 24, '#fff9dc');
}
