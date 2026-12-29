import { expect, test } from 'bun:test';
import { battle, validFlight } from '../src/patrol/combat';
import {
  cost,
  maxHull,
  type Beat,
  type FlightInput,
  type Mission,
  type Patrol,
  type Tactic,
} from '../src/patrol/model';

const dt = 1 / 60;
const idle: FlightInput = { pressed: {}, held: {} };
const sortie = (beats: Beat[] = [], tactics: Tactic[] = ['fan', 'fan', 'lance']): Mission => ({
  boss: 'Whirligig',
  tip: '',
  beats,
  tactics,
  duration: 70,
});
function ship(boss = false): Patrol {
  return {
    patrol: 1,
    phase: boss ? 'boss' : 'flight',
    level: 0,
    mission: 0,
    entry: 0,
    score: 0,
    checkpoint: boss ? { score: 0, kills: 0 } : null,
    records: [0, 1, 2].map(() => ({ cleared: 0, best: 0 })),
    rig: { fork: 0, lance: 0, shell: 0, coil: 0 },
    x: 240,
    y: 620,
    vx: 0,
    hull: 6,
    safe: 0,
    charge: 0,
    cooldown: 0,
    boost: 0,
    open: 0,
    volley: 0,
    power: null,
    kills: 0,
    enemies: [],
    bolts: [],
    seeds: [],
    hazards: [],
    tell: null,
    attack: 0,
    time: 0,
    fx: [],
  };
}
function tick(s: Patrol, m = sortie(), n = 1, input = idle) {
  for (let i = 0; i < n; ++i) {
    const outcome = battle(s, m, input, dt);
    if (outcome !== 'flying') return outcome;
  }
  return 'flying';
}
const straight = (x: number, y: number) => ({ x, y: y + 11.5, vx: 0, vy: -690 });

test('first beat, later beat and checkpoint land on the correct fixed steps', () => {
  const s = ship(),
    m = sortie([
      { at: 0, kind: 'vee', x: 240 },
      { at: 1, kind: 'gate', x: 240 },
    ]);
  m.duration = 2;
  expect(tick(s, m)).toBe('flying');
  expect(s.enemies).toHaveLength(5);
  tick(s, m, 59);
  expect(s.hazards).toHaveLength(0);
  tick(s, m);
  expect(s.hazards).toHaveLength(1);
  expect(tick(s, m, 59)).toBe('boss');
  expect(s.hazards).toHaveLength(1);
});

test('auto fire, angled forks and lance speed; pressed not held controls burst and Pulse', () => {
  const s = ship(),
    m = sortie();
  s.rig.fork = 2;
  s.rig.lance = 3;
  s.rig.coil = 2;
  tick(s, m);
  expect(s.bolts.map((b) => b.vx)).toEqual([0, -104, 104]);
  tick(s, m, 8);
  expect(s.bolts).toHaveLength(4);
  s.charge = cost(s);
  s.seeds.push({ x: 40, y: 40, vx: 0, vy: 200 });
  tick(s, m, 1, { held: { a: true, b: true }, pressed: {} });
  expect([s.boost, s.safe, s.charge, s.seeds.length]).toEqual([0, 0, cost(s), 1]);
  tick(s, m, 1, { held: {}, pressed: { a: true, b: true } });
  expect([s.boost, s.safe, s.charge, s.seeds.length]).toEqual([12, .75, 0, 0]);
  s.charge = cost(s);
  tick(s, m, 720, { held: { a: true, b: true }, pressed: {} });
  expect([s.boost, s.safe, s.charge]).toEqual([0, 0, cost(s)]);
});

test('shots hit the nearest living hull once, bursts stack neither points nor collision damage', () => {
  const s = ship(),
    m = sortie([{ kind: 'vee', x: 240, at: 0 }]);
  tick(s, m);
  const e = s.enemies[2];
  s.bolts = [straight(e.x, e.y), straight(e.x, e.y)];
  tick(s, m);
  expect([s.enemies.length, s.bolts.length, s.score, s.kills, s.charge]).toEqual([4, 1, 100, 1, 1]);
  s.seeds = [256, 224, 256.01].map((x) => ({ x, y: s.y, vx: 0, vy: 0 }));
  tick(s, m);
  expect(s.hull).toBe(5);
  expect(s.seeds).toHaveLength(1);
  s.safe = 0;
  s.hull = 1;
  s.seeds[0].x = 255;
  expect(tick(s, m)).toBe('down');
  expect(s.hull).toBe(0);
});

