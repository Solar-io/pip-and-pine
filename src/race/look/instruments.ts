import { courses, finish, lap, sample, type Course } from '../circuit';
import { places, rank, type Ghost, type Grid } from '../grid';
import { teams } from './toys';
import { sparks, tailwind } from '../drive';

type Pen = CanvasRenderingContext2D;
const ink = '#112f30',
  cream = '#fff8dd',
  gold = '#ffcb49',
  ice = '#8eefff',
  red = '#ac2033';

function polygon(c: Pen, color: string, ...xy: number[]) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(xy[0], xy[1]);
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.closePath();
  c.fill();
}

function label(c: Pen, text: string, x: number, y: number, size: number, color: string, width: number) {
  c.font = `italic 900 ${size}px system-ui, sans-serif`;
  c.fillStyle = color;
  c.fillText(text, x, y, width);
}

// A single die-cut number plate. The stepped edge leaves the track visible beneath the lap.
function plate(c: Pen, s: Grid) {
  polygon(c, ink, 27, 16, 264, 16, 253, 82, 162, 82, 155, 126, 10, 126);
  polygon(c, '#bc6827', 30, 20, 138, 20, 128, 84, 20, 84);
  polygon(c, gold, 30, 20, 138, 20, 129, 78, 21, 78);
  polygon(c, cream, 30, 20, 138, 20, 137, 23, 30, 23);
  label(c, places[rank(s)], 78, 66, 51, ink, 95);
  const laps = finish / lap;
  const current = Math.max(1, Math.min(laps, 1 + Math.floor(s.distance / lap)));
  label(c, 'LAP', 167, 56, 20, cream, 42);
  label(c, `${current}/${laps}`, 220, 59, 32, cream, 58);
  for (let i = 0; i < laps; i++) {
    c.fillStyle = i < current ? gold : '#597474';
    c.fillRect(146 + i * 34, 68, 29, 5);
  }
  label(c, String(Math.round(s.speed * 3.6)), 58, 117, 35, cream, 72);
  label(c, 'km/h', 122, 115, 20, cream, 51);
}

// Fit once per circuit; do not scan all 960 spline samples on every frame.
function survey({ line }: Course) {
  const xs = line.map((v) => v.x),
    zs = line.map((v) => v.z);
  const left = Math.min(...xs),
    right = Math.max(...xs),
    top = Math.max(...zs),
    bottom = Math.min(...zs);
  const scale = 144 / Math.max(right - left, top - bottom);
  const project = (x: number, z: number) => ({
    x: (x - (left + right) / 2) * scale,
    y: ((top + bottom) / 2 - z) * scale,
  });
  const route = line.filter((_, i) => i % 8 === 0).map((v) => project(v.x, v.z));
  return { project, route };
}
const maps = new WeakMap<Course, ReturnType<typeof survey>>();

function navigator(c: Pen, s: Grid, width: number, ghost?: Ghost) {
  const course = courses[s.course];
  let map = maps.get(course);
  if (!map) maps.set(course, (map = survey(course)));
  const { route, project } = map;
  // Keep the rightmost 140 units free for the shell's Pause target.
  const cx = width - 232,
    cy = 102;
  c.beginPath();
  route.forEach(({ x, y }, i) => (i ? c.lineTo(cx + x, cy + y) : c.moveTo(cx + x, cy + y)));
  c.closePath();
  c.lineJoin = 'round';
  c.lineWidth = 15;
  c.strokeStyle = ink;
  c.stroke();
  c.lineWidth = 8;
  c.strokeStyle = cream;
  c.stroke();
  const start = route[0];
  for (let i = 0; i < 8; i++) {
    c.fillStyle = (i + Math.floor(i / 4)) % 2 ? cream : ink;
    c.fillRect(cx + start.x - 10 + 5 * (i % 4), cy + start.y - 5 + 5 * Math.floor(i / 4), 5, 5);
  }
  function at({ distance, lane }: Ghost) {
    const v = sample(s.course, distance);
    const d = lane * v.width;
    const point = project(v.x + d * Math.cos(v.heading), v.z - d * Math.sin(v.heading));
    return { x: cx + point.x, y: cy + point.y, heading: v.heading };
  }
  function dot(x: number, y: number, r: number, color: string) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  s.rivals.forEach((r, i) => {
    const { x, y } = at(r.distance >= finish ? { ...r, distance: finish } : r);
    dot(x, y, 7.5, ink);
    dot(x, y, 5, teams[i + 1][0]);
  });
  if (ghost) {
    const { x, y } = at(ghost);
    polygon(c, ink, x, y - 13, x + 12, y, x, y + 13, x - 12, y);
    polygon(c, ice, x, y - 9, x + 8, y, x, y + 9, x - 8, y);
    polygon(c, ink, cx - 60, 191, cx + 65, 191, cx + 60, 221, cx - 65, 221);
    polygon(c, ice, cx - 44, 196, cx - 35, 206, cx - 44, 216, cx - 53, 206);
    label(c, 'GHOST', cx + 11, 213, 20, cream, 79);
  }
  const { x, y, heading } = at(s);
  const dx = Math.sin(heading),
    dy = -Math.cos(heading);
  polygon(c, ink, x + dx * 24, y + dy * 24, x + dy * 12, y - dx * 12, x - dy * 12, y + dx * 12);
  dot(x, y, 14, ink);
  dot(x, y, 11, cream);
  dot(x, y, 8, teams[0][0]);
}

