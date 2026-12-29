// The pre-start page of skins and kings. Built from the game's own tables, never from save text.
import { kings, skins } from './depth';
import type { Arena } from './world';

export function wardrobe(
  outer: HTMLElement,
  bar: HTMLElement,
  state: Arena,
  running: () => boolean,
  change: () => void,
) {
  const open = document.createElement('button');
  open.className = 'coil-open';
  open.textContent = 'Skins & kings';
  open.setAttribute('aria-expanded', 'false');
  bar.append(open);
  let sheet: HTMLElement | undefined;
  function shut() {
    sheet?.remove();
    sheet = undefined;
    open.setAttribute('aria-expanded', 'false');
  }
  function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '', name = '') {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (name) node.className = name;
    parent.append(node);
    return node;
  }
  open.onclick = () => {
    if (sheet) return shut();
    if (running() || state.tick) return;
    const { records, depth } = state;
    if (!depth) return;
    open.setAttribute('aria-expanded', 'true');
    sheet = add(outer, 'div', '', 'coil-sheet');
    sheet.setAttribute('role', 'group');
    sheet.setAttribute('aria-label', 'Skins and kings');
    // Escape closes this page; left to the game it would start the run.
    sheet.onkeydown = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      shut();
      open.focus();
    };
    const done = add(sheet, 'button', 'Done', 'coil-done');
    done.onclick = () => {
      shut();
      open.focus();
    };
    add(sheet, 'p', 'Skins and beaten kings are shared by Quiet, Swift and Wild.');
    add(sheet, 'h3', 'Your skin');
    const buttons: HTMLButtonElement[] = [];
    skins.forEach((skin, i) => {
      const earned = skin.earned(records, depth.beaten);
      const button = add(sheet!, 'button', '', 'coil-skin');
      const dot = add(button, 'i');
      dot.style.background = `linear-gradient(135deg, ${skin.livery[1]} 55%, ${skin.livery[0]} 55%)`;
      const words = add(button, 'span');
      add(words, 'b', skin.name);
      add(words, 'small', earned ? 'Earned' : `Locked. ${skin.goal}`);
      button.disabled = !earned;
      button.setAttribute('aria-pressed', String(depth.skin === i));
      button.onclick = () => {
        if (running() || state.tick) return;
        depth.skin = i;
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
        change();
      };
      buttons.push(button);
    });
    add(sheet, 'h3', 'Rival kings');
    add(sheet, 'p', 'They arrive after the first minute.');
    kings.forEach((king, i) => {
      const line = add(sheet!, 'p', '', 'coil-king');
      add(line, 'b', `${depth.beaten & (1 << i) ? '✓ Beaten' : 'To beat'}: ${king.name}. `);
      line.append(king.habit);
    });
    done.focus();
  };
  return { shut };
}
