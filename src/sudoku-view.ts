import type { Context } from './contract';
import { conflict, goal, levels, peers, remaining, type Sudoku, type SudokuAction } from './sudoku-model';

const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const aids = { guides: false, box: false };
const aidKey = (name: keyof typeof aids) => `pip-and-pine:sudoku:${name}`;
try {
  for (const name of ['guides', 'box'] as const) aids[name] = localStorage.getItem(aidKey(name)) === 'on';
} catch {
  // Storage is optional for offline files.
}

// The shell keeps the table but replaces its children on moves and Undo. Key by
// clue layout, not array identity: restored history contains independent copies.
type Cursor = { selected: number; notes: boolean };
const cursors = new WeakMap<HTMLElement, Map<string, Cursor>>();

function button(text: string, click: () => void) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.onclick = click;
  return b;
}

function chooseLevel(parent: HTMLElement, s: Sudoku, c: Context<SudokuAction>) {
  const dialog = document.createElement('dialog');
  dialog.className = 'sdk-levels';
  dialog.setAttribute('aria-labelledby', 'sdk-title');
  dialog.innerHTML = `
    <h2 id="sdk-title">Difficulty</h2>
    <div class="sdk-columns" aria-hidden="true"><span>Level</span><span>Solved</span><span>Next goal</span></div>
    <div class="sdk-choices"></div>
    <p role="status"></p>
    <div class="sdk-footer"></div>`;
  const message = dialog.querySelector('p')!;
  message.textContent = c.busy
    ? 'Use Play again to start another puzzle, then choose a level.'
    : 'Choose a different level, or use New game to play this level again.';
  const footer = dialog.querySelector('.sdk-footer')!;
  const close = button(c.busy ? 'Close' : 'Cancel', () => dialog.close());
  close.autofocus = true;
  footer.append(close);
  let choice = -1;
  const start = button('Start puzzle', () => {
    if (choice < 0 || c.busy) return;
    dialog.close();
    c.dispatch(['level', choice]);
  });
  start.id = 'sudoku-start';
  start.disabled = true;
  if (!c.busy) footer.append(start);

  const options = levels.map((name, i) => {
    // A completed original v1 grid predates records. Count it just as restart does.
    const wins = s.wins?.[i] ?? (c.busy && i === 0 ? 1 : 0);
    const target = goal(wins);
    const current = i === (s.level ?? 0);
    const option = button('', () => {
      choice = i;
      options.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
      message.textContent = `Starting ${name} replaces this puzzle. You can undo the switch.`;
      start.textContent = `Start ${name}`;
      start.disabled = false;
    });
    option.dataset.level = String(i);
    option.disabled = c.busy || current;
    if (current) option.setAttribute('aria-current', 'true');
    option.setAttribute('aria-pressed', 'false');
    option.setAttribute('aria-label', `${name}, ${wins} solved, next goal ${target}`);
    for (const value of [name, wins, target]) {
      const span = document.createElement('span');
      span.textContent = String(value);
      option.append(span);
    }
    return option;
  });
  dialog.querySelector('.sdk-choices')!.append(...options);
  dialog.onclose = () => dialog.remove();
  parent.append(dialog);
  dialog.showModal();
}

