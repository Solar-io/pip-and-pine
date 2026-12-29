import { expect, test } from 'bun:test';
import { action } from '../src/action';
import { star } from '../src/action/star';
import { fuse } from '../src/action/fuse';
import { oneYard } from './fuse-kit';
import { brook } from '../src/action/brook';
import { start } from '../scripts/brook-balance';
import { distances, walker } from '../src/action/grid';
import type { Cabinet, Keys } from '../src/contract';

function run<S>(g:Cabinet<S>,s:S,ticks:number,held:Keys={},pressed:Keys={}) {
  for(let i=0;i<ticks;i++) g.tick(s,{held,pressed:i?{}:pressed},1/60);
}

for(const g of action) {
  test(`${g.name}: save, resume, malformed imports and deterministic controls`,()=>{
    const s=g.initial();
    expect(g.valid(s)).toBe(true);
    expect(g.result(s)).toBeNull();
    for(const bad of [null,[],{},false,{...s,time:Infinity},{...s,fx:Array(49).fill(null)},
      {...s,fx:[{x:3,y:4,life:1,hot:true}]},{...s,unknown:'field'}]) expect(g.valid(bad)).toBe(false);
    for(let i=0;i<32 && !g.result(s);i++) {
      const keys={a:i%3===0,b:i%4===0,[['up','left','right','down'][i%4]]:true};
      run(g,s,11,keys);
      const json=JSON.stringify(s);
      expect(json.length).toBeLessThan(15000);
      const copy=JSON.parse(json);
      expect(g.valid(copy)).toBe(true);
      run(g,s,3); run(g,copy,3);
      expect(copy).toEqual(s);
    }
    expect(g.initial()).not.toEqual(s);
  });
}

test('pulse clears nearby seeds; breach takes hull; last beetle advances a wave',()=>{
  const s=star.initial();
  expect(star.valid({...s,swarm:[s.swarm[0],s.swarm[0]]})).toBe(false);
  s.charge=6; s.safe=0; s.seeds=[{x:240,y:501,vx:0}];
  run(star,s,1,{}, {b:true});
  expect([s.charge,s.hull,s.seeds.length]).toEqual([0,4,0]);
  for(let wave=1;wave<=3;wave++) {
    s.swarm=[{slot:7,hp:1}];
    s.scroll=380; run(star,s,1);
    expect(s.hull).toBe(4-wave);
    s.time=0; s.bolts=[{x:240+(1-wave)*27.5+42*Math.sin(.43),y:122}];
    run(star,s,1);
    expect(star.valid(s)).toBe(true);
    expect(s.wave).toBe(Math.min(3,wave+1));
  }
  expect(star.result(s)).toBeTruthy();
});

test('firepots chain, stop at crates, spare a courier around a corner and eliminate bots',()=>{
  const s=oneYard();
  expect(fuse.valid({...s,yard:'.'.repeat(169)})).toBe(false);
  s.charges=[{tile:14,owner:0,fuse:.01},{tile:15,owner:0,fuse:2}];
  s.crew=[walker(29),walker(14),walker(15),null];
  expect(fuse.valid(s)).toBe(true);
  run(fuse,s,1);
  expect(s.charges).toHaveLength(0);
  expect(s.flame[16]).toBeGreaterThan(0); expect(s.yard[16]).toBe('.');
  expect(s.flame[17]).toBe(0); expect(s.flame[29]).toBe(0);
  expect(fuse.valid(s)).toBe(true); expect(fuse.result(s)).toBe('Last one standing!');
});

test('bots plant, flee, and knock out a stationary player before the bell',()=>{
  const s=oneYard(); run(fuse,s,100);
  expect(s.charges.length).toBeGreaterThan(0);
  expect(s.crew[1]?.tile).not.toBe(154);
  run(fuse,s,5200);
  expect(s.crew[0]).toBeNull(); expect(s.spare).toBeGreaterThan(0);
  expect(fuse.valid(s)).toBe(true);
});

test('a quick hop crosses one lane; a raft carries its rider and each mailbox accepts once',()=>{
  const s={...start(true),lives:3};
  run(brook,s,10,{}, {left:true});
  expect(s.x).toBe(180);
  expect(brook.valid({...s,row:0,dir:-13,leap:.5})).toBe(false);
  s.row=1; s.time=0; s.x=71;
  run(brook,s,10);
  expect(s.x).toBeGreaterThan(80);
  for(const x of [60,220,420]) {
    s.row=1; s.x=x; s.wait=0;
    run(brook,s,10,{}, {up:true});
    expect(brook.valid(s)).toBe(true);
    if(x===60) {
      s.row=1; s.x=x; s.wait=0;
      run(brook,s,1,{}, {up:true});
      expect(s.row).toBe(1);
    }
  }
  expect(s.mail).toBe(7); expect(brook.result(s)).toBeTruthy();
});

test('splashing into a gap and colliding with a truck cost one life each',()=>{
  const s=brook.initial(); s.lives=2; s.row=1; s.x=160;
  run(brook,s,1); expect(s.lives).toBe(1); expect(s.row).toBe(11);
  s.wait=0; s.row=10; s.x=260;
  run(brook,s,1); expect(s.lives).toBe(0); expect(brook.result(s)).toBeTruthy();
});
