// What stands over a resting reef: a card that says where you are and what is new, and the reef
// map, a full page with a picture of every group and a button for every reef. Text is set,
// never parsed.
import { ray, token, urchin } from './reef-art/crew';
import { guardian, guardianOf } from './reef-art/guardians';
import { look } from './reef-art/look';
import { postcard } from './reef-art/sea';
import { cord, dye, halo, shell } from './reef-art/shells';
import { boards, depart, groups, load, PER_GROUP, powers, REEFS, start, type Power, type Sea } from './reef-model';

function make<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}
function button(className: string, text = '') {
  const b = make('button', className, text);
  b.type = 'button';
  return b;
}
/** A small still picture, `w` by `h` units. */
function picture(className: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, density = 3) {
  const el = make('canvas', className);
  el.width = Math.round(w * density);
  el.height = Math.round(h * density);
  el.setAttribute('aria-hidden', 'true');
  const c = el.getContext('2d')!;
  c.scale(density, density);
  draw(c);
  return el;
}
const commas = (n: number) => n.toLocaleString('en-US');
const groupIndex = (board: number) => Math.floor(board / PER_GROUP);

// --- The card -------------------------------------------------------------------------------
type Lesson = { name: string; words: string; draw: (c: CanvasRenderingContext2D) => void };
/** Pictures on a card are 76 by 52, with the pen in the middle. */
const portrait = (draw: Lesson['draw']) =>
  picture('reef-face', 76, 52, (c) => {
    c.translate(38, 26);
    draw(c);
  }, 4);
const shells = (kinds: string, group: number, linked = false) => (c: CanvasRenderingContext2D) => {
  const w = 57 * kinds.length,
    s = Math.min(1.2, 74 / w);
  c.scale(s, s);
  c.translate(-w / 2 + 1, -14.5);
  [...kinds].forEach((kind, i) => {
    c.save();
    c.translate(i * 57, 0);
    shell(c, kind, look[group]);
    if (linked) halo(c);
    c.restore();
    if (linked && i) cord(c, i * 57 - 29.5, 14.5, i * 57 + 27.5, 14.5, 1);
  });
};
const power = (kind: Power): Lesson => ({ name: powers[kind].name + '.', words: powers[kind].text, draw: (c) => token(c, kind, 21) });
const guard = (board: number, hurt = 0): Lesson['draw'] => (c) => {
  c.translate(0, 5);
  c.scale(0.5, 0.5);
  guardian(c, guardianOf(board), hurt, boards[board].boss!, 0);
};
const fight = (board: number): Lesson => ({ name: `${boards[board].name}.`, words: `Hit it ${boards[board].boss} times, and watch for the urchins it throws.`, draw: guard(board) });
/** What is met for the first time on a reef. */
const lessons: Record<number, Lesson> = {
  0: { name: 'Orange suns', words: 'break every gold shell they are linked to.', draw: shells('go', 0, true) },
  1: power('catch'),
  3: { name: 'Rock shells', words: 'take two hits.', draw: shells('r', 0) },
  5: { name: 'Drifting rows.', words: 'Aim for where the shells are going.', draw: shells('p', 1) },
  9: fight(9),
  10: { name: 'Urchins', words: 'pinch your wings short. Dodge them, or reach for the bubble.', draw: (c) => (c.scale(1.4, 1.4), urchin(c, 0.2)) },
  15: { name: 'Walls of rock.', words: 'A drill cuts straight through.', draw: (c) => token(c, 'drill', 21) },
  19: fight(19),
  29: fight(29),
};
/** Something to try next time, a different one after each loss. */
const wings: Lesson = {
  name: 'Your wings',
  words: 'aim. The middle sends the bubble straight up, the tips send it wide.',
  draw(c) {
    c.translate(0, -2);
    c.scale(0.66, 0.66);
    ray(c, start(), 51, 0, 'play');
  },
};
const tips = (s: Sea): Lesson => [
  wings,
  { name: 'Low shells first.', words: 'That buys time before the tide comes in.', draw: shells('p', groupIndex(s.board)) },
  { name: 'Orange suns', words: 'break every shell they are linked to.', draw: shells('go', 0, true) },
][s.tries % 3];

function teach({ name, words, draw }: Lesson) {
  const row = make('p', 'reef-lesson'),
    say = make('span');
  say.append(make('b', '', name), ` ${words}`);
  row.append(portrait(draw), say);
  return row;
}
function card(s: Sea) {
  const el = make('section', 'reef-card');
  el.dataset.stage = s.stage;
  const board = boards[s.board],
    group = groups[groupIndex(s.board)];
  const say = (kicker: string, title: string, text = '') => {
    el.append(make('small', '', kicker), make('h2', '', title));
    if (text) el.append(make('p', '', text));
  };
  if (s.stage === 'clear') {
    const next = s.board + 1,
      cheer = board.boss ? `${board.name} swims away!` : `${board.name} is clear!`;
    // A new group is a new page: it takes the title.
    if (next % PER_GROUP === 0) say(cheer, `On to ${groups[groupIndex(next)].name}`, `${groups[groupIndex(next)].brings}.`);
    else say(`${commas(s.score)} points`, cheer, `Next: ${boards[next].name}.`);
    if (lessons[next]) el.append(teach(lessons[next]));
  } else if (s.stage === 'lost') {
    say(board.name, 'The sea wins this round', s.tries < 5 ? 'Try again with a slower bubble and a calmer tide.' : 'Try this reef again.');
    el.append(teach(tips(s)));
  } else if (s.stage === 'done') {
    say(`${commas(s.score)} points`, `All ${REEFS} reefs are clear`, `Best score ${commas(s.best)}.`);
    const row = make('div', 'reef-crowd');
    for (const i of [9, 19, 29]) row.append(portrait(guard(i, 1)));
    el.append(row);
  } else {
    say(
      `${group.name} · ${(s.board % PER_GROUP) + 1} of ${PER_GROUP}`,
      board.name,
      s.board % PER_GROUP ? (s.best ? `Best score ${commas(s.best)}.` : '') : `${group.brings}.`,
    );
    if (lessons[s.board]) el.append(teach(lessons[s.board]));
  }
  return el;
}

