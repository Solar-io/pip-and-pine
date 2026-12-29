// A reproducible input pilot, not a human-duration or difficulty benchmark. No save edits.
// bun scripts/star-run.ts writes browser fixtures into .scratch/star-run/.
import { patrol } from '../src/patrol';
import { begin, choose } from '../src/patrol/route';
import { cost, flankVolley, maxHull, type Gear, type Level, type Patrol } from '../src/patrol/model';
import { decode, empty } from '../src/library';
import { games } from '../src/catalog';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const dir = '.scratch/star-run';
mkdirSync(dir, {recursive:true});
function save(s: Patrol, name: string) {
  const lib = empty();
  lib.slots['solo:star'] = { state:s, at:1, past:[] };
  const text = JSON.stringify(lib);
  assert.deepEqual(decode(text, games), lib);
  writeFileSync(`${dir}/${name}.json`, text);
}

// Evaluate a few reachable lateral lines, avoid predicted impacts and pursue an
// exposed target. Restrict thumb travel and aim updates, never teleport or adjust HP.
type Policy = 'seek' | 'ignore' | 'avoid';
function steer(s: Patrol, policy: Policy) {
  const boss = s.enemies.find(e => e.kind === 'boss');
  const guard = !s.open && s.enemies.find(e => e.kind === 'guard');
  const target = guard || boss || s.enemies.filter(e => e.y < s.y - 45)
    .sort((a, b) => b.y - a.y + Math.abs(s.x - a.x) - Math.abs(s.x - b.x))[0];
  const chase = target?.x ?? 240;
  let best = Infinity, dx = 0;
  for (let d = -40; d <= 40; d += 5) {
    const x = s.x + d;
    if (x < 22 || x > 458) continue;
    let risk = Math.abs(x - chase) / 2 + Math.abs(d) / 8;
    for (const h of s.hazards) {
      const gap = Math.abs(x - h.x);
      if (policy === 'avoid' && (h.kind === 'surge' || h.kind === 'aegis' || h.kind === 'courier') && h.y > s.y - 135 && h.y < s.y + 40) risk += 20 * Math.max(0, 65 - gap);
      if (policy === 'seek' && (h.kind === 'surge' || h.kind === 'aegis' || h.kind === 'courier') && h.y > 330 && h.y < s.y + 20) risk += gap * 2;
      if (h.kind === 'mine' && h.age > 2.6 && Math.abs(h.y - s.y) < 110) risk += 5 * Math.max(0, 115 - gap);
      if (h.kind === 'gate' && h.y > 220 && h.y < s.y + 20) risk += 4 * Math.max(0, gap - h.r + 25);
      if (h.kind === 'vent') risk += 6 * Math.max(0, h.r + 32 - gap);
      if (h.kind === 'repair' && h.y > 280 && h.y < s.y + 12 && s.hull < maxHull(s)) risk += gap * 1.5;
      if (h.kind === 'rock' && h.y > s.y - 200 && h.y < s.y + 42) risk += 5 * Math.max(0, h.r + 28 - gap);
    }
    if (s.tell?.kind === 'lance' || s.tell?.kind === 'rush') risk += 7 * Math.max(0, 92 - Math.abs(x - s.tell.x));
    for (const b of s.seeds) {
      const t = (s.y - b.y) / b.vy;
      if (t >= -.08 && t < .42) risk += 8 * Math.max(0, 36 - Math.abs(x - b.x - t * b.vx));
    }
    for (const e of s.enemies) if (e.y > s.y - 132 && e.y < s.y + 50) risk += 5 * Math.max(0, 66 - Math.abs(e.x - x));
    if (risk < best) { best = risk; dx = d; }
  }
  return dx;
}
function fly(name: string, level: Level, plan: Gear[], policy: Policy, capture = false) {
  const s = begin(level);
  let maxBytes = 0, losses = 0, retries = 0, last = '', min = s.hull;
  const saved = new Set<string>();
  let lateVolleys = 0, lateBolts = 0, powered = 0, unpowered = 0, surgeFrames = 0, shieldFrames = 0;
  const caught = { surge:0, aegis:0, courier:0 };
  let lateDamage = 0, lateCrossings = 0;

  const once = (name:string) => {
    if (!capture || saved.has(name)) return;
    save(s, name);
    saved.add(name);
  };
  for (let frame=0; frame < 160000; frame++) {
    const key = `${s.mission}:${s.phase}`;
    if (key !== last || frame % 60 === 0) {
      const bytes = JSON.stringify(s);
      if (!patrol.valid(JSON.parse(bytes))) {
        writeFileSync(`${dir}/invalid.json`,bytes);
        throw Error(`Invalid save ${key} @ ${s.time}`);
      }
      maxBytes = Math.max(maxBytes, bytes.length);
      if (last !== key) console.log(name,key,'hull',s.hull,'min',min,'score',s.score,'kills',s.kills,'frame',frame);
      last = key;
    }
    if (s.phase === 'won') {
      assert.equal(s.records[level].cleared,10);
      assert.equal(s.mission,9);
      if (policy === 'avoid') assert.deepEqual(caught, { surge:0, aegis:0, courier:0 });
      if (policy === 'seek') assert(caught.surge && caught.aegis && caught.courier);
      assert.equal(lateCrossings, 4);
      console.log('CLEARED',name,s.rig,s.records[level],{losses,maxBytes,caught,lateDamage,lateCrossings,lateVolleys,lateBolts,powered,unpowered,surgeFrames,shieldFrames});
      save(s,'won-'+name);
      return;
    }
    if (s.phase === 'dock') {
      const gear = plan[s.mission];
      choose(s, gear);
      assert.equal(s.phase as string,'flight');
      retries=0;
      min=s.hull;
      continue;
    }
    if (s.phase === 'down') {
      if (++retries > 4) throw Error(`Blocked ${name} at ${key}`);
      losses++;
      choose(s,s.checkpoint?'retry':'restart');
      continue;
    }
    if (s.phase === 'flight' && s.time >= 2.6) once('world'+(s.mission+1));
    if (s.phase === 'boss' && s.mission === 0 && s.time >= .8) once('boss');
    if (s.phase === 'boss' && s.mission === 9 && s.time > .4 && s.enemies.some(e=>e.kind==='boss'&&e.hp<e.max*.35)) once('last');
    if (s.phase === 'flight') {
      for (const h of s.hazards) {
        if (h.kind === 'rock' && (h.hp ?? 4) < 4 && h.y > 125) once('cracked');
        if (h.kind === 'mine' && h.age > 3.2) once('fuse');
        if (h.kind === 'courier' && h.y > 260) once('courier');
        if (h.kind === 'surge' || h.kind === 'aegis') {
          if (h.y > 245) once(h.kind);
          if (Math.hypot(s.x-h.x, s.y-h.y) <= 54 && Math.hypot(s.x-h.x, s.y-h.y) > 34) once('catch-'+h.kind);
        }
      }
      if (s.power && s.power.left > 3) once('active-'+s.power.kind);
      if (s.power && s.power.left < .85) once('expire-'+s.power.kind);
    }
    const act = frame%8===0;
    const pressed = { a: act && !s.boost, b: act && !s.safe && s.charge >= cost(s) && !!(s.seeds.length || s.tell || s.hazards.length) };
    const cargo = s.hazards.filter(h => h.kind === 'surge' || h.kind === 'aegis' || h.kind === 'courier');
    const hull = s.hull, volley = s.volley, late = s.phase === 'flight' && s.mission >= 6;
    patrol.tick(s,{ held:pressed, pressed, dragX:act?[steer(s,policy)]:[] },1/60);
    if (late && s.phase === 'flight' && s.volley !== volley) {
      lateVolleys++;
      lateBolts += flankVolley(s.rig.fork, volley ?? 0) ? 3 : 1;
      if (s.power) powered++; else unpowered++;
    }
    if (late && s.power?.kind === 'surge') surgeFrames++;
    if (late && s.power?.kind === 'aegis') shieldFrames++;
    if (late && s.hull < hull) lateDamage += hull - s.hull;
    if (late && (s.phase as string) === 'boss') lateCrossings++;
    for (const h of cargo) if (h.y <= 792 && !s.hazards.includes(h) && s.phase === 'flight') {
      if (h.kind === 'surge' || h.kind === 'aegis' || h.kind === 'courier') caught[h.kind]++;
    }
    min=Math.min(min,s.hull);
  }
  throw Error('No ending: '+name);
}
const wings: Gear[] = ['fork','fork','lance','shell','lance','coil','lance','fork','coil'];
const armor: Gear[] = ['shell','coil','shell','coil','shell','coil','lance','lance','lance'];
fly('wings',0,wings,'seek',true);
fly('armor',1,armor,'ignore');
fly('wings-dry',0,wings,'avoid');
for (const level of [0,1,2] as const) {
  const s = begin(level);
  for (let n = 0; n < 7200 && s.phase !== 'down' && s.phase !== 'dock'; n++)
    patrol.tick(s,{held:{},pressed:{}},1/60);
  console.log('Idle',level,s.phase,s.time,s.hull);
  assert.equal(s.phase,'down');
}

// Legal max gun loadout, fixed 60 Hz, no steering or ability presses.
// Re-use the reached flight rather than forging a tier, fitting or record.
const endgame = decode(await Bun.file(`${dir}/world10.json`).text(), games).slots['solo:star'].state as Patrol;
assert.equal(endgame.rig.fork, 3);
assert.equal(endgame.rig.lance, 3);
for (let n=0; n<6000 && endgame.phase === 'flight'; n++) patrol.tick(endgame,{held:{},pressed:{}},1/60);
console.log('Idle with max guns', endgame.phase, endgame.time, endgame.hull);
assert.equal(endgame.phase, 'down');
