// The stopped screens: before a cup, and between its matches. Plain DOM; names and numbers
// all come from the rules, never from the saved text.
import {
  YARDS,
  between,
  deal,
  fresh,
  sides,
  tournament,
  yardOf,
  type Yard,
} from './fuse-model';
import { facePicture, yardPicture } from './fuse-art/pictures';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function choice(label: string, on: boolean, pick: () => void, ...pictures: Node[]) {
  const b = el('button');
  b.type = 'button';
  b.append(...pictures, el('span', label));
  b.setAttribute('aria-pressed', String(on));
  b.onclick = pick;
  return b;
}
export function fuseSetup(panel: HTMLElement, s: Yard, changed: () => void) {
  // A one-yard round that was never started has nothing to keep: give it the cup.
  if (!s.v && !s.time && !s.charges.length) {
    for (const key of Object.keys(s)) delete (s as unknown as Record<string, unknown>)[key];
    Object.assign(s, tournament({ level: 'easy' }));
    changed();
  }
  const redraw = () => {
    panel.replaceChildren();
    fuseSetup(panel, s, changed);
    changed();
  };
  const start = fresh(s);
  if (!start && !between(s)) return;
  const box = el('div', '', `fuse-card ${start ? 'fuse-start' : 'fuse-between'}`);
  if (!start) {
    // The yard itself shows who won. Say it here too, for anyone who cannot see that.
    const [a, b] = s.wins!,
      [left, right] = sides(s),
      w = s.over!.winner;
    const head = w === -1 ? 'Nobody took' : w === 0 && s.players === 1 ? 'You took' : `${sides(s)[w]} took`;
    const next = (s.arena! + 1) % YARDS.length,
      about = el('div');
    about.append(el('small', 'Next yard'), el('strong', YARDS[next]!.name), el('p', YARDS[next]!.twist));
    const card = el('div', '', 'fuse-next');
    card.append(yardPicture(next), about);
    box.append(el('p', `${head} ${yardOf(s).name}`, 'pp-audible'), el('p', `${left} ${a} · ${b} ${right}`, 'fuse-score pp-audible'), card);
    panel.append(box);
    return;
  }
  // Rivals and first yard are chosen for the whole cup.
  const about = el('div', '', 'fuse-about');
  about.append(el('strong', 'First to three wins'));
  if (s.players === 1) {
    const row = el('div', '', 'fuse-levels');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'Rivals');
    for (const [level, label, faces] of [
      ['easy', 'Easy rivals', ['badger', 'stoat']],
      ['normal', 'Normal rivals', ['badger', 'stoat', 'mole']],
    ] as const)
      row.append(
        choice(
          label,
          s.level === level,
          () => {
            s.level = level;
            deal(s);
            redraw();
          },
          ...faces.map((who, i) => facePicture(who, i + 1)),
        ),
      );
    about.append(row);
  } else {
    const row = el('div', '', 'fuse-seats');
    for (const [i, who] of (['fox', 'hare'] as const).entries()) {
      const seat = el('p');
      seat.dataset.seat = String(i);
      seat.append(facePicture(who, i), el('b', sides(s)[i]));
      row.append(seat);
    }
    about.append(row);
  }
  about.append(el('p', yardOf(s).twist, 'fuse-twist'));
  const row = el('div', '', 'fuse-yards');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'First yard');
  YARDS.forEach((yard, i) =>
    row.append(
      choice(
        yard.name,
        s.arena === i,
        () => {
          s.arena = i;
          deal(s);
          redraw();
        },
        yardPicture(i),
      ),
    ),
  );
  box.append(about, row);
  panel.append(box);
}
