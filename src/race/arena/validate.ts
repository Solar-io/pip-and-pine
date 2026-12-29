import { farewell, kings, kingStays, maxDrops, noteTicks, powers, skins, type Depth } from './depth';
import { distance, levels, names, point, size, spacing, type Arena, type Point, type Swimmer } from './world';

function fields(value: unknown, count: number) {
  return !!value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === count;
}
function count(n: number, lo = 0, hi = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= lo && n <= hi;
}
function inside(p: Point) {
  return (
    Number.isFinite(p.x) && Number.isFinite(p.y) && Math.min(p.x, p.y) >= 0 && Math.max(p.x, p.y) <= size
  );
}

function validBody(r: Swimmer, shield: number) {
  if (
    !fields(r, 10) ||
    !inside(r) ||
    !Number.isFinite(r.angle) ||
    Math.abs(r.angle) > Math.PI ||
    !Number.isFinite(r.aim) ||
    Math.abs(r.aim) > Math.PI ||
    typeof r.boost !== 'boolean' ||
    !Number.isFinite(r.burn) ||
    r.burn < 0 ||
    r.burn >= 1 ||
    !Number.isInteger(r.burn * 16) ||
    !count(r.grace, 0, shield) ||
    !Number.isFinite(r.gap) ||
    // Earlier builds could save a rounding crumb just below zero.
    r.gap < -1e-9 ||
    r.gap >= spacing ||
    !count(r.length, 6) ||
    !Array.isArray(r.trail) ||
    r.trail.length > r.length
  )
    return false;
  let last: Point = r;
  for (const packed of r.trail) {
    if (!count(packed)) return false;
    const p = point(packed);
    // One sample interval of travel plus at most one of projection:
    // a shoreline fallback uses the actual head instead of backtracking.
    // Rounding both endpoints adds at most sqrt(2) world units.
    if (!inside(p) || distance(last, p) > (2 * spacing + 2) ** 2) return false;
    last = p;
  }
  return true;
}

function validDepth(d: Depth, records: Arena['records']) {
  if (
    !fields(d, 7) ||
    !count(d.beaten, 0, (1 << kings.length) - 1) ||
    !count(d.skin, 0, skins.length - 1) ||
    !skins[d.skin].earned(records, d.beaten) ||
    !count(d.due) ||
    !Array.isArray(d.drops) ||
    d.drops.length > maxDrops ||
    !d.drops.every(
      (p) => fields(p, 3) && count(p.x, 0, size) && count(p.y, 0, size) && count(p.kind, 0, powers.length - 1),
    ) ||
    !Array.isArray(d.buffs) ||
    d.buffs.length !== powers.length ||
    !d.buffs.every((n, i) => count(n, 0, powers[i].ticks)) ||
    !fields(d.note, 2) ||
    !count(d.note.id, 0, 9 + skins.length) ||
    !count(d.note.t, 0, noteTicks)
  )
    return false;
  const k = d.king;
  if (k === null) return true;
  return (
    fields(k, 4 + Number(Object.hasOwn(k, 'stay'))) &&
    (k.stay === undefined || count(k.stay, 0, kingStays + farewell)) &&
    count(k.id, 0, kings.length - 1) &&
    count(k.mode, 0, [0, 3, 2][k.id]) &&
    count(k.t, 0, 240) &&
    validBody(k.body, 0) &&
    k.body.length === kings[k.id].length
  );
}

// Check the compact representation in place: never allocate a trail based on a
// claimed length. Integer packing introduces at most sqrt(2) error per interval.
export function validArena(s: Arena) {
  const hasOpening = Object.hasOwn(s ?? {}, 'westOpening');
  const hasDepth = Object.hasOwn(s ?? {}, 'depth');
  if (
    !fields(s, 11 + Number(hasOpening) + Number(hasDepth)) ||
    (hasOpening && s.westOpening !== (s.level === 0)) ||
    s.kind !== 'creek-arena-v1' ||
    !count(s.level, 0, 2) ||
    !count(s.tick) ||
    !count(s.rng, 0, 0xffffffff) ||
    !count(s.score, 14) ||
    !count(s.lead, 0, Math.min(600, s.tick)) ||
    !count(s.lives, 0, 2) ||
    !['', 'bank', 'island', 'tail', 'rival'].includes(s.crash) ||
    (s.lives === 2) !== (s.crash === '') ||
    !Array.isArray(s.records) ||
    s.records.length !== levels.length ||
    !s.records.every((r) => fields(r, 2) && count(r.length) && count(r.crowns)) ||
    !Array.isArray(s.swimmers) ||
    s.swimmers.length !== names.length ||
    !Array.isArray(s.food) ||
    s.food.length > 440 ||
    !s.food.every((f) => fields(f, 3) && count(f.x, 0, size) && count(f.y, 0, size) && count(f.value, 1, 3))
  )
    return false;
  const record = s.records[s.level];
  if (record.length < s.score || (s.lead === 600 && !record.crowns)) return false;
  if (!s.swimmers.every((r, i) => validBody(r, i ? 45 : 90))) return false;
  if (hasDepth && !validDepth(s.depth!, s.records)) return false;
  return s.score >= s.swimmers[0].length;
}