test('body contact uses a small pilot core and larger tank and boss radii', () => {
  for (const kind of ['vee', 'wall'] as const) {
    const m = sortie([{ kind, at: 0, x: 240 }]),
      s = ship();
    s.y = 440;
    s.x = 458;
    tick(s, m, 170);
    const e = s.enemies.find((e) => (kind === 'wall' ? e.kind === 'tank' : e.kind === 'beetle'))!;
    s.safe = 0;
    s.hull = 6;
    s.seeds = [];
    s.bolts = [];
    s.x = e.x;
    s.y = e.y + (kind === 'wall' ? 34 : 29);
    tick(s, m);
    expect(s.hull).toBe(5);
  }
  const s = ship(true);
  s.y = 120;
  tick(s);
  expect(s.hull).toBe(5);
});

test('warning lanes, moving safe gap, rock contact and single-use capped repairs', () => {
  const s = ship();
  s.hazards = [{ x: 240, y: 0, age: -0.1, kind: 'vent', r: 36 }];
  tick(s, sortie(), 5);
  expect(s.hull).toBe(6);
  tick(s, sortie(), 2);
  expect(s.hull).toBe(5);
  s.safe = 0;
  s.hazards = [{ x: 240, y: s.y, age: 2, kind: 'gate', r: 80 }];
  s.x = 309;
  tick(s);
  expect(s.hull).toBe(5);
  s.x++;
  tick(s);
  expect(s.hull).toBe(4);
  s.safe = 0;
  s.hazards = [{ x: s.x, y: s.y, age: 2, kind: 'rock', r: 30 }];
  tick(s);
  expect(s.hull).toBe(3);
  s.rig.shell = 1;
  s.hull = 6;
  s.hazards = [0, 1].map(() => ({ x: s.x, y: s.y, age: 2, kind: 'repair', r: 24 }));
  tick(s);
  expect(s.hull).toBe(maxHull(s));
  expect(s.hazards).toHaveLength(0);
});

function warning(kind: Tactic) {
  const s = ship(true),
    m = sortie([], [kind]);
  s.x = 130;
  tick(s, m, 75);
  expect(s.tell?.kind).toBe(kind);
  expect(s.tell!.age).toBeLessThan(0);
  expect(s.seeds).toHaveLength(0);
  expect(s.hull).toBe(6);
  return { s, m };
}
test('fans and rings lock the exact marked pilot position before firing once', () => {
  for (const kind of ['fan', 'ring'] as const) {
    const { s, m } = warning(kind);
    s.x = 430;
    tick(s, m, 54);
    expect(s.tell!.x).toBe(130);
    expect(s.seeds).toHaveLength(kind === 'fan' ? 5 : 12);
    expect(s.seeds.some((b) => b.vx < 0 && b.vy > 0)).toBe(true);
  }
});
test('lance hits a full column including the hero radius; rush returns along its locked ray', () => {
  for (const dx of [38, 39]) {
    const { s, m } = warning('lance');
    s.x += dx;
    s.y = 300;
    tick(s, m, 54);
    expect(s.hull).toBe(dx === 38 ? 5 : 6);
  }
  const { s, m } = warning('rush');
  const start = s.enemies[0].x;
  tick(s, m, 100);
  expect(s.hull).toBe(5);
  expect(s.enemies[0].y).toBeGreaterThan(590);
  while (s.tell) tick(s, m);
  expect(s.enemies[0].x).toBeCloseTo(start, 5);
  expect(s.enemies[0].y).toBeLessThan(150);
});
test('charge on the shield, Pulse through it, clear on core kill even with guards alive', () => {
  const { s, m } = warning('guard');
  tick(s, m, 54);
  const boss = s.enemies[0];
  expect(s.enemies.filter((e) => e.kind === 'guard')).toHaveLength(2);
  s.bolts = Array.from({ length: cost(s) }, () => straight(boss.x, boss.y));
  tick(s, m);
  expect([boss.hp, s.charge]).toEqual([boss.max, cost(s)]);
  boss.hp = 1;
  s.bolts = [straight(boss.x, boss.y)];
  expect(tick(s, m, 1, { held: {}, pressed: { b: true } })).toBe('clear');
  expect([s.score, s.kills, s.open]).toEqual([1000, 1, 3]);
});

