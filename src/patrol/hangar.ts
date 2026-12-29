import { atDock } from './index';
import { begin, choose, missions } from './route';
import { cost, levels, worlds, type Gear, type Level, type Patrol } from './model';

const equipment: [Gear, string, string[]][] = [
  ['fork', 'Fork', ['Flanks every 5th', 'Flanks every 3rd', 'Flanks every 2nd']],
  ['lance', 'Lance', ['+4% fire rate', '+8% fire rate', '+12.5% fire rate']],
  ['shell', 'Shell', ['+1 hull total', '+2 hull total', '+3 hull total']],
  ['coil', 'Coil', ['7 hits for Pulse', '6 hits for Pulse', '5 hits for Pulse']],
];
function node(tag: string, text: string) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

// The flight loop is stopped at this surface. Choosing a module commits a complete
// new sortie before relaunching, so no shot, held key or old gesture buys equipment.
export function hangar(outer: HTMLElement, s: Patrol, commit: (launch: boolean) => void) {
  outer.classList.add('patrol');
  const stage = outer.querySelector('.arc-stage')!;
  const cover = outer.querySelector<HTMLButtonElement>('.arc-cover')!;
  const drive = outer.querySelector<HTMLButtonElement>('[data-key=a]')!;
  const pulse = outer.querySelector<HTMLButtonElement>('[data-key=b]')!;
  const card = document.createElement('section');
  card.className = 'star-card';
  card.setAttribute('aria-live', 'polite');
  // Repeating the flight key must not arm the newly focused dock button on keyup.
  card.onkeydown = e => {
    if (e.repeat && (e.code === 'Space' || e.code === 'Enter')) e.preventDefault();
  };
  stage.append(card);
  const ready = (b: HTMLButtonElement, name: string, label: string, active: boolean) => {
    const text = `${name} · ${label}`;
    if (b.textContent === text) return;
    b.textContent = text;
    b.setAttribute('aria-label', text);
    b.classList.toggle('ready', active);
  };
  function option(title: string, detail: string, id: string, act: () => void) {
    const b = document.createElement('button');
    b.dataset.pick = id;
    b.append(node('b', title), node('small', detail));
    b.onclick = act;
    return b;
  }
  const change = (pick: Gear | 'retry' | 'restart') => {
    if (!atDock(s)) return;
    choose(s, pick);
    commit(true);
  };
  let previous = '';
  return () => {
    const dock = atDock(s);
    const launch = !s.mission && !s.time && s.phase === 'flight';
    if (!dock) {
      const surge = s.power?.kind === 'surge';
      ready(drive, 'Overdrive', surge ? 'Surge' : s.boost > 9 ? 'On' : s.boost ? Math.ceil(s.boost) + 's' : 'Ready', !s.boost && !surge);
      ready(pulse, 'Pulse', s.charge === cost(s) ? 'Ready' : `${s.charge}/${cost(s)}`, s.charge === cost(s));
    }
    const view = `${s.phase}:${s.mission}:${s.level}:${launch}:${outer.dataset.running}`;
    if (previous === view) return;
    previous = view;
    card.replaceChildren();
    const record = s.records[s.level];
    const log = `${levels[s.level]} · Best ${record.best} · ${record.cleared}/10 cleared`;
    const paused = outer.dataset.running === 'false';
    card.hidden = !paused;
    outer.classList.toggle('star-docked', dock);
    if (!paused) return;
    cover.hidden = dock || s.phase === 'won';
    if (!dock && s.phase !== 'won') {
      card.className = 'star-card star-brief';
      if (launch) {
        const options = node('div', '');
        for (const [i, label] of levels.entries()) {
          const b = option(label, `${[6,4,3][i]} hull`, label, () => {
            if (s.level !== i) {
              Object.assign(s, begin(i as Level, s));
              commit(false);
              card.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
            }
          });
          b.setAttribute('aria-pressed', String(i === s.level));
          options.append(b);
        }
        card.append(node('strong', 'Choose your flight'), options, node('small', log));
      } else {
        card.append(node('strong', log), node('small', equipment.map(([id, name]) => `${name} ${s.rig[id]}`).join(' · ')),
          node('p', missions[s.mission].tip));
      }
      return;
    }
    card.className = 'star-card star-orders';
    card.append(node('small', `${worlds[s.mission]}  /  ${levels[s.level]}  /  ${s.score} pts`));
    if (s.phase === 'won') {
      card.append(node('strong', 'All ten skies are clear'), node('p', log));
    } else if (s.phase === 'down') {
      card.append(node('strong', 'Patrol grounded'), node('p', missions[s.mission].tip));
      if (s.checkpoint) card.append(option('Retry crown', 'Full repairs · checkpoint score', 'retry', () => change('retry')));
      card.append(option('Restart mission', 'Keep earlier upgrades', 'restart', () => change('restart')));
    } else {
      const grid = node('div', '');
      for (const [key, title, effect] of equipment) {
        const b = option(`${title} ${s.rig[key]}/3`, s.rig[key] === 3 ? 'Fully fitted' : effect[s.rig[key]], key, () => change(key));
        b.disabled = s.rig[key] === 3;
        grid.append(b);
      }
      card.append(node('strong', 'Crown down! Fit one upgrade'), node('p', `Next: ${worlds[s.mission + 1]}. ${missions[s.mission + 1].tip}`), grid);
    }
    card.querySelector<HTMLButtonElement>('button:enabled')?.focus({ preventScroll: true });
  };
}
