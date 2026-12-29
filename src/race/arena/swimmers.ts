import { oval, poly, type Pen } from '../art';
import { kings, skins } from './depth';
import { committed } from './kings';
import { girth, names, point, radius, type Arena, type Point, type Swimmer } from './world';

const outline = '#092d34';
const cream = '#fff5cf';
// Side, back, marking. Keep the box's chartreuse and pine livery exclusive to You.
const liveries = [
  ['#26864d', '#bbef45', '#146145'],
  ['#c84929', '#ff8349', '#fff2ac'], ['#7b3d51', '#ed7993', '#712d48'],
  ['#82529c', '#e2acff', '#8f498a'], ['#985938', '#e8aa6b', '#fff5cf'],
  ['#15779a', '#63dfff', '#174a76'], ['#323b72', '#8e9bff', '#fff4de'],
  ['#127662', '#59e0b2', '#17434d'], ['#a64527', '#ffad47', '#b44023'],
  ['#576278', '#ccd5de', '#47506a'], ['#b82d46', '#ff6366', '#fff1c4'],
  ['#85366c', '#ee85c2', '#732859'], ['#ab6c19', '#fbd550', '#974537'],
  ['#574596', '#b499fa', '#efe3ff'], ['#115f7b', '#53b7ef', '#fff7c6'],
  ['#816c45', '#f9e4ac', '#715042'], ['#bf4d46', '#ffa084', '#922541'],
];

// How one swimmer is inked. You wear the chosen skin; kings have colours of their own.
interface Look {
  inks: string[];
  pattern: number;
  g: number;
  you: boolean;
  wink: number;
}

function look(s: Arena, i: number): Look {
  const skin = !i && s.depth ? skins[s.depth.skin] : null;
  return { inks: skin?.livery ?? liveries[i], pattern: skin?.pattern ?? i % 4, g: girth(s.swimmers[i].length), you: !i, wink: i };
}

export function swatch(s: Arena, i: number) { return look(s, i).inks[1]; }

function body(c: Pen, r: Swimmer, l: Look, p: Point, w: number, h: number, t: number) {
  const { g, pattern, you } = l;
  const margin = 46 * g;
  // Cull by link, not by head: long rivals can pass through the whole viewport.
  let a: Point = r, b: Point = r, drawing = false, visible = false;
  c.beginPath();
  for (const packed of r.trail) {
    const next = point(packed);
    const end = { x: (b.x + next.x) / 2, y: (b.y + next.y) / 2 };
    if (Math.abs(b.x - p.x) <= w / 2 + margin && Math.abs(b.y - p.y) <= h / 2 + margin) {
      if (!drawing) c.moveTo(a.x, a.y);
      c.quadraticCurveTo(b.x, b.y, end.x, end.y);
      visible = drawing = true;
    } else drawing = false;
    a = end;
    b = next;
  }
  if (!visible) return;
  if (drawing) c.lineTo(b.x, b.y);
  const [side, back, spot] = l.inks;
  const stroke = (color: string, width: number) => {
    c.strokeStyle = color;
    c.lineWidth = width * g;
    c.stroke();
  };
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // A single tangent-continuous path for all four inks; no seams where links meet.
  stroke('#072d4075', 32);
  if (r.boost) {
    stroke('#fff4a49c', 32);
    c.setLineDash([12, 25]);
    c.lineDashOffset = -(t * 96 % 37);
    stroke('#fffbe1', 30);
    c.setLineDash([]);
    c.lineDashOffset = 0;
  }
  if (you || r.grace) stroke(r.grace ? '#b7ffff' : cream, 27);
  stroke(outline, radius * 2);
  stroke(side, 20);
  stroke(back, 15);
  // Fixed-distance print repeats move with the head rather than popping on sample insertion.
  if (pattern === 0) {
    c.setLineDash([2, 20]);
    stroke(spot, 9);
    stroke(cream, 3.5);
  } else if (pattern === 1) {
    c.lineCap = 'butt';
    c.setLineDash([5, 4, 3, 15]);
    stroke(spot, 17);
  } else if (pattern === 2) {
    c.setLineDash([1, 13, 5, 14]);
    stroke(spot, 6);
  } else {
    stroke(spot, 6);
    c.setLineDash([8, 12]);
    stroke(back, 3);
  }
  c.restore();
}