test('a kill as the hook enters from above the field leaves a restorable burst', () => {
  const s = ship();
  s.bolts = [straight(180, -7)];
  tick(s, sortie([{ kind: 'hook', at: 0, x: 180 }]));
  expect(s.kills).toBe(1);
  expect(s.fx[0].y).toBeLessThan(-8);
  expect(validFlight(JSON.parse(JSON.stringify(s)))).toBe(true);
});

test('nested save validation rejects unexpected, sparse, non-finite and out-of-range data', () => {
  const { s, m } = warning('ring');
  tick(s, m, 54);
  expect(validFlight(s)).toBe(true);
  for (const change of [
    { x: 21 },
    { y: 717 },
    { vx: Infinity },
    { boost: 12.01 },
    { open: -1 },
    { time: NaN },
    { safe: 90 },
    { charge: 9 },
    { attack: 8 },
    { cooldown: 0.16 },
    { kills: -1 },
    { hull: 7 },
    { tell: { ...s.tell, kind: 'constructor' } },
    { tell: { ...s.tell, age: 5 } },
    { fx: [{ x: 0, y: 2, life: 0.1, hot: 1 }] },
    { hazards: [null] },
    { enemies: [] },
    { enemies: [...s.enemies, ...s.enemies] },
    { enemies: [{ ...s.enemies[0], hp: 0 }] },
    { enemies: [{ ...s.enemies[0], fire: Infinity }] },
    { bolts: [{ ...s.bolts[0], vx: '0' }] },
    { seeds: [{ ...s.seeds[0], other: 1 }] },
    { seeds: new Array(1) },
    { seeds: Array(37).fill(s.seeds[0]) },
    { seeds: [{ ...s.seeds[0], vy: NaN }] },
  ])
    expect(validFlight({ ...s, ...change } as Patrol)).toBe(false);
  const f = ship();
  tick(
    f,
    sortie([
      { kind: 'vee', at: 0, x: 90 },
      { kind: 'vent', at: 0, x: 390 },
    ]),
  );
  expect(validFlight(f)).toBe(true);
  expect(validFlight({ ...f, hazards: [{ ...f.hazards[0], r: -1 }] })).toBe(false);
  for (const path of ['__proto__', ['vee'], { toString: null }]) {
    expect(validFlight({ ...f, enemies: [{ ...f.enemies[0], path }] } as unknown as Patrol)).toBe(false);
  }
});

test('full spreads stay compact and deterministic through save/resume and every formation', () => {
  const s = ship();
  s.level = 2;
  s.hull = maxHull(s);
  s.mission = 9;
  s.rig.fork = 3;
  s.rig.lance = 3;
  const paths = ['vee', 'hook', 'braid', 'wall', 'pincer', 'escort'] as const;
  const threats = ['rock', 'gate', 'repair', 'vent'] as const;
  const m = sortie(
    paths.flatMap((kind, i) => [
      { kind, at: i * 4, x: i % 2 ? 90 : 390 },
      { kind: threats[i % 4], at: i * 4 + 2, x: 220 },
    ]),
  );
  let copy = structuredClone(s),
    max = 0;
  for (let i = 0; i < 28 * 60; i++) {
    s.x = copy.x = 240 + 194 * Math.sin(i * 0.025);
    s.y = copy.y = 716;
    s.safe = copy.safe = 1;
    const input: FlightInput = { held: {}, pressed: { a: i % 720 === 0 } };
    tick(s, m, 1, input);
    tick(copy, m, 1, input);
    if (i % 10 === 0) {
      const json = JSON.stringify(copy);
      max = Math.max(max, json.length);
      copy = JSON.parse(json);
      expect(validFlight(copy)).toBe(true);
    }
  }
  expect(copy).toEqual(s);
  expect(max).toBeLessThan(15000);
});

test('crown plates deflect side volleys and Pulse cannot indefinitely recharge itself', () => {
  const { s, m } = warning('fan');
  const boss = s.enemies[0];
  s.rig.fork = 1;
  s.bolts = [-104, 0, 104].map(vx => ({ ...straight(boss.x, boss.y), vx }));
  const before = boss.hp;
  tick(s, m);
  expect(boss.hp).toBe(before - 1);
  expect(s.charge).toBe(1);
  s.charge = cost(s);
  s.bolts = [straight(boss.x, boss.y)];
  tick(s, m, 1, { held: {}, pressed: { b: true } });
  expect(s.charge).toBe(0);
  expect(boss.hp).toBe(before - 2);
});

