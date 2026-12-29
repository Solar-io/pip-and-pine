import type { Input } from '../contract';
import { fields, int, num } from './kit';

export const dirs = [-13,13,-1,1];
export const x = (i:number) => i%13*40+20;
export const y = (i:number) => Math.floor(i/13)*40+20;
export const border = (i:number) => i<13 || i>=156 || i%13===0 || i%13===12;
export function direction({pressed,held}:Input) {
  for(const keys of [pressed,held]) {
    if(keys.up) return -13;
    if(keys.down) return 13;
    if(keys.left) return -1;
    if(keys.right) return 1;
  }
  return 0;
}
// A step commits to an adjacent tile. Keep the latest tap through the next junction.
export type Walker = { tile:number; dir:number; left:number; queued:number };
export function walker(tile:number):Walker { return {tile,dir:0,left:0,queued:0} }
export function walkable(w:Walker,open:(i:number)=>boolean) {
  return int(w.tile,14,154) && open(w.tile) && num(w.left,0,1) &&
    [0,...dirs].includes(w.queued) && [0,...dirs].includes(w.dir) &&
    (!w.left || (w.dir!==0 && open(w.tile+w.dir)));
}
export function isWalker(w:Walker,open:(i:number)=>boolean) {
  return fields(w,'tile dir left queued') && walkable(w,open);
}
export const wx = (w:Walker) => x(w.tile)+(1-w.left)*(w.left ? x(w.tile+w.dir)-x(w.tile) : 0);
export const wy = (w:Walker) => y(w.tile)+(1-w.left)*(w.left ? y(w.tile+w.dir)-y(w.tile) : 0);
export function move(w:Walker, distance:number) {
  w.left-=distance;
  if(w.left<1e-8) { w.tile+=w.dir; w.left=0 }
}
export function steer(w:Walker,input:Input,open:(tile:number)=>boolean,drift=false) {
  const d=direction(input);
  if(d) w.queued=d;
  if(w.left) return;
  const held=direction({held:input.held,pressed:{}});
  const next=[w.queued,held,drift ? w.dir : 0].find(k=>k && open(w.tile+k));
  if(next) {
    if(next===w.queued) w.queued=0;
    w.dir=next; w.left=1;
  } else if(!d) w.queued=0;
}
export function distances(start:number,open:(i:number)=>boolean) {
  const queue=[start], dist=Array<number>(169).fill(999);
  dist[start]=0;
  for(let i=0;i<queue.length;i++) {
    const at=queue[i];
    for(const d of dirs) if(open(at+d) && dist[at+d]===999) {
      dist[at+d]=dist[at]+1;
      queue.push(at+d);
    }
  }
  return dist;
}