function face(c: Pen, r: Swimmer, l: Look, t: number) {
  const [side, back, spot] = l.inks;
  const i = l.wink;
  c.save();
  c.translate(r.x, r.y);
  c.scale(l.g, l.g);
  if (r.grace) {
    const shield = 28 + Math.sin(t * 5) * 2;
    oval(c, '#d4ffff33', 0, 0, shield, shield);
    c.strokeStyle = '#d5fff9';
    c.lineWidth = 2;
    c.stroke();
    oval(c, '#edffffcf', -shield * 0.6, -shield * 0.63, 6, 2, -0.74);
  }
  c.rotate(r.angle);
  for (const sign of [-1, 1]) {
    // Paired bow waves and streaming foam trail a boost.
    const y = sign * 13;
    c.beginPath();
    c.moveTo(9, y);
    c.quadraticCurveTo(0, y * 1.5, r.boost ? -38 : -19, y * (r.boost ? 2 : 1.65));
    c.strokeStyle = r.boost ? '#fffbd8' : '#c4f6e878';
    c.lineWidth = r.boost ? 3 : 1.6;
    c.stroke();
    if (r.boost) for (let k = 0; k < 5; k++) {
      const d = (k * 15 + t * 138) % 75;
      oval(c, '#effffed6', -d, y * 1.34 + sign * d * 0.23, 5 - d / 21, 1.6, -sign * 0.19);
    }
  }
  const tongue = 23 + 6 * Math.cos(t * 9 + i);
  if (tongue > 19 || r.boost) {
    poly(c, '#ff6a57', 10, -1.8, tongue, -1.8, tongue + 6, -5.5, tongue + 3, 0,
      tongue + 6, 5.5, tongue, 1.8, 10, 1.8);
  }
  if (l.you) oval(c, cream, -1, 0, 19, 17.5);
  oval(c, outline, 0, 0, 16.8, 15.8);
  oval(c, side, 0, 0, 14.3, 13.6);
  oval(c, back, 1.7, 0, 12.6, 12.6);
  oval(c, '#ffdc82', 10.4, 0, 4, 8);
  poly(c, spot, -13, -6, -4, 0, -13, 6, -10, 0);
  const blink = (t * 60 + i * 47) % 245 > 239;
  for (const sign of [-1, 1]) {
    const y = sign * 8.8;
    oval(c, outline, 11.6, sign * 2.1, 1.4, 1);
    oval(c, outline, 3.4, y, 7.3, 7.2);
    if (blink) {
      oval(c, back, 3.4, y, 5.8, 5.6);
      oval(c, outline, 3.5, y, 1, 5);
    } else {
      oval(c, '#fffbe6', 3.4, y, 5.6, 5.6);
      oval(c, outline, 5.3, y - sign * 0.6, 3.7, 4.1);
      oval(c, '#fffbe6', 6, y - 2, 1.4, 1.4);
      if (r.boost) poly(c, outline, -3, y, 6, y + sign * 6, -4, y + sign * 7);
    }
  }
  c.restore();
}

// The line Duke Pike is about to take, drawn while there is still time to leave it.
function warning(c: Pen, r: Swimmer, t: number) {
  c.save();
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(r.x, r.y);
  c.lineTo(r.x + 560 * Math.cos(r.angle), r.y + 560 * Math.sin(r.angle));
  c.strokeStyle = '#ff5a4a59';
  c.lineWidth = 46;
  c.stroke();
  c.setLineDash([18, 16]);
  c.lineDashOffset = -(t * 110) % 34;
  c.strokeStyle = '#fff3cf';
  c.lineWidth = 5;
  c.stroke();
  c.restore();
}

// A crown, and a mark over it for what this king is doing right now.
function regalia(c: Pen, s: Arena, r: Swimmer, g: number, t: number) {
  const k = s.depth!.king!;
  c.save();
  c.translate(r.x, r.y - 15 * g);
  poly(c, outline, -23, 3, -27, -25, -12, -12, 0, -31, 12, -12, 27, -25, 23, 3);
  poly(c, '#ffc45e', -19, 0, -22, -18, -10, -7, 0, -24, 10, -7, 22, -18, 19, 0);
  oval(c, '#d94d2f', 0, -6, 4, 4);
  c.restore();
  if (k.id === 1 && k.mode === 3) {
    for (let j = 0; j < 3; j++) {
      const a = t * 5 + (j * Math.PI * 2) / 3;
      const x = r.x + 38 * Math.cos(a), y = r.y - 6 + 16 * Math.sin(a);
      poly(c, '#fff17a', x, y - 9, x + 3, y - 3, x + 9, y, x + 3, y + 3, x, y + 9, x - 3, y + 3, x - 9, y, x - 3, y - 3);
    }
  }
}

