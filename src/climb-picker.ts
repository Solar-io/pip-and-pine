// The peak cards over a resting, untouched hike. Every word is set, never parsed.
import { once } from './climb-art/ink';
import { landOf } from './climb-art/lands';
import { route, routes, setOut, untouched, type Hike } from './climb-model';

export const dangers = (level: number, low?: boolean) => {
  const r = route(level, low);
  const list = [r.goat && 'Goat fight', r.owls && 'Owls', r.lifts && 'Lifts', r.wind && 'Wind', r.planks && 'Loose planks'].filter(Boolean);
  return list.join(', ') || 'Rolling rocks';
};

// Each card is a window on the real place, painted once and one a frame, so Start is never held up.
const views = new Map<number, HTMLCanvasElement>();
export function view(level: number) {
  const old = views.get(level);
  if (old) return old;
  const canvas = document.createElement('canvas');
  canvas.width = 288;
  canvas.height = 176;
  canvas.setAttribute('aria-hidden', 'true');
  views.set(level, canvas);
  return canvas;
}
export function develop(level: number) {
  if (level > routes.length) return;
  const canvas = views.get(level),
    c = canvas && !('shown' in canvas.dataset) && canvas.getContext('2d');
  if (c) {
    canvas.dataset.shown = '';
    const land = landOf(level),
      [left, top] = land.view;
    c.lineCap = c.lineJoin = 'round';
    c.translate(-left, -top);
    once(() => land.paint(c, { left, right: left + 288, top, bottom: top + 176 }));
  }
  requestAnimationFrame(() => develop(level + 1));
}
function badge(kind: 'goat' | 'lock') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
    path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add(kind);
  path.setAttribute('d', kind === 'goat'
    ? 'M9 9C8 4 4 2 1 5c3-1 4 2 4 5L2 11l4 2 2 6 4 4 4-4 2-6 4-2-3-1c0-3 1-6 4-5-3-3-7-1-8 4Z'
    : 'M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10Zm3 0h4V7a2 2 0 0 0-4 0Z');
  svg.append(path);
  return svg;
}

export function climbPeaks(panel: HTMLElement, s: Hike, changed: () => void) {
  const reached = s.reached ?? 1;
  if (!untouched(s) || reached < 2) return;
  const box = document.createElement('div');
  box.className = 'climb-peaks';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'Choose a peak');
  const note = document.createElement('p'),
    title = document.createElement('strong'),
    list = document.createElement('span');
  title.textContent = `Peak ${s.level} · ${routes[s.level - 1].name}`;
  list.textContent = dangers(s.level);
  note.append(title, ' ', list);
  box.append(note);
  routes.forEach((peak, i) => {
    const level = i + 1,
      locked = level > reached;
    const pick = document.createElement('button');
    pick.type = 'button';
    pick.disabled = locked;
    pick.dataset.peak = String(level);
    if (peak.goat) pick.dataset.goat = '';
    pick.setAttribute('aria-pressed', String(level === s.level));
    pick.setAttribute('aria-label', `Peak ${level}, ${peak.name}: ${locked ? 'locked' : dangers(level)}`);
    const number = document.createElement('strong'),
      name = document.createElement('small');
    number.textContent = String(level);
    name.textContent = peak.name;
    pick.style.background = `linear-gradient(${landOf(level).chip.join()})`;
    pick.append(view(level), number, name);
    if (locked) pick.append(badge('lock'));
    else if (peak.goat) pick.append(badge('goat'));
    pick.onclick = () => {
      setOut(s, level);
      changed();
      panel.replaceChildren();
      climbPeaks(panel, s, changed);
      panel.querySelector<HTMLButtonElement>(`[data-peak="${level}"]`)?.focus();
    };
    box.append(pick);
  });
  panel.append(box);
  requestAnimationFrame(() => develop(1));
}
