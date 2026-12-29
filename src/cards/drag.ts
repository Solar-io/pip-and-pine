import { element } from './art';

// A drag lives for one pointer, not one deal. The table can repaint selection
// without remounting the game, and dispatch can replace it during pointerup.
export function cardDrag<S, T>(root: HTMLElement, drop: (source: S, target: T) => void) {
  const targets = new WeakMap<Element, T>();
  let cancel: (() => void) | undefined;

  function source(button: HTMLButtonElement, value: S, count = 1) {
    button.classList.add('pc-grabbable');
    button.oncontextmenu = e => e.preventDefault();
    button.onpointerdown = down => {
      if (!down.isPrimary || down.button !== 0 || button.disabled || cancel) return;
      const id = down.pointerId;
      const events = new AbortController();
      const { signal } = events;
      button.setPointerCapture(id);
      const origin = button.getBoundingClientRect();
      const cards = [button];
      while (cards.length < count) cards.push(cards.at(-1)!.nextElementSibling as HTMLButtonElement);
      let layer: HTMLElement | undefined;
      let lifted: HTMLElement | undefined;
      const moved = (e: PointerEvent) => Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) >= 6;

      function follow(e: PointerEvent) {
        if (e.pointerId !== id || (!lifted && !moved(e))) return;
        if (!lifted) {
          layer = element('div', 'pc-drag-layer');
          layer.setAttribute('aria-hidden', 'true');
          lifted = element('div', 'pc-column pc-lift');
          lifted.style.width = `${origin.width}px`;
          for (const card of cards) {
            lifted.append(card.firstElementChild!.cloneNode(true));
            card.classList.add('pc-origin');
          }
          layer.append(lifted);
          button.closest('.pc-table')!.prepend(layer);
          const frame = layer.getBoundingClientRect();
          lifted.style.left = `${origin.left - frame.left}px`;
          lifted.style.top = `${origin.top - frame.top}px`;
        }
        lifted.style.transform = `translate(${e.clientX - down.clientX}px, ${e.clientY - down.clientY}px)`;
      }
      function clear() {
        events.abort();
        cancel = undefined;
        layer?.remove();
        for (const card of cards) card.classList.remove('pc-origin');
        if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
      }
      function interrupt() {
        clear();
        suppressClick(root, id);
      }
      cancel = interrupt;
      button.addEventListener('pointermove', follow, { signal });
      button.addEventListener('pointerup', e => {
        if (e.pointerId !== id) return;
        if (!lifted && !moved(e)) return clear(); // native click, including keyboard selection
        interrupt();
        let hit = document.elementFromPoint(e.clientX, e.clientY);
        while (hit && hit !== root && !targets.has(hit)) hit = hit.parentElement;
        if (hit && targets.has(hit)) drop(value, targets.get(hit)!);
      }, { signal });
      const lost = (e: PointerEvent) => { if (e.pointerId === id) interrupt(); };
      button.addEventListener('pointercancel', lost, { signal });
      button.addEventListener('lostpointercapture', lost, { signal });
      window.addEventListener('scroll', interrupt, { signal, capture: true });
      window.addEventListener('resize', interrupt, { signal });
      window.addEventListener('keydown', interrupt, { signal, capture: true });
      window.addEventListener('pointerdown', interrupt, { signal, capture: true });
    };
  }
  const pause = () => cancel?.();
  return { source, target: (node: HTMLElement, value: T) => targets.set(node, value), pause, destroy: pause };
}

// Pointer capture routes even an invalid drop's compatibility click to the
// original button. Guard the stable root through synchronous game redraws.
function suppressClick(root: HTMLElement, id: number) {
  const guard = new AbortController();
  const options = { capture: true, signal: guard.signal };
  const stop = () => guard.abort();
  root.addEventListener('pointerdown', stop, options);
  root.addEventListener('click', e => {
    if (!e.detail || ('pointerId' in e && e.pointerId !== id)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    stop();
  }, options);
}
