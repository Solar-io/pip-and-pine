// The quay between two trips: what came up, what it earned, and what it buys.
import { fish, cuts } from './look/fish';
import { UPGRADES, buy, goalFor, price, species, stages } from './model';
import type { Angler, Species, Upgrades } from './types';
import { news } from './wall';

const icon = (paths: string) =>
  `<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
// Fixed drawings only: nothing from a saved game ever passes through markup.
const icons: Record<Exclude<keyof Upgrades, 'line'>, string> = {
  reel: icon(
    '<circle cx="22" cy="25" r="16" fill="#17655f"/><circle cx="22" cy="25" r="11" fill="#dfe6d8"/><circle cx="22" cy="25" r="5" fill="#0e2a30"/><path stroke="#0e2a30" stroke-width="4" d="m22 25 15-10"/><path stroke="#ff5635" stroke-width="7" d="m37 15 3-2"/><path stroke="#17655f" stroke-width="2" d="M22 16v-1M31 25h1M22 34v1M13 25h-1"/>',
  ),
  strength: icon(
    '<path stroke="#0e2a30" stroke-width="10.5" d="M5 31C20 33 35 35 34 21 33 9 15 9 14 21 13 35 28 33 43 31"/><path stroke="#f2b233" stroke-width="6.5" d="M5 31C20 33 35 35 34 21 33 9 15 9 14 21"/><path stroke="#0e2a30" stroke-width="10.5" d="M14.2 19C13 35 28 33 43 31" stroke-linecap="butt"/><path stroke="#ffd06a" stroke-width="6.5" d="M14 21C13 35 28 33 43 31"/><path stroke="#a65a1c" stroke-width="1.8" d="m8 29 3 5M31 14l-5 3M20 11l3 4M24 30.5l3 4.5M32 30l3 4.5M39 29l2.5 4"/>',
  ),
  hooks: icon(
    '<path stroke="#0e2a30" stroke-width="7.5" d="M29 9v20c0 13-18 13-17-1"/><path stroke="#cfd8cc" stroke-width="3.8" d="M29 9v20c0 13-18 13-17-1l5 5"/><circle cx="29" cy="8" r="4.2" stroke="#0e2a30" stroke-width="3" fill="#fff6df"/>',
  ),
};
const coin =
  '<svg viewBox="0 0 22 22" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="10.5" fill="#7d4a12"/><circle cx="11" cy="10.5" r="9.6" fill="#ffd25a"/><path fill="#a4650f" d="M4.600 11Q8 6.600 13 7.600l3.600 3 2.400-3v6.800l-2.400-2.800Q13 15.400 8 14.600 5.400 13.200 4.600 11Z"/></svg>';
const star =
  '<svg viewBox="0 0 22 22" width="19" height="19" aria-hidden="true"><path fill="#ffc94f" stroke="#7d4a12" stroke-width="1.8" stroke-linejoin="round" d="m11 1.800 2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L11 16.300l-5.700 3.100 1.200-6.400L1.800 8.500l6.400-.8Z"/></svg>';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, name: string, text = '') {
  const node = document.createElement(tag);
  node.className = name;
  node.textContent = text;
  return node;
}
/** The day's catch, in the same ink as the sea. */
function portrait(kind: Species) {
  const [l, t, r, b] = cuts[kind].box,
    canvas = el('canvas', 'tw-fish'),
    scale = 3 * Math.min(0.92, 50 / (r - l));
  canvas.width = (r - l) * scale;
  canvas.height = (b - t) * scale;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.width = `${canvas.width / 3}px`;
  const c = canvas.getContext('2d');
  if (c) {
    c.scale(scale, scale);
    c.translate(-l, -t);
    fish(c, kind, 0.1);
  }
  return canvas;
}

export function anglerShop(panel: HTMLElement, s: Angler, changed: () => void): void {
  const card = el('div', 'tw-shop');
  const head = el('div', 'tw-head');
  const next = stages[s.stage];
  const title = el('h2', 'tw-title', `${stages[s.stage - 1].name} cleared`);
  const purse = el('p', 'tw-purse');
  purse.setAttribute('role', 'status');
  const amount = el('strong', 'tw-amount');
  const pile = el('span', 'tw-coin');
  pile.innerHTML = coin;
  purse.append(pile, amount, el('span', 'tw-unit', 'coins to spend'));
  head.append(title, purse);

  const landed = (Object.keys(species) as Species[]).filter((k) => s.sold[k]);
  if (landed.length) {
    const creel = el('ul', 'tw-creel');
    creel.setAttribute('aria-label', 'Landed this trip');
    for (const kind of landed) {
      const item = el('li', '');
      const name = el('span', 'pp-audible', `${species[kind].name} `);
      item.append(portrait(kind), name, el('b', '', `× ${s.sold[kind]}`));
      creel.append(item);
    }
    head.append(creel);
  }
  const told = news(s);
  if (told) {
    const line = el('p', 'tw-news');
    line.innerHTML = star;
    line.append(told);
    head.append(line);
  }
  if (next) {
    const goal = goalFor(s.stage + 1, s.mercy);
    head.append(el('p', 'tw-next', `Next: ${next.name}. Land ${goal} coins in ${next.seconds} seconds${goal < next.goal ? `, down from ${next.goal}` : ''}.`));
  }

  const list = el('ul', 'tw-list');
  const rows = UPGRADES.map(({ key, name, does, prices }) => {
    const row = el('li', 'tw-row');
    const art = el('div', 'tw-art');
    art.innerHTML = icons[key];
    const words = el('div', 'tw-words');
    const pips = el('span', 'tw-pips');
    pips.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < prices.length; i++) pips.append(el('i', ''));
    const label = el('h3', 'tw-name', name);
    label.append(pips);
    words.append(label, el('p', 'tw-does', does));
    const button = el('button', 'tw-buy');
    button.type = 'button';
    button.onclick = () => {
      if (!buy(s, key)) return;
      refresh();
      changed();
      // A bought-out button is switched off, so hand the keyboard to the next thing for sale.
      if (button.disabled) (list.querySelector<HTMLButtonElement>('.tw-buy:enabled') ?? panel.parentElement?.querySelector<HTMLButtonElement>('.arc-cover'))?.focus({ preventScroll: true });
    };
    row.append(art, words, button);
    list.append(row);
    return () => {
      const cost = price(s, key),
        level = s.upgrades[key];
      [...pips.children].forEach((pip, i) => pip.classList.toggle('tw-on', i < level));
      row.classList.toggle('tw-full', cost === null);
      const short = cost === null ? 0 : cost - s.purse;
      button.disabled = cost === null || short > 0;
      button.replaceChildren();
      if (cost === null) button.append('All yours');
      else {
        const price = el('span', 'tw-price');
        price.innerHTML = coin;
        price.append(String(cost));
        button.append(price);
        if (short > 0) button.append(el('small', '', `${short} short`));
      }
      button.setAttribute(
        'aria-label',
        cost === null ? `${name}: nothing more to buy` : `Buy ${name.toLowerCase()} for ${cost} coins, level ${level + 1} of ${prices.length}${short > 0 ? `. ${short} coins short` : ''}`,
      );
    };
  });
  function refresh() {
    amount.textContent = String(s.purse);
    for (const update of rows) update();
  }
  refresh();
  card.append(head, list);
  const quay = el('div', 'tw-quay');
  quay.append(card);
  panel.append(quay);
}