// --- The map ----------------------------------------------------------------------------------
/** A reef at the size of a thumb: its own shells in its own water, or whoever guards it. */
const thumb = (index: number) =>
  picture('reef-thumb', 100, 84, (c) => {
    const k = look[groupIndex(index)],
      { rows, boss } = boards[index];
    const g = c.createLinearGradient(0, 0, 0, 84);
    g.addColorStop(0, k.water[1]);
    g.addColorStop(1, k.water[2]);
    c.fillStyle = g;
    c.fillRect(0, 0, 100, 84);
    if (boss) {
      c.translate(50, 44);
      c.scale(0.6, 0.6);
      return guardian(c, guardianOf(index), 0, boss, 0);
    }
    const top = 42 - rows.length * 5;
    rows.forEach((row, r) =>
      [...row].forEach((kind, i) => {
        if (kind === '.') return;
        const x = 9.4 + i * 10.3,
          y = top + r * 10;
        c.fillStyle = k.ink;
        c.beginPath();
        c.roundRect(x - 0.7, y - 0.7, 10.6, 9.6, 3);
        c.fill();
        c.fillStyle = dye[kind];
        c.beginPath();
        c.roundRect(x + 0.4, y + 0.4, 8.4, 6.6, 2.2);
        c.fill();
      }),
    );
  }, 2.4);

export function reefMap(panel: HTMLElement, s: Sea, changed: () => void) {
  const done = Math.min(s.cleared, REEFS);
  const opener = button('reef-open');
  opener.append(make('b', '', 'Reef map'));
  if (done) opener.append(' ', make('small', '', `${done} of ${REEFS} clear`));
  const dialog = make('dialog', 'reef-map');
  dialog.setAttribute('aria-label', 'Reef map');
  opener.onclick = () => {
    if (!dialog.firstChild) page(dialog, s, done, choose);
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[aria-current]')?.scrollIntoView({ block: 'center' });
  };
  function choose(index: number) {
    dialog.close();
    // The reef in hand carries on where it was; any other starts afresh.
    if (index === s.board && s.stage === 'lost') depart(s);
    else if (index !== s.board || s.stage !== 'play') load(s, index);
    changed();
    document.querySelector<HTMLButtonElement>(".arc[data-game='reef'] .arc-cover:not([hidden])")?.click();
  }
  panel.replaceChildren(card(s), opener, dialog);
}

function page(dialog: HTMLDialogElement, s: Sea, done: number, choose: (index: number) => void) {
  const head = make('header'),
    title = make('div'),
    close = button('reef-close', 'Close');
  close.onclick = () => dialog.close();
  title.append(
    make('h2', '', 'Reef map'),
    make('p', '', `${done === REEFS ? 'Every reef is clear.' : `${done} of ${REEFS} reefs clear.`}${s.best ? ` Best score ${commas(s.best)}.` : ''}`),
  );
  head.append(title, close);
  const body = make('div', 'reef-groups');
  groups.forEach((group, g) => {
    const first = g * PER_GROUP,
      count = Math.max(0, Math.min(PER_GROUP, done - first)),
      locked = first > done;
    const section = make('section', 'reef-group');
    section.dataset.group = group.id;
    section.dataset.state = locked ? 'locked' : count === PER_GROUP ? 'done' : 'open';
    const banner = make('div', 'reef-banner');
    banner.append(
      picture('reef-view', 480, 190, (c) => postcard(c, g, 480, 190), 1.8),
      make('h3', '', group.name),
      make('span', 'reef-tag', locked ? 'Locked' : `${count} of ${PER_GROUP}`),
    );
    const grid = make('div', 'reef-grid');
    boards.slice(first, first + PER_GROUP).forEach((board, k) => {
      const index = first + k,
        state = index > done ? 'locked' : index < done ? 'done' : 'open';
      const pick = button('reef-pick');
      pick.disabled = state === 'locked';
      pick.dataset.reef = String(index);
      pick.dataset.state = state;
      if (board.boss) pick.dataset.boss = '';
      if (index === s.board) pick.setAttribute('aria-current', 'true');
      pick.setAttribute('aria-label', `Reef ${index + 1}, ${board.name}: ${state === 'locked' ? 'locked' : state === 'done' ? 'clear' : 'play'}`);
      const frame = make('span', 'reef-frame');
      frame.append(thumb(index), make('i', '', state === 'done' ? '✓' : String(index + 1)));
      pick.append(frame, make('span', 'reef-name', board.name));
      pick.onclick = () => choose(index);
      grid.append(pick);
    });
    section.append(banner, make('p', '', `${group.brings}.`), grid);
    body.append(section);
  });
  const guide = make('section', 'reef-powers');
  guide.append(make('h3', '', 'Power-ups'), ...(Object.keys(powers) as Power[]).map((kind) => teach(power(kind))));
  body.append(guide);
  dialog.append(head, body);
}
