// A hand of up to thirteen cards under one thumb. A tap plays. Sliding along the hand
// raises each card in turn and plays nothing, so a crowded hand can be read first.
// Pulling a card up out of the hand carries it to the table.
export interface Grip {
  /** Play, or mark, this card. `from` is where the card was let go. */
  choose(card: number, from: DOMRect): void;
  allowed(card: number): boolean;
  refuse(card: number): void;
}
const SLOP = 9, LIFT = 26;

export function grip(hand: HTMLElement, buttons: Map<number, HTMLElement>, act: Grip) {
  let down: { id: number; x: number; y: number; card: number | null } | undefined;
  let sliding = false, quiet = false;
  let carried: { card: number; el: HTMLElement } | undefined;
  let spots: { card: number; box: DOMRect }[] = [];

  function raise(card: number | null) {
    for (const [c, el] of buttons) el.classList.toggle('tk-raised', c === card);
  }
  function under(x: number, y: number) {
    // The front row covers the lower half of the back row; within a row the nearest left edge wins.
    const rows = [...new Set(spots.map(s => Math.round(s.box.top / 12)))].sort((a, b) => b - a);
    const row = rows.find(r => y >= r * 12 - 8) ?? rows.at(-1);
    const line = spots.filter(s => Math.round(s.box.top / 12) === row);
    return (line.filter(s => s.box.left <= x).at(-1) ?? line[0])?.card ?? null;
  }
  function drop() {
    if (carried) {
      carried.el.style.translate = '';
      carried.el.classList.remove('tk-carried');
    }
    carried = undefined;
  }
  function end() {
    if (down && hand.hasPointerCapture?.(down.id)) hand.releasePointerCapture(down.id);
    down = undefined;
    sliding = false;
  }
  hand.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button || down) return;
    quiet = false;
    const target = (e.target as Element).closest<HTMLElement>('[data-card]');
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, card: target ? Number(target.dataset.card) : null };
    raise(null);
    // Resting places, without the lift that marks a playable card.
    spots = [...buttons].map(([card, el]) => ({ card, box: el.getBoundingClientRect() }));
  });
  hand.addEventListener('pointermove', e => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!sliding) {
      if (Math.hypot(dx, dy) < SLOP) return;
      sliding = quiet = true;
      hand.setPointerCapture?.(down.id);
    }
    const top = Math.min(...spots.map(s => s.box.top));
    const upward = dy < -LIFT && Math.abs(dy) > Math.abs(dx) * .8;
    if (carried || e.clientY < top - 6 || (upward && down.card !== null)) {
      const card = carried?.card ?? (upward ? down.card : under(e.clientX, down.y));
      if (card === null) return;
      if (!carried) {
        carried = { card, el: buttons.get(card)! };
        raise(null);
        carried.el.classList.add('tk-carried');
      }
      const home = spots.find(s => s.card === card)!.box;
      carried.el.style.translate = `${e.clientX - home.left - home.width / 2}px ${e.clientY - home.top - home.height * .55}px`;
      if (e.clientY > top + 30 && dy > -LIFT) drop();
      return;
    }
    raise(under(e.clientX, e.clientY));
  });
  hand.addEventListener('pointerup', e => {
    if (!down || e.pointerId !== down.id) return;
    const held = carried;
    end();
    if (!held) return; // A tap arrives as a click. A slide leaves its card raised.
    const from = held.el.getBoundingClientRect();
    drop();
    if (act.allowed(held.card)) act.choose(held.card, from);
    else act.refuse(held.card);
  });
  hand.addEventListener('pointercancel', () => { drop(); raise(null); end(); });
  hand.addEventListener('click', e => {
    if (!quiet) return;
    quiet = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);
}