export function renderSudoku(root: HTMLElement, s: Sudoku, c: Context<SudokuAction>) {
  const layouts = cursors.get(root) ?? new Map<string, Cursor>();
  const puzzle = s.givens.join('');
  const cursor = layouts.get(puzzle) ?? { selected: -1, notes: false };
  layouts.set(puzzle, cursor);
  cursors.set(root, layouts);

  const panel = document.createElement('section');
  panel.className = 'ppz ppz-sudoku';
  panel.innerHTML = `
    <div class="ppz-head"><strong></strong><span role="status"></span></div>
    <div class="ppz-grid" role="group" aria-label="Sudoku board. Use arrow keys to move, N for notes."></div>
    <div class="ppz-actions" role="group" aria-label="Number keys"></div>
    <div class="ppz-aids"></div>`;
  const header = panel.querySelector('.ppz-head')!;
  const status = header.querySelector('span')!;
  const level = levels[s.level ?? 0];
  const picker = button(level, () => chooseLevel(panel, s, c));
  picker.id = 'sudoku-level';
  picker.setAttribute('aria-haspopup', 'dialog');
  picker.setAttribute('aria-label', `${level}, difficulty and goals`);
  header.prepend(picker);
  header.querySelector('strong')!.textContent = `${s.digits.filter(Boolean).length} / 81`;

  const grid = panel.querySelector<HTMLElement>('.ppz-grid')!;
  const cells = s.digits.map((d, i) => {
    const cell = button(d ? String(d) : '', () => {
      select(i);
      cell.focus({ preventScroll: true });
    });
    cell.onfocus = () => select(i);
    cell.disabled = c.busy;
    const marks = s.notes?.[i] ?? 0;
    const digits = numbers.filter((n) => marks & (1 << (n - 1)));
    if (d) cell.dataset.digit = String(d);
    else if (marks) {
      const notes = document.createElement('span');
      notes.className = 'sdk-marks';
      notes.setAttribute('aria-hidden', 'true');
      for (const n of digits) {
        const mark = document.createElement('span');
        mark.style.gridArea = `${Math.ceil(n / 3)} / ${((n - 1) % 3) + 1}`;
        mark.textContent = String(n);
        notes.append(mark);
      }
      cell.append(notes);
    }
    const bad = conflict(s, i);
    const content = d || (marks ? `notes ${digits.join(', ')}` : 'empty');
    const coord = `Row ${Math.floor(i / 9) + 1}, column ${(i % 9) + 1}`;
    cell.setAttribute('aria-label', `${coord}, ${content}${s.givens[i] ? ', clue' : ''}${bad ? ', duplicate' : ''}`);
    cell.classList.toggle('given', !!s.givens[i]);
    cell.classList.toggle('bad', bad);
    return cell;
  });
  grid.append(...cells);
  const duplicate = cells.some((cell) => cell.classList.contains('bad'));

  const keys = [...numbers, 0].map((n) => {
    const key = button(n ? String(n) : 'Erase', () => enter(n));
    if (n) {
      const left = remaining(s, n);
      key.dataset.digit = String(n);
      key.dataset.remaining = String(left);
      const count = document.createElement('small');
      count.textContent = `${left} left`;
      key.append(count);
    } else {
      key.setAttribute('aria-keyshortcuts', 'Backspace Delete');
      key.title = 'Erase the number or all notes in this square';
    }
    return key;
  });
  panel.querySelector('.ppz-actions')!.append(...keys);
  const tools = panel.querySelector('.ppz-aids')!;
  const notes = button('Notes', () => {
    cursor.notes = !cursor.notes;
    update();
  });
  notes.id = 'sudoku-notes';
  notes.title = 'Toggle pencil marks (N)';
  notes.setAttribute('aria-keyshortcuts', 'N');
  notes.disabled = c.busy;
  tools.append(notes);
  for (const [name, label] of [['guides', 'Guides'], ['box', 'Hide used']] as const) {
    const toggle = button(label, () => {
      aids[name] = !aids[name];
      try {
        localStorage.setItem(aidKey(name), aids[name] ? 'on' : 'off');
      } catch {
        // Session only.
      }
      toggle.setAttribute('aria-pressed', String(aids[name]));
      update();
    });
    if (name === 'guides') toggle.title = 'Highlight the row, column and 3×3 box';
    toggle.id = `sudoku-${name}`;
    toggle.setAttribute('aria-pressed', String(aids[name]));
    tools.append(toggle);
  }

  function select(i: number) {
    if (i === cursor.selected) return;
    cursor.selected = i;
    update();
  }

  function update() {
    const { selected, notes: pencil } = cursor;
    const value = s.digits[selected];
    const locked = selected < 0 || !!s.givens[selected] || c.busy;
    const first = selected < 0 ? s.digits.indexOf(0) : selected;
    cells.forEach((cell, i) => {
      cell.tabIndex = i === first ? 0 : -1;
      cell.setAttribute('aria-pressed', String(i === selected));
      cell.classList.toggle('pick', i === selected);
      cell.classList.toggle('match', i !== selected && !!value && s.digits[i] === value);
      cell.classList.toggle('peer', aids.guides && selected >= 0 && peers[selected].includes(i));
    });
    notes.setAttribute('aria-pressed', String(pencil));
    keys.forEach((key) => {
      const n = Number(key.dataset.digit);
      if (!n) {
        key.disabled = locked || (!value && !s.notes?.[selected]);
        return;
      }
      const hidden = aids.box && selected >= 0 && peers[selected].some((j) => s.digits[j] === n);
      key.style.visibility = hidden ? 'hidden' : 'visible';
      key.disabled = hidden || locked || (pencil && !!value);
      const marked = (s.notes?.[selected] ?? 0) & (1 << (n - 1));
      const verb = pencil ? (marked ? 'Remove note' : 'Add note') : 'Enter';
      key.setAttribute('aria-label', `${verb} ${n}, ${key.dataset.remaining} left`);
    });
    if (c.busy) status.textContent = 'Complete';
    else if (duplicate) status.textContent = 'Repeated digit';
    else if (selected < 0) status.textContent = 'Pick a square';
    else if (s.givens[selected]) status.textContent = 'Printed clue';
    else if (pencil && value) status.textContent = 'Erase to note';
    else status.textContent = pencil ? 'Toggle notes' : 'Pick a number';
  }

  // One input path: a hidden digit cannot be entered from the keyboard either.
  function enter(n: number) {
    const { selected, notes } = cursor;
    if (keys[n ? n - 1 : 9].disabled) return;
    if (notes && n) c.dispatch(['note', selected, n]);
    else if (!n || n !== s.digits[selected]) c.dispatch([selected, n]);
  }

  panel.onkeydown = (e) => {
    if (c.busy || e.altKey || e.ctrlKey || e.metaKey || e.isComposing || panel.querySelector('dialog[open]')) return;
    const i = cursor.selected;
    if (e.key.toLowerCase() === 'n') {
      e.preventDefault();
      if (!e.repeat) notes.click();
    } else if (/^[0-9]$/.test(e.key) || e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      if (!e.repeat) enter(Number(e.key) || 0);
    } else if (i >= 0 && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      let next = i;
      if (e.key === 'ArrowUp' && i >= 9) next -= 9;
      if (e.key === 'ArrowDown' && i < 72) next += 9;
      if (e.key === 'ArrowLeft' && i % 9) next--;
      if (e.key === 'ArrowRight' && i % 9 < 8) next++;
      cells[next].focus();
    }
  };
  update();
  root.replaceChildren(panel);
  if (!c.busy && cursor.selected >= 0) cells[cursor.selected].focus({ preventScroll: true });
}
