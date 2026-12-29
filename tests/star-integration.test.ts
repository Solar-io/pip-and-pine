import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty } from '../src/library';
import { patrol } from '../src/patrol';
import { advanceRoute, begin, choose, missions } from '../src/patrol/route';
import { cost, maxHull, type Patrol } from '../src/patrol/model';

function stored(s: Patrol) {
  const book = empty();
  book.slots['solo:star'] = { at: 1, past: [], state: s };
  return decode(JSON.stringify(book), games).slots['solo:star'].state as Patrol;
}
const idle = {held:{}, pressed:{}};

test('Patrol: a full unattended sortie fails; the down screen freezes until an explicit retry', () => {
  for (const level of [0,1,2] as const) {
    const s = begin(level);
    for (let f=0; f<7200 && s.phase !== 'down'; f++) patrol.tick(s,idle,1/60);
    expect(s.phase).toBe('down');
    const snapshot = stored(s);
    for (let f=0; f<120; f++) patrol.tick(s,{held:{a:true},pressed:{b:true}},1/60);
    expect(s).toEqual(snapshot);
    expect(patrol.result(s)).toBeNull();
    choose(s,'restart');
    expect(s).toMatchObject({phase:'flight',score:0,kills:0,hull:maxHull(s),time:0});
    expect(stored(s)).toEqual(s);
  }
});

test('Patrol: a real flight crosses the boss checkpoint, spends one fitting, then rematches with its record', () => {
  let s = begin(0), retried = false;
  for (let f=0; f<10800 && s.phase !== 'dock'; f++) {
    if (s.phase === 'down') {
      expect(s.checkpoint).not.toBeNull();
      expect(retried).toBeFalse();
      choose(s,'retry');
      retried = true;
    }
    const boss = s.enemies.find(e=>e.kind==='boss');
    const x = boss ? (s.tell?.kind === 'lance' ? (s.tell.x<240 ? 400 : 80) : boss.x) : 240+155*Math.sin(s.time*1.7);
    const fire = { a: !s.boost, b: !s.safe && s.charge === cost(s) };
    const phase = s.phase;
    patrol.tick(s,{ held:fire, pressed:fire, dragX:[Math.max(-6,Math.min(6,x-s.x))] },1/60);
    if (phase !== s.phase || f % 137 === 0) s = stored(s);
  }
  expect(s.phase).toBe('dock');
  expect(s.checkpoint).not.toBeNull();
  expect(s.records[0].cleared).toBe(1);
  const points = s.score;
  choose(s,'lance'); choose(s,'shell');
  expect(stored(s)).toMatchObject({mission:1,phase:'flight',entry:points,rig:{lance:1,shell:0}});
  const game = games.find(g=>g.id==='star')!;
  const next = create(game,'solo',{at:3,past:[],state:s}).state as Patrol;
  expect(next).toMatchObject({mission:0, score:0, records:s.records});
  expect(next.records).not.toBe(s.records);
});

test('Patrol: a released backup cannot skip to a crown, buy equipment, or smuggle a nested shot', () => {
  const s = begin();
  for(let i=0;i<10;i++) patrol.tick(s,idle,1/60);
  expect(stored(s)).toEqual(s);
  for(const bad of [ {time:missions[0].duration}, {time:86400}, {mission:missions.length}, {rig:{...s.rig,coil:1}}, {phase:'boss'},
    {phase:'won'}, {bolts:[{x:42,y:240,vx:0,vy:-30,hp:2}]}, {records:[]}, {enemies:[null]},
    {level:3}, {seeds:[{x:-9999,y:400,vx:100,vy:1}]}, {checkpoint:{score:0,kills:0}},
  ]) expect(()=>stored({...s,...bad} as Patrol)).toThrow('Invalid game');
});


test('review save restores intact rocks and in-flight wide forks; first tick writes the new clock', () => {
  const s=begin();
  s.mission=3;
  s.records[1]={cleared:3,best:3500};
  s.rig.fork=3;
  s.entry=s.score=3500;
  s.time=3;
  s.hazards=[{kind:'rock',age:1,x:240,y:244,r:30}];
  s.bolts=[{x:240,y:276,vx:0,vy:-690},{x:70,y:210,vx:312,vy:-690}];
  delete s.power; delete s.volley;
  expect(()=>stored({...s,hazards:[{...s.hazards[0],hp:1}]})).toThrow();
  const review=stored(s);
  expect(review).toEqual(s);
  patrol.tick(review,idle,1/60);
  expect(stored(review)).toMatchObject({volley:1,power:null});
  expect(review.hazards.find(h=>h.kind==='rock')?.hp).toBe(3);
});

test('strict action save fields, frozen timers, and no powers at crown, retry or restart', () => {
  const s=begin();
  s.time=18;
  s.power={kind:'aegis',left:3.25};
  s.hazards=[{kind:'rock',hp:2,x:400,y:340,age:2,r:30}];
  const copy=stored(s);
  for(let n=0;n<90;n++) {
    patrol.tick(s,idle,1/60);
    patrol.tick(copy,idle,1/60);
  }
  expect(stored(copy)).toEqual(s);
  const rock=s.hazards.find(h=>h.kind==='rock')!;
  for(const change of [
    {power:{kind:'aegis',left:5.1}}, {power:{kind:'surge',left:0}}, {power:{kind:'toString',left:2}},
    {power:{kind:'surge',left:1,extra:1}}, {power:undefined}, {volley:undefined}, {volley:30}, {volley:.5},
    {hazards:[{...rock,hp:0}]}, {hazards:[{...rock,hp:5}]}, {hazards:[{...rock,hp:1.5}]},
    {hazards:[{...rock,kind:'mine',r:24}]}, {hazards:[{...rock,kind:'aegis',r:24}]},
  ]) expect(()=>stored({...s,...change} as Patrol)).toThrow();
  s.time=missions[0].duration;
  advanceRoute(s,'boss');
  expect(stored(s)).toMatchObject({phase:'boss',volley:0,power:null,hazards:[]});
  expect(()=>stored({...s,power:{kind:'surge',left:3}})).toThrow();
  s.hull=0;
  advanceRoute(s,'down');
  choose(s,'retry');
  expect(stored(s).power).toBeNull();
  s.hull=0;
  advanceRoute(s,'down');
  choose(s,'restart');
  expect(stored(s)).toMatchObject({phase:'flight',volley:0,power:null,hazards:[]});
});