test('cover intercepts bolts and seeds; the fourth impact shatters, the fifth passes through', () => {
  const s = ship();
  s.cooldown = .15;
  s.hazards = [{ kind: 'rock', x: 240, y: 300, r: 30, age: 2 }]; // review save
  s.bolts = [straight(240, 300)];
  s.seeds = [{x:240,y:300,vx:0,vy:120}];
  tick(s);
  expect([s.seeds.length,s.bolts.length,s.hazards[0]?.hp]).toEqual([0,0,2]);
  s.bolts = Array.from({length:3}, () => straight(240, 300));
  tick(s);
  expect([s.hazards.length,s.bolts.length,s.charge,s.score,s.kills]).toEqual([0,1,0,0,0]);
  expect(s.fx.some(f=>f.hot)).toBeTrue();
});

test('a moving rock catches grazing shots between frames; a broken rock cannot ram or block', () => {
  const s = ship();
  s.cooldown = .15;
  s.hazards = [{kind:'rock',x:240,y:300,age:2,r:30,hp:1}];
  s.bolts = [straight(273.9,295)];
  tick(s);
  expect(s.bolts).toHaveLength(0);
  expect(s.hazards).toHaveLength(0);
  s.hazards = [{kind:'rock',x:s.x,y:s.y,age:2,r:30,hp:1}];
  s.bolts = [straight(s.x,s.y)];
  s.seeds = [{x:s.x,y:s.y,vx:0,vy:120}];
  tick(s);
  expect(s.hazards).toHaveLength(0);
  expect(s.hull).toBe(5);
});

test('each shot stops on the first face, regardless of array order, including at the wall', () => {
  const s = ship();
  s.cooldown = .15;
  s.hazards = [260,280].map(y=>({kind:'rock',x:23,y,r:30,age:2,hp:2}));
  s.bolts = [straight(23,272)];
  tick(s);
  expect(s.hazards.map(h=>h.hp)).toEqual([2,1]);
  s.seeds = [{x:23,y:272,vx:0,vy:130}];
  tick(s);
  expect(s.hazards.map(h=>h.hp)).toEqual([1,1]);
});

test('drifting Surge and Aegis require cockpit contact and expire on the exact tick', () => {
  for (const kind of ['surge','aegis'] as const) {
    const s = ship();
    const m = sortie([{kind,at:0,x:125}]);
    tick(s,m,90);
    const h=s.hazards[0];
    expect(h?.kind).toBe(kind);
    expect(h.x).not.toBe(125);
    expect(s.power).toBeNull();
    s.x=h.x; s.y=h.y;
    tick(s,m);
    const duration=kind==='surge'?6:5;
    expect(s.power).toEqual({kind,left:duration});
    expect(s.hazards).toHaveLength(0);
    s.seeds=[{x:s.x,y:s.y,vx:0,vy:120}];
    s.y=620;
    tick(s,m,59);
    if(kind==='aegis') expect(s.hull).toBe(6);
    else expect(s.bolts.filter(b=>!b.vx).length).toBeGreaterThan(4);
    tick(s,m,duration*60-60);
    expect(s.power?.left).toBeCloseTo(dt);
    tick(s,m);

    expect(s.power).toBeNull();
  }
});

test('mine stops before detonation; courier grants Pulse charge but cannot harm the hull', () => {
  const s = ship();
  tick(s,sortie([{kind:'mine',at:0,x:240}]),181);
  const mine=s.hazards[0];
  expect(mine?.kind).toBe('mine');
  const {x,y}=mine;
  s.x=x;s.y=y;
  tick(s,sortie(),45);
  expect([mine.x,mine.y,s.hull]).toEqual([x,y,6]);
  tick(s,sortie(),15);
  expect([s.hazards.length,s.hull]).toEqual([0,5]);
  s.hazards=[{kind:'courier',x,y,r:18,age:2}];
  tick(s);
  expect([s.charge,s.hull,s.hazards.length]).toEqual([2,5,0]);
});

test('six offensive fittings no longer multiply a one-second volley tenfold', () => {
  const s=ship();
  s.rig.fork=s.rig.lance=3;
  s.y=716;
  tick(s,sortie(),60);
  expect(s.bolts.length).toBeLessThanOrEqual(17);
  expect(s.bolts.filter(b=>!b.vx).length).toBeGreaterThan(7);
  expect(s.bolts.some(b=>b.vx>0)).toBeTrue();
});

