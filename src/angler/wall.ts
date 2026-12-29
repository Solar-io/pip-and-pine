// The trophy wall: the heaviest of every kind, kept from one voyage to the next. Text is set,
// never parsed: nothing from a saved game passes through markup.
import { badge, boards, plaque } from './look/boathouse';
import { kinds, pounds, species, stages } from './model';
import type { Angler, Species } from './types';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, name = '', text = '') {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (text) node.textContent = text;
  return node;
}
/** A canvas `w` by `h` CSS pixels, drawn afresh. */
function draw(canvas: HTMLCanvasElement, w: number, h: number, art: (c: CanvasRenderingContext2D) => void, most = 2) {
  const density = Math.min(most, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * density);
  canvas.height = Math.round(h * density);
  const c = canvas.getContext('2d');
  if (!c || !canvas.width || !canvas.height) return;
  c.scale(density, density);
  art(c);
}
function picture(name: string) {
  const canvas = el('canvas', name);
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}
// How to land one, for the kinds still missing.
const advice: Record<Species, string> = {
  minnow: 'Shallow schools. It takes any hook.',
  perch: 'Hold the hook quite still in front of it.',
  darter: 'It flees a quick hook. Lower slowly.',
  lanternfish: 'Deep down. Lift the hook past its nose.',
  pike: 'It runs sideways. Row after it.',
  koi: 'Near the bed. Drop well ahead and wait.',
  oldtom: 'He takes only live bait.',
};
const firstTrip = (kind: Species) => stages.findIndex((stage) => stage.fish[kind]) + 1;
const hint = (kind: Species) => `${firstTrip(kind) > 1 ? `${firstTrip(kind) === stages.length ? 'On' : 'From'} trip ${firstTrip(kind)}. ` : ''}${advice[kind]}`;
const hanging = (s: Angler) => kinds.filter((kind) => s.wall[kind]).length;

/** What this trip put on the wall, or null. */
export function news(s: Angler): string | null {
  const names = s.fresh.map((kind) => species[kind].name);
  if (!names.length) return null;
  if (names.length === 1) return `New on the wall: ${names[0]}, ${pounds(s.wall[s.fresh[0]]!.weight)}`;
  if (names.length > 3) return `New on the wall: ${names.length} kinds of fish`;
  return `New on the wall: ${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

function hung(s: Angler, kind: Species) {
  const trophy = s.wall[kind],
    item = el('li', 'tw-plaque'),
    plate = el('div', trophy ? 'tw-plate' : 'tw-tag');
  item.dataset.kind = kind;
  item.append(picture('tw-mount'));
  plate.append(el('h3', '', species[kind].name));
  if (trophy) {
    const tale = el('p', 'tw-tale');
    tale.append(el('span', '', stages[trophy.trip - 1].name), ' ', el('span', '', `${trophy.landed.toLocaleString('en-US')} landed`));
    plate.append(el('strong', '', pounds(trophy.weight)), tale);
    if (s.fresh.includes(kind)) item.append(el('span', 'tw-new', 'New'));
  } else plate.append(el('p', '', hint(kind)));
  item.append(plate);
  return item;
}
function hangAll(dialog: HTMLDialogElement, s: Angler) {
  const head = el('header', 'tw-wall-head'),
    words = el('div'),
    close = el('button', 'tw-close', 'Close'),
    back = picture('tw-boards'),
    list = el('ul', 'tw-plaques'),
    count = hanging(s);
  close.type = 'button';
  close.onclick = () => dialog.close();
  words.append(el('h2', '', 'Trophy wall'), el('p', '', count === kinds.length ? `All ${count} kinds. Now go for weight.` : `${count} of ${kinds.length} kinds landed`));
  head.append(words, close);
  // The rarest hangs highest.
  list.append(...[...kinds].reverse().map((kind) => hung(s, kind)));
  dialog.replaceChildren(back, head, list);
  return () => {
    // Where the wall is longer than the screen, the arrow keys must reach it too.
    list.tabIndex = list.scrollHeight > list.clientHeight ? 0 : -1;
    draw(back, dialog.clientWidth, dialog.clientHeight, (c) => boards(c, dialog.clientWidth, dialog.clientHeight), 1.5);
    for (const item of list.children as unknown as HTMLElement[]) {
      const kind = item.dataset.kind as Species,
        { offsetWidth: w, offsetHeight: h } = item;
      draw(item.querySelector('canvas')!, w, h, (c) => plaque(c, kind, w, h, h - (item.lastElementChild as HTMLElement).offsetTop, s.wall[kind]?.weight ?? 0));
    }
  };
}

/** The button that opens the wall, and the wall behind it. */
export function trophyWall(s: Angler): HTMLElement[] {
  const open = el('button', 'tw-wall-open'),
    icon = picture('tw-badge'),
    dialog = el('dialog', 'tw-wall'),
    count = hanging(s);
  open.type = 'button';
  draw(icon, 32, 32, (c) => badge(c, 32), 3);
  open.append(icon, el('span', '', 'Trophy wall'), el('small', '', `${count}/${kinds.length}`));
  open.setAttribute('aria-label', `Trophy wall, ${count} of ${kinds.length} kinds landed`);
  open.toggleAttribute('data-fresh', !!s.fresh.length);
  dialog.setAttribute('aria-label', 'Trophy wall');
  let watch: ResizeObserver | undefined;
  open.onclick = () => {
    const paint = hangAll(dialog, s);
    dialog.showModal();
    // The observer's first call paints it, and turning the phone paints it again.
    watch = new ResizeObserver(paint);
    watch.observe(dialog);
  };
  dialog.onclose = () => {
    watch?.disconnect();
    dialog.replaceChildren();
    open.focus({ preventScroll: true });
  };
  return [open, dialog];
}
