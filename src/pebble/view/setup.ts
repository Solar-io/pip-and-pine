// Before the match: who plays as which critter, against whom, and the whole game in three pictures.
import { captainName } from '../../journeys/captains';
import { el } from '../../journeys/table';
import type { Critter, Level, State } from '../types';
import { CRITTERS, critter, draw } from './critters';
import { dieFace } from './dome';
import { many, title } from './words';

const TURNS = ['Goes first', 'Second', 'Third', 'Fourth'];
const LEVELS: [Level, string, string][] = [
  ['relaxed', 'Easy', 'Rivals mostly run for home.'],
  ['sharp', 'Tough', 'Rivals hunt your critters and guard their own.'],
];
const STONE =
  '<ellipse cx="60" cy="34" rx="58" ry="22" fill="none" stroke="#f4fff4" stroke-width="3" opacity=".5"/><path d="M8 24Q8 42 60 44T112 24V34Q104 52 60 52T8 34Z" fill="#1b7486"/>' +
  '<path d="M10 22Q8 40 60 42T110 22V28Q106 46 60 46T10 28Z" fill="var(--own-dark,#a08f78)"/><path d="M10 22Q14 4 58 4T110 22Q106 40 60 40T10 22Z" fill="var(--own,#f0e6cf)"/><path d="M20 18Q28 9 54 8" fill="none" stroke="var(--own-pale,#fff8e6)" stroke-width="4" stroke-linecap="round"/>';
const RIPPLES =
  '<g fill="none" stroke="#f4fff4" stroke-width="4" stroke-linecap="round" opacity=".45"><path d="M30 60q14-9 28 0t28 0M300 40q12-8 24 0t24 0M620 74q16-9 32 0t32 0M900 44q12-8 24 0t24 0M150 230q14-9 28 0t28 0M470 250q12-8 24 0t24 0M800 236q16-9 32 0t32 0"/></g>';

export interface Choice {
  critters: Critter[]; // everyone at the table, in turn order
  level: Level;
  rivals: number;
}

export function setup(root: HTMLElement, state: State, choice: Choice, begin: (critters: Critter[], level: Level) => void) {
  const solo = state.mode === 'solo';
  const page = el('section', 'pb pb-setup');
  page.dataset.board = 'pebble';

  /** Rivals take the critters you left, in a fixed order. */
  const table = () => (solo ? [choice.critters[0], ...CRITTERS.filter((c) => c !== choice.critters[0])].slice(0, choice.rivals + 1) : choice.critters);

  function group(name: string, options: readonly { key: string; label: string; on: boolean; pick(): void }[]) {
    const box = el('div', 'pb-switch');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', name);
    for (const { key, label, on, pick } of options) {
      const b = el('button', '', label);
      b.type = 'button';
      b.dataset.key = key;
      b.setAttribute('aria-pressed', String(on));
      b.onclick = () => {
        pick();
        paint();
      };
      box.append(b);
    }
    return box;
  }

  function paint() {
    const kept = page.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.key : undefined;
    const critters = table();
    const parts: HTMLElement[] = [
      el('h2', '', solo ? 'Pick your critter' : 'Who is playing?'),
      el('p', 'pb-lead', solo ? 'Race all four round the pond to the nest.' : 'Tap a critter for each person, in turn order. Two to four can share one screen.'),
    ];
    const water = el('div', 'pb-pick');
    water.append(draw('0 0 1000 300', RIPPLES, 'pb-ripples'));
    for (const id of CRITTERS) {
      const at = choice.critters.indexOf(id);
      const b = el('button', at >= 0 ? `pb-${id}` : '');
      b.type = 'button';
      b.dataset.key = id;
      b.setAttribute('aria-pressed', String(at >= 0));
      const stand = el('span', 'pb-stand');
      stand.append(draw('0 0 120 58', STONE, 'pb-plinth'), critter(id));
      b.append(stand, el('span', 'pb-name', title(id)));
      if (!solo) b.append(el('small', '', at >= 0 ? TURNS[at] : ' '));
      b.disabled = !solo && at < 0 && choice.critters.length === 4;
      b.onclick = () => {
        if (solo) choice.critters = [id];
        else choice.critters = at >= 0 ? choice.critters.filter((c) => c !== id) : [...choice.critters, id];
        paint();
      };
      water.append(b);
    }
    parts.push(water);

    if (solo) {
      const rivals = el('div', 'pb-choice');
      const faces = el('ul', 'pb-rivals');
      for (let i = 1; i <= choice.rivals; i++) {
        const item = el('li', `pb-${critters[i]}`);
        const tile = el('span', 'pb-tile');
        tile.append(critter(critters[i]));
        item.append(tile, captainName(i));
        faces.append(item);
      }
      rivals.append(
        el('h3', '', 'Rivals'),
        group('Rivals', [1, 2, 3].map((n) => ({ key: `rivals${n}`, label: String(n), on: n === choice.rivals, pick: () => (choice.rivals = n) }))),
        faces,
      );
      const level = el('div', 'pb-choice');
      level.append(
        el('h3', '', 'Level'),
        group('Level', LEVELS.map(([id, label]) => ({ key: id, label, on: id === choice.level, pick: () => (choice.level = id) }))),
        el('p', '', LEVELS.find(([id]) => id === choice.level)![2]),
      );
      parts.push(rivals, level);
    }

    const ready = critters.length >= 2;
    const go = el('button', 'pb-btn pb-go', ready ? 'Start the race' : 'Pick at least two critters');
    go.type = 'button';
    go.dataset.key = 'go';
    go.disabled = !ready;
    go.onclick = () => begin([...critters], choice.level);
    parts.push(go);

    const [mine, theirs] = [critters[0] ?? 'duck', critters[1] ?? 'frog'];
    const steps = el('ol', 'pb-steps');
    const step = (art: Element[], text: string) => {
      const item = el('li');
      const picture = el('span', 'pb-art');
      picture.append(...art);
      item.append(picture, el('span', '', text));
      steps.append(item);
    };
    step([dieFace(6), critter(mine)], 'Pop a six to bring a critter out of camp. A six also gives you another turn. Four turns without a move brings one out too.');
    step([critter(mine, 'pb-over'), critter(theirs, 'pb-under')], 'Land on a rival to knock it back to camp.');
    step([critter(mine), critter(mine), critter(mine), critter(mine)], 'First to get all four into the nest wins.');
    parts.push(steps);
    const { games, wins } = state.record;
    if (solo && games) parts.push(el('p', 'pb-record', `You have won ${wins} of ${many(games, 'race')}.`));
    page.replaceChildren(...parts);
    if (kept) page.querySelector<HTMLElement>(`[data-key="${kept}"]`)?.focus({ preventScroll: true });
  }
  paint();
  root.replaceChildren(page);
}
