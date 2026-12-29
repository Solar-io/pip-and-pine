// Shared contract for the circuit, drivers and toy workshop. Distances are metres,
// time in seconds, lanes increase to the right, and 1 is the right edge of the road.
export type Point = { x: number; y: number; z: number };
export type Face = { color: string; points: Point[] };
// Local mesh axes +x right, +y up, +z forward. Ground at y=0, pivot at road centre under kart.
export type Mesh = Face[];
export type Item = 'sting' | 'shield' | 'bramble' | 'drum' | 'kite' | 'owl' | null;
export interface Driver {
  distance: number;
  lane: number;
  speed: number;
  steer: number;
  boost: number; // seconds remaining
  charge: boolean; // stored boost, ready to use
  meter?: number; // 0..1 toward the next stored boost; absent in older saves
  drift: number; // 0..1, release for boost
  air: number; // current height above road, metres
  flight: number; // remaining jump time
  stun: number; // spin / recovery seconds
  shield: number; // remaining protection
  item: Item;
  threat: number; // inbound Sting, seconds to impact or zero
  cooldown: number; // contacts
}
export interface Grid extends Driver {
  version: 3;
  course: number; // zero based
  tier: number; // 0,1,2
  time: number;
  rivals: Driver[];
  action: { flash: number; message: string };
  // Collected pickups: [feature index on this course, seconds until it returns].
  taken?: [number, number][];
  // Bramble patches [distance, lane, seconds left], the drum ring [distance, lane, seconds]
  // and the owl in flight [target driver, seconds to landing, lane]. Absent in older saves.
  drops?: [number, number, number][];
  ring?: [number, number, number];
  owl?: [number, number, number];
}
export const drivers = (s: Grid): Driver[] => [s, ...s.rivals];
export const rank = (s: Grid) => 1 + s.rivals.filter((r) => r.distance > s.distance).length;
export const places = ['–', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
// Only these fields enter the renderer. A ghost is not a racing driver.
export interface Ghost {
  distance: number;
  lane: number;
  air: number;
}
export interface Workshop {
  kart(id: number, detail: boolean): Mesh; // id 0 = player, 1..7 = opponents, 8 = ghost. ~2.5m wide, 3.2m long, 2.8m tall
  hud(c: CanvasRenderingContext2D, s: Grid, width: number, ghost?: Ghost): void;
}