test('a killing bolt opens the line immediately for the next one, but solid cover wins a tie', () => {
  const s = ship();
  const m = sortie([{kind:'vee', at:0, x:240}]);
  tick(s,m,55);
  const e = s.enemies[2];
  s.kills = s.score = s.charge = 0; // isolate this pair from earlier autofire
  s.cooldown = .15;
  s.hazards = [{kind:'rock', x:e.x, y:e.y, age:1, r:30, hp:1}];
  s.bolts = [straight(e.x,e.y), straight(e.x,e.y)];
  tick(s,m);
  expect([s.hazards.length,s.kills,s.charge,s.bolts.length]).toEqual([0,1,1,0]);
  s.hazards = [{kind:'rock', x:s.x, y:s.y, age:2, r:30, hp:1}];
  s.seeds = [{x:s.x,y:s.y,vx:0,vy:0}];
  tick(s,m);
  expect([s.hazards.length,s.hull]).toEqual([0,6]);
});

test('clipped and angled fire hits cover before leaving the field; both edges save', () => {
  for(const sign of [-1,1]) {
    const x=sign<0 ? -7 : 487, s=ship();
    s.rig.fork=3;
    s.cooldown=.15;
    s.hazards=[{kind:'rock',x:sign<0?22:458,y:130,age:1,r:30,hp:2}];
    s.bolts=[{...straight(x,130),vx:sign*312}];
    s.seeds=[{x,y:130,vx:sign*350,vy:0}];
    tick(s);
    expect([s.hazards.length,s.seeds.length,s.bolts.length]).toEqual([0,0,0]);
    expect(validFlight(s)).toBeTrue();
  }
});

test('a volley still sees a live guard but not the guard killed one bolt earlier', () => {
  const {s,m}=warning('guard');
  tick(s,m,54);
  const [boss, g]=s.enemies;
  s.enemies=[boss,g];
  g.hp=1;
  s.cooldown=.15;
  s.bolts=[straight(boss.x,boss.y),straight(g.x,g.y),straight(boss.x,boss.y)];
  tick(s,m);
  expect([boss.hp,s.kills,s.enemies.length]).toEqual([boss.max-1,1,1]);
});

test('a second badge replaces rather than stacks; no free extension from Overdrive', () => {
  const s=ship();
  s.power={kind:'aegis',left:2};
  s.hazards=[{kind:'surge',age:2,x:s.x,y:s.y,r:24}];
  tick(s);
  expect(s.power).toEqual({kind:'surge',left:6});
  s.seeds=[{x:s.x,y:s.y,vx:0,vy:0}];
  tick(s,sortie(),1,{held:{},pressed:{a:true}});
  expect(s.hull).toBe(5);
  expect(s.power?.left).toBeLessThan(6);
  expect(s.boost).toBe(0);
});

test('rate and coverage grow at every rank; even full permanent guns trail a bare Surge', () => {
  function count(fork:number,lance:number,surge=false){
    const s=ship();
    s.rig.fork=fork; s.rig.lance=lance;
    s.y=716;
    if(surge) s.power={kind:'surge',left:6};
    let shots=0,center=0;
    for(let i=0;i<360;i++) {
      tick(s);
      shots+=s.bolts.length;
      center+=s.bolts.filter(b=>!b.vx).length;
      s.bolts=[];
    }
    return {shots,center};
  }
  expect([0,1,2,3].map(n=>count(n,0).shots)).toEqual([40,56,68,80]);
  expect([0,1,2,3].map(n=>count(0,n).center)).toEqual([40,42,44,45]);
  expect(count(3,3)).toEqual({shots:91,center:45});
  expect(count(0,0,true)).toEqual({shots:120,center:120});
});

test('pulse clears the field but cannot pay for another shield during the escape window', () => {
  const s=ship();
  s.charge=cost(s);
  const m=sortie([{kind:'vee',x:240,at:0}]);
  tick(s,m);
  const e=s.enemies[2];
  s.bolts=[straight(e.x,e.y)];
  tick(s,m,1,{held:{},pressed:{b:true}});
  expect([s.kills,s.charge,s.safe]).toEqual([1,0,.75]);
});

test('solid hostile cover blocks a seed before the pilot; the reverse order hurts only the pilot', () => {
  for (const y of [524,668]) {
    const s=ship();
    s.cooldown=.15;
    s.hazards=[{kind:'rock',x:s.x,y,age:3,r:30,hp:4}];
    s.seeds=[{x:s.x,y:529,vx:0,vy:340}];
    tick(s,sortie(),15);
    expect(s.hull).toBe(y===524?6:5);
    expect(s.seeds).toHaveLength(0);
  }
});
