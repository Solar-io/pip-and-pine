// The choice of climb, endless or a race, over a resting Summit Stack. Every word is set, never parsed.
import { choose, finished, isRace, tallyFor, untouched, ways, wayOf, type Stack, type Way } from './stack-modes';
import { rivals, type Level } from './stack-rival';

const levels = Object.keys(rivals) as Level[];
function button(word: string, pressed: boolean, key: string, pick: () => void) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = word;
  b.dataset.way = key;
  b.setAttribute('aria-pressed', String(pressed));
  b.onclick = pick;
  return b;
}
function group(label: string, ...buttons: HTMLButtonElement[]) {
  const row = document.createElement('div');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', label);
  row.append(...buttons);
  return row;
}
/** The words under the choice: what this way is, and what is saved for it. */
export function about(s: Stack) {
  const way = wayOf(s);
  if (isRace(way)) {
    const [won, lost] = tallyFor(s, way);
    return `${rivals[way].note} You won ${won}, lost ${lost}.`;
  }
  if (way === 'endless') return s.best ? `No summit, ever faster. Best ${s.best}.` : 'No summit. The rocks keep getting faster.';
  return 'Eighteen rows to the summit.';
}

export function stackPicker(panel: HTMLElement, s: Stack, changed: () => void, opened = false) {
  const way = wayOf(s);
  if (finished(s, way)) return;
  // Over a run already under way the choices fold to one button, so the pile stays in sight.
  if (!opened && !untouched(s)) {
    const open = button(isRace(way) ? `Racing ${rivals[way].name} · Change` : `${way === 'endless' ? 'Endless' : 'Climb'} · Change`, false, 'open', () => {
      panel.replaceChildren();
      stackPicker(panel, s, changed, true);
      panel.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    });
    open.removeAttribute('aria-pressed');
    open.setAttribute('aria-expanded', 'false');
    const fold = document.createElement('div');
    fold.className = 'stack-ways stack-folded';
    fold.append(open);
    panel.append(fold);
    return;
  }
  const box = document.createElement('div');
  box.className = 'stack-ways';
  const take = (next: Way, focus: string) => {
    choose(s, next);
    changed();
    const start = panel.parentElement?.querySelector('.arc-cover span');
    if (start) start.textContent = untouched(s) ? '▶ Start' : '▶ Resume';
    panel.replaceChildren();
    stackPicker(panel, s, changed, true);
    panel.querySelector<HTMLButtonElement>(`[data-way="${focus}"]`)?.focus();
  };
  // "Race" returns to the race last set aside, or starts with the gentlest.
  const waiting = levels.find((level) => s.parked?.[level] && !untouched(s.parked[level]!)) ?? 'cub';
  box.append(
    group(
      'Way to play',
      button('Climb', way === 'climb', 'climb', () => take('climb', 'climb')),
      button('Endless', way === 'endless', 'endless', () => take('endless', 'endless')),
      button('Race', isRace(way), 'race', () => take(isRace(way) ? way : waiting, 'race')),
    ),
  );
  if (isRace(way))
    box.append(
      group(
        'Computer strength',
        ...ways.filter(isRace).map((level) => button(rivals[level].name, way === level, level, () => take(level, level))),
      ),
    );
  const note = document.createElement('p');
  note.textContent = about(s);
  box.append(note);
  panel.append(box);
}
