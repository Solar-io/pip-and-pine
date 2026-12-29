const levels = ['easy', 'normal', 'hard'] as const;
type Level = (typeof levels)[number];
const names = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };

export function boardPicker(root: HTMLElement, level: Level = 'easy', choose?: (level: Level) => void): void {
  // Four and Reversi use .pp-board rather than a data-board attribute.
  const board = root.firstElementChild;
  if (!board) return;

  const row = document.createElement(choose ? 'label' : 'div');
  row.className = 'pp-board-level';
  row.append('Computer: ');
  if (choose) {
    const select = document.createElement('select');
    for (const value of levels) select.add(new Option(names[value], value));
    select.value = level;
    select.onchange = () => {
      const next = levels[select.selectedIndex];
      if (!next || next === level) return;
      const focused = document.activeElement === select;
      choose(next);
      // Dispatch redraws the whole table synchronously, including this select.
      if (focused) root.querySelector<HTMLSelectElement>('.pp-board-level select')?.focus({ preventScroll: true });
    };
    row.append(select);
  } else {
    const value = document.createElement('strong');
    value.textContent = names[level];
    row.append(value);
  }
  board.prepend(row);
}
