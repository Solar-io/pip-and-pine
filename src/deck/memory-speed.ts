// How long a miss stays face up: one choice for every match, kept on this device.
import { element } from '../cards/art';

const KEY = 'pip-and-pine:memory-speed';
/** Name and milliseconds on show. The first is the default. */
export const SPEEDS = [['Slow', 3000], ['Medium', 2000], ['Fast', 1000]] as const;

let unsaved: string | undefined; // the choice, where the browser refuses to keep it
/** Read afresh on every frame, so a change applies to the cards already showing. */
export function delay(): number {
  let name = unsaved;
  try { name ??= window.localStorage.getItem(KEY) ?? undefined; } catch { /* Storage is blocked. */ }
  return (SPEEDS.find(s => s[0] === name) ?? SPEEDS[0])[1];
}
function setSpeed(name: string) {
  unsaved = undefined;
  try { window.localStorage.setItem(KEY, name); }
  catch { unsaved = name; } // private browsing: it lasts for this visit
}

/** What the app's Settings window shows for Memory. */
export function preferences(root: HTMLElement) {
  const row = element('div', 'pd-speed');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Flip-back speed');
  const buttons = SPEEDS.map(([name]) => {
    const b = element('button', 'pp-button', name);
    b.type = 'button';
    b.onclick = () => { setSpeed(name); paint(); };
    row.append(b);
    return b;
  });
  function paint() {
    const now = delay();
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(SPEEDS[i][1] === now)));
  }
  paint();
  root.replaceChildren(element('h3', '', 'Flip-back speed'),
    element('p', 'pp-small', 'How long two cards that don’t match stay face up.'), row);
}