// Grows blue toward the next boost, then turns gold and names itself.
function gauge(c: Pen, s: Grid, mid: number, width: number) {
  const w = Math.min(380, width - 190),
    x = mid - w / 2,
    fill = s.charge ? 1 : Math.min(1, s.meter ?? 0);
  c.fillStyle = ink;
  c.fillRect(x - 3, 613, w + 6, 18);
  c.fillStyle = s.charge ? gold : '#2f9bff';
  c.fillRect(x, 616, w * fill, 12);
  if (!s.charge) return;
  polygon(c, ink, x + w + 8, 607, x + w + 88, 607, x + w + 82, 637, x + w + 8, 637);
  label(c, 'BOOST', x + w + 46, 631, 24, gold, 68);
}

function signals(c: Pen, s: Grid, mid: number) {
  // Two brief lines at most. A pickup must never hide a warning or the drift release cue.
  let top = 19;
  function message(text: string, bg: string, fg: string, progress?: number) {
    const w = Math.min(145, Math.max(74, text.length * 8 + 16));
    polygon(c, ink, mid - w + 7, top, mid + w, top, mid + w - 7, top + 48, mid - w, top + 48);
    polygon(c, bg, mid - w + 10, top + 3, mid + w - 4, top + 3, mid + w - 10, top + 43, mid - w + 4, top + 43);
    label(c, text, mid, top + 32, 26, fg, w * 2 - 29);
    if (progress !== undefined) {
      c.fillStyle = ink;
      c.fillRect(mid - w, top + 43, 2 * w - 7, 12);
      c.fillStyle = gold;
      c.fillRect(mid - w + 4, top + 44, (2 * w - 15) * progress, 7);
    }
    top += 54;
  }
  const flash = s.action.flash > 0 ? s.action.message.toUpperCase() : '';
  const owl = s.owl?.[0] === 0;
  if (s.threat > 0 && !s.shield) message('STING INCOMING', red, cream);
  else if (owl && !s.shield) message('OWL! STEER AWAY', red, cream);
  else if (s.stun > 0) message('HIT!', red, cream);
  // A stored boost is named once, beside its bar.
  else if (flash && flash !== 'BOOST' && flash !== 'LANDING BOOST' && !(s.shield > 0 && flash.includes('SHIELD')))
    message(flash, gold, ink);
  if (s.drift > 0)
    message(s.drift >= 1 ? 'RELEASE!' : s.drift >= sparks ? 'DRIFT +' : 'DRIFT', ink, s.drift >= sparks ? ice : cream, s.drift);
  else if (s.shield > 0) message(`SHIELD ${Math.ceil(s.shield)}s`, ice, ink);
  else if (tailwind(s, s) > 0.15) message('TAILWIND', ice, ink);
}

export function hud(c: Pen, s: Grid, width: number, ghost?: Ghost) {
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  if (width <= 640) {
    // Reserve the top right for Pause. The floating buttons already show inventory.
    const scale = Math.min(0.6, width / 590);
    c.scale(scale, scale);
    plate(c, s);
    navigator(c, s, width / scale, ghost);
    c.translate(0, ghost ? 218 : 176);
    signals(c, s, width / (2 * scale));
    c.restore();
    c.save();
    c.textAlign = 'center';
  } else {
    plate(c, s);
    navigator(c, s, width, ghost);
    signals(c, s, width / 2);
  }
  gauge(c, s, width / 2, width);
  c.restore();
}