export function kingSays(s: Arena) {
  const k = s.depth!.king!;
  if (k.id === 1) return ['', 'Get off the line!', 'Dashing!', 'Dizzy: bump his head!'][k.mode];
  if (!committed(s)) return '';
  return k.id === 0 ? 'Not looking!' : ['', 'Ooh, shiny! Get in the way!', 'Mine! Not looking!'][k.mode];
}

function royal(c: Pen, s: Arena, w: number, h: number, t: number, font: number) {
  const k = s.depth?.king;
  if (!k) return;
  const r = k.body, p = s.swimmers[0], about = kings[k.id];
  const l: Look = { inks: about.livery, pattern: k.id === 2 ? 1 : k.id === 1 ? 3 : 2, g: about.girth, you: false, wink: 20 + k.id };
  if (k.id === 1 && k.mode === 1) warning(c, r, t);
  body(c, r, l, p, w, h, t);
  if (Math.abs(r.x - p.x) > w / 2 + 120 || Math.abs(r.y - p.y) > h / 2 + 120) return;
  face(c, r, l, t);
  regalia(c, s, r, about.girth, t);
  const y = r.y - 58 * about.girth;
  c.font = `900 ${font + 3}px system-ui, sans-serif`;
  c.lineWidth = 6;
  c.strokeStyle = outline;
  c.strokeText(about.name, r.x, y);
  c.fillStyle = cream;
  c.fillText(about.name, r.x, y);
}

// What the king is up to, in screen units: beside him, but never off the glass, under the
// cards or down where the thumb steers.
export function cry(c: Pen, s: Arena, w: number, h: number, top: number) {
  const k = s.depth?.king;
  if (!k) return;
  const text = kingSays(s);
  const r = k.body, p = s.swimmers[0];
  const dx = r.x - p.x, dy = r.y - p.y;
  // A warning is worth hearing from out of sight; an opening is only any use in view.
  if (!text || (!(k.id && k.mode) && (Math.abs(dx) > w / 2 + 120 || Math.abs(dy) > h / 2 + 120))) return;
  const font = w < 720 || h < 620 ? 22 : 19;
  c.font = `900 ${font}px system-ui, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = 6;
  c.strokeStyle = outline;
  const half = Math.min(w - 16, c.measureText(text).width) / 2;
  const x = Math.max(half + 8, Math.min(w - half - 8, w / 2 + dx));
  const y = Math.max(top + font, Math.min(h * 0.62, h / 2 + dy - 58 * kings[k.id].girth + font + 6));
  c.strokeText(text, x, y, w - 16);
  c.fillStyle = '#ffd45e';
  c.fillText(text, x, y, w - 16);
}

export function swimmers(c: Pen, s: Arena, w: number, h: number, t: number, font: number) {
  const p = s.swimmers[0];
  for (let i = s.swimmers.length - 1; i >= 0; i--) body(c, s.swimmers[i], look(s, i), p, w, h, t);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.font = `800 ${font}px system-ui, sans-serif`;
  for (let i = s.swimmers.length - 1; i >= 0; i--) {
    const r = s.swimmers[i];
    if (Math.abs(r.x - p.x) > w / 2 + 80 || Math.abs(r.y - p.y) > h / 2 + 55) continue;
    face(c, r, look(s, i), t);
    const intro = s.tick < 150 && !s.crash;
    if (!i && !r.grace && !intro) continue;
    const label = i ? names[i] : r.grace ? `Shield ${Math.ceil(r.grace / 60)}s` : 'YOU';
    const y = r.y - 36 * girth(r.length);
    // Don't let name tags cover another swimmer's face.
    if (s.swimmers.some(o => o !== r && Math.abs(o.x - r.x) < 60 && Math.abs(o.y - y) < 30)) continue;
    c.lineWidth = 5;
    c.strokeStyle = outline;
    c.strokeText(label, r.x, y);
    c.fillStyle = i ? cream : r.grace ? '#bbfff7' : '#d5ff72';
    c.fillText(label, r.x, y);
  }
  royal(c, s, w, h, t, font);
  const bubble = s.depth?.buffs[0] ?? 0;
  // It blinks through its last two seconds.
  if (bubble > 120 || bubble & 16) {
    c.beginPath();
    c.arc(p.x, p.y, 30 * girth(p.length), 0, Math.PI * 2);
    c.fillStyle = '#8fe8ff40';
    c.fill();
    c.strokeStyle = '#d9f8ff';
    c.lineWidth = 3;
    c.stroke();
  }
}
