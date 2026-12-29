import type { Input, Key } from '../contract';

export type Ink = CanvasRenderingContext2D;
export type Point = { x: number; y: number };
export const pine = '#123933', ivory = '#fff5d9', gold = '#ffc453', orange = '#fe683b', mint = '#75edc6';
export const arrows = { left:'Left', right:'Right', up:'Up', down:'Down' };
export function down(i: Input, k: Key) { return i.held[k] || i.pressed[k] }
export const clamp = (v:number, min:number, max:number) => Math.max(min, Math.min(max,v));
export const decay = (v:number, dt:number) => Math.max(0,v-dt);
export function num(v:unknown, min:number, max:number) {
  return typeof v === 'number' && v >= min && v <= max;
}
export function int(v:unknown, min:number, max:number) { return num(v,min,max) && Number.isInteger(v) }
export function list(v:unknown, max:number, ok:(v:any)=>boolean, min=0) {
  return Array.isArray(v) && v.length >= min && v.length <= max && v.every(ok);
}
// Reject unexpected fields as well as missing ones, including inside entity lists.
export function fields(v:any, keys:string):boolean {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const names = keys.split(' ');
  return Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v,k));
}
export type Burst = Point & { life:number; hot:boolean };
export type Scene = { time:number; fx:Burst[] };
export function scene(s:Scene) {
  return num(s.time,0,86400) && list(s.fx,48,f => fields(f,'x y life hot') && num(f.x,-100,650) &&
    num(f.y,-100,700) && num(f.life,0,.42) && typeof f.hot === 'boolean');
}
export function advance(s:Scene,dt:number) {
  s.time = Math.min(86400,s.time+dt);
  for (const f of s.fx) f.life -= dt;
  if (s.fx.length) s.fx = s.fx.filter(f=>f.life>0);
}
export function pop(s:Scene,x:number,y:number,hot=false) {
  if (s.fx.length >= 48) s.fx.shift();
  s.fx.push({x,y,hot,life:.42});
}
export function bursts(c:Ink,s:Scene) {
  for (const {x,y,life,hot} of s.fx) {
    const t=life/.42, r=36-28*t;
    c.globalAlpha=t;
    oval(c,x,y,r,r,'transparent',hot?orange:mint,3);
    for (let i=0;i<8;i++) oval(c,x+r*1.25*Math.sin(i*.785),y+r*1.25*Math.cos(i*.785),4*t,4*t,i%2?gold:ivory);
  }
  c.globalAlpha=1;
}
export function wash(c:Ink,h:number,top:string,bottom:string,w=480) {
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,top); g.addColorStop(1,bottom);
  c.fillStyle=g; c.fillRect(0,0,w,h);
}
export function box(c:Ink,x:number,y:number,w:number,h:number,r:number,color:string) {
  c.beginPath(); c.roundRect(x,y,w,h,r); c.fillStyle=color; c.fill();
}
export function oval(c:Ink,x:number,y:number,rx:number,ry:number,color:string,edge?:string,width=2,angle=0) {
  c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,Math.PI*2); c.fillStyle=color; c.fill();
  if (edge) { c.strokeStyle=edge; c.lineWidth=width; c.stroke() }
}
export function line(c:Ink,color:string,w:number,...p:number[]) {
  c.beginPath(); c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
  c.strokeStyle=color; c.lineWidth=w; c.lineCap='round'; c.lineJoin='round'; c.stroke();
}
export function poly(c:Ink,color:string,...p:number[]) {
  c.beginPath(); c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
  c.closePath(); c.fillStyle=color; c.fill();
}
export function gleam(c:Ink,x:number,y:number,r:number,color=ivory) {
  poly(c,color,x,y-r,x+r*.28,y-r*.24,x+r*.8,y,x+r*.28,y+r*.24,x,y+r,x-r*.28,y+r*.24,x-r*.8,y,x-r*.28,y-r*.24);
}
export function eyes(c:Ink,x:number,y:number,d:number,color=pine) {
  for(const side of [-1,1]) oval(c,x+d*side,y,2.1,3.2,color);
}
