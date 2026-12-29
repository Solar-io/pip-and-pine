// One to four chairs at a card or dice table: the setup choice, the computer
// rivals' names and pace, and the strip that shows whose turn it is.
import { element } from './cards/art';
import type { Game, Mode } from './contract';

export const RIVALS = ['Pine', 'Juniper', 'Alder'] as const;
/** Chair 0 is the person in a solo game; 1–3 are computers. Shared screens are all people. */
export const chairName = (chair: number, mode: Mode) =>
  mode === 'together' ? `Player ${chair + 1}` : chair ? RIVALS[chair - 1] : 'You';

/** Table sizes a game offers in this mode, default first. Empty means no choice. */
export const offered = (game: Game, mode: Mode): readonly number[] => game.seats?.[mode] ?? [];

const read = (key: string) => {
  try { return unsaved.get(key) ?? window.localStorage.getItem(key); } catch { return unsaved.get(key) ?? null; }
};
const unsaved = new Map<string, string>(); // private browsing: choices last for this visit
const write = (key: string, value: string) => {
  unsaved.delete(key);
  try { window.localStorage.setItem(key, value); } catch { unsaved.set(key, value); }
};

const sizeKey = (game: Game, mode: Mode) => `pip-and-pine:seats:${mode}:${game.id}`;
export function chosen(game: Game, mode: Mode): number | undefined {
  const sizes = offered(game, mode);
  const kept = Number(read(sizeKey(game, mode)));
  return sizes.includes(kept) ? kept : sizes[0];
}

/** Computer pace. Slow is the default. `ms` is one rival step; `scale` stretches scripted beats. */
export const PACES = [
  { name: 'Slow', ms: 1700, scale: 1 },
  { name: 'Medium', ms: 1000, scale: 0.65 },
  { name: 'Fast', ms: 450, scale: 0.35 },
] as const;
const PACE = 'pip-and-pine:rival-speed';
export const pace = () => PACES.find(p => p.name === read(PACE)) ?? PACES[0];

function group(label: string, items: { text: string; on: boolean; pick(): void }[]) {
  const box = element('div', 'pp-seats');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', label);
  box.append(element('span', 'pp-seats-label', label));
  const buttons = items.map((item, i) => {
    const b = element('button', 'pp-button', item.text);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(item.on));
    b.onclick = () => {
      item.pick();
      buttons.forEach((other, j) => other.setAttribute('aria-pressed', String(i === j)));
    };
    box.append(b);
    return b;
  });
  return box;
}
/** “Computer rivals 0 1 2 3” in solo, “Players 2 3 4” on a shared screen. Remembered per game. */
export function seatPicker(game: Game, mode: Mode, picked?: (chairs: number) => void) {
  const value = chosen(game, mode);
  const sizes = [...offered(game, mode)].sort((a, b) => a - b);
  if (sizes.length < 2) return null;
  return group(mode === 'solo' ? 'Computer rivals' : 'Players', sizes.map(n => ({
    text: String(mode === 'solo' ? n - 1 : n), on: n === value,
    pick: () => { write(sizeKey(game, mode), String(n)); picked?.(n); },
  })));
}
/** Remember a size without a tap, e.g. the table being replaced. */
export const keepSize = (game: Game, mode: Mode, n: number) => {
  if (offered(game, mode).includes(n)) write(sizeKey(game, mode), String(n));
};
export function pacePicker() {
  return group('Rival speed', PACES.map(p => ({ text: p.name, on: p === pace(), pick: () => write(PACE, p.name) })));
}

export interface Chair {
  name: string;
  info?: string; // public facts only: card count, chips, score
  note?: string; // what this chair just did
  active?: boolean; // whose turn it is
}
/** The row of players above a table. */
export function seatStrip(chairs: Chair[]) {
  const strip = element('ul', 'pp-strip');
  strip.setAttribute('aria-label', 'Players');
  strip.dataset.chairs = String(chairs.length);
  for (const [i, c] of chairs.entries()) {
    const li = element('li', `pp-chair pp-chair-${i}`);
    if (c.active) li.setAttribute('aria-current', 'true');
    li.append(element('strong', '', c.name), element('span', 'pp-chair-info', c.info ?? ''), element('em', '', c.note ?? ''));
    strip.append(li);
  }
  return strip;
}
