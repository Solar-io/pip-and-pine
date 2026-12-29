export function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = text;
  return el;
}
export function button(cls: string, text: string, click: () => void) {
  const el = node('button', cls, text);
  el.type = 'button';
  el.onclick = click;
  return el;
}
export function gridKeys(grid: HTMLElement, n: number) {
  // One tab stop per board. Arrow keys explore; Tab goes on to the rack or actions.
  grid.addEventListener('focusin', e => {
    for (const cell of grid.children) (cell as HTMLElement).tabIndex = cell === e.target ? 0 : -1;
  });
  grid.onkeydown = (e) => {
    const i = [...grid.children].indexOf(e.target as HTMLElement);
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: n, ArrowUp: -n };
    if (i < 0 || !Object.hasOwn(step, e.key)) return;
    e.preventDefault();
    const j = i + step[e.key];
    if (Math.abs(step[e.key]) === 1 && Math.floor(j / n) !== Math.floor(i / n)) return;
    (grid.children[j] as HTMLElement | undefined)?.focus({ preventScroll: true });
  };
}
export const coord = (i: number, n: number) => `${String.fromCharCode(65 + i % n)}${1 + Math.floor(i / n)}`;
