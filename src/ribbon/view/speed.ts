// How fast a turn plays out: one choice for every match, kept on this device.
import { el } from './draw';

const KEY = 'pip-and-pine:ribbon-speed';
/** Name, how much longer everything takes, and what it is good for. The first is the default. */
export const SPEEDS = [
  ['Slow', 1.5, 'Time to watch every card and every hop.'],
  ['Normal', 1, 'A little quicker.'],
  ['Fast', 0.45, 'Quick cards and quick hops.'],
] as const;

let unsaved: number | undefined; // the choice, where the browser refuses to keep it
/** Read afresh by every wait, so a change applies to the turn already playing. */
export function speed(): number {
  if (unsaved !== undefined) return unsaved;
  try {
    const rate = Number(window.localStorage.getItem(KEY));
    return SPEEDS.find((s) => s[1] === rate)?.[1] ?? SPEEDS[0][1];
  } catch {
    return SPEEDS[0][1];
  }
}
export function setSpeed(rate: number) {
  unsaved = undefined;
  try {
    window.localStorage.setItem(KEY, String(rate));
  } catch {
    unsaved = rate; // private browsing: it lasts for this visit
  }
}

/** What the app's Settings window shows for this game. */
export function preferences(root: HTMLElement) {
  const box = el('section', 'rw rw-prefs');
  const row = el('div', 'rw-pick');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Turn speed');
  const about = el('p');
  about.setAttribute('aria-live', 'polite');
  const buttons = SPEEDS.map(([name, rate]) => {
    const b = el('button', '', name);
    b.type = 'button';
    b.onclick = () => {
      setSpeed(rate);
      paint();
    };
    row.append(b);
    return b;
  });
  function paint() {
    const now = SPEEDS.findIndex((s) => s[1] === speed());
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === now)));
    about.textContent = SPEEDS[now][2];
  }
  paint();
  box.append(el('h3', '', 'Turn speed'), row, about);
  root.replaceChildren(box);
}
