// The paper between races: the garage, the result and the prize-giving. Built from nodes and
// textContent only, so nothing out of a backup can ever be read as markup.
import { type Brush, disc, fade, key, oval, sheet } from './ink';
import { type Mudpie, type Outcome, type Part, COIN, POINTS, ROUNDS, champion, clock, drivers, ordinal, parts, price, table } from './model';
import { themes } from './themes';
import { plans } from './tracks';
import { type Pose, drawShadow, drawTruck, kits, rig, stood } from './truck';

export type Kid = Node | string | null | false;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, name = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  if (name) made.className = name;
  made.append(...kids.filter((k): k is Node | string => !!k));
  return made;
}
export function button(name: string, label: Kid, run: () => void) {
  const made = el('button', name, label);
  made.type = 'button';
  made.addEventListener('click', run);
  return made;
}
/** A driver's number plate, in their own colour. */
export function badge(i: number, tag: 'span' | 'li' = 'span') {
  const made = el(tag, 'mp-badge', kits[i].number);
  made.style.setProperty('--paint', kits[i].paint);
  made.dataset.you = String(!i);
  return made;
}
export const money = (n: number, name = 'mp-money') => {
  const made = el('span', name, String(n));
  made.setAttribute('aria-label', `${n} in winnings`);
  return made;
};

const blurbs: Record<Part, [string, string]> = {
  engine: ['Engine', 'Quicker, everywhere'],
  tyres: ['Tyres', 'Grip in the wet'],
  shocks: ['Shocks', 'Softer landings'],
  nitro: ['Nitro', 'A bigger bottle'],
};

/** Your truck on a turntable of its own dirt. Returns the canvas and something to jolt it with. */
export function turntable(wide: number, tall: number, place: number, calm: boolean) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const [canvas, c] = sheet(wide * ratio, tall * ratio);
  canvas.className = 'mp-hero';
  canvas.style.width = `${wide}px`;
  canvas.style.height = `${tall}px`;
  canvas.setAttribute('aria-hidden', 'true');
  const theme = themes[plans[place].id];
  const k = Math.min(wide / 8.4, tall / 8.2);
  const body = rig(kits[0], k * ratio);
  let sag = 0,
    speed = 0,
    request = 0,
    last = 0,
    glow = 0;
  const frame = (now: number) => {
    if (!canvas.isConnected && last) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now || 1;
    speed += (-170 * sag - 9 * speed) * dt;
    sag += speed * dt;
    glow = Math.max(0, glow - dt * 1.6);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, wide, tall);
    const x = wide / 2,
      y = tall * 0.6;
    oval(c, x + k * 0.2, y + k * 0.42, k * 3.95, k * 2.2, 'rgba(33,14,20,.22)');
    oval(c, x, y + k * 0.2, k * 3.85, k * 2.1, theme.rut);
    oval(c, x, y, k * 3.85, k * 2.05, theme.dirt);
    c.strokeStyle = fade(theme.rut, 0.6);
    c.lineWidth = k * 0.32;
    for (const r of [0.52, 0.8]) {
      c.beginPath();
      c.ellipse(x, y, k * 3.85 * r, k * 2.05 * r, 0, 0, 7);
      c.stroke();
    }
    if (glow > 0) oval(c, x, y, k * 3.85, k * 2.05, `rgba(255,214,90,${glow * 0.7})`);
    const pose: Pose = { ...stood, x, y, angle: calm ? 0.5 : 0.5 + now / 2600, sag: Math.max(-0.4, Math.min(0.5, sag)), steer: 0.5 };
    c.save();
    c.beginPath();
    c.ellipse(x, y, k * 3.85, k * 2.05, 0, 0, 7);
    c.clip();
    drawShadow(c, body, pose, k, ratio);
    c.restore();
    drawTruck(c, body, pose, k, ratio);
    request = requestAnimationFrame(frame);
  };
  requestAnimationFrame(() => frame(performance.now()));
  return { canvas, jolt: () => ((speed = 7), (glow = 1)), stop: () => cancelAnimationFrame(request) };
}

/** Three steps of packed mud, and what everybody came for. */
export function podium(wide: number, tall: number, order: number[], won: boolean, calm: boolean) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const [canvas, c] = sheet(wide * ratio, tall * ratio);
  canvas.className = 'mp-podium';
  canvas.style.width = `${wide}px`;
  canvas.style.height = `${tall}px`;
  canvas.setAttribute('aria-hidden', 'true');
  let last = 0;
  const steps = [[1, 0.2, 0.42], [2, 0.8, 0.33], [0, 0.5, 0.57]] as const; // place, across, up
  const frame = (now: number) => {
    if (!canvas.isConnected && last) return;
    last = now || 1;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, wide, tall);
    const k = Math.min(wide / 26, tall / 15.5);
    for (const [at, across, up] of steps) {
      const x = wide * across,
        y = tall * (0.9 - up),
        half = wide * 0.145;
      c.fillStyle = key;
      c.beginPath();
      c.roundRect(x - half - 2, y - 2, half * 2 + 4, tall - y - tall * 0.03, [half * 0.3, half * 0.3, 6, 6]);
      c.fill();
      c.fillStyle = '#8a5432';
      c.beginPath();
      c.roundRect(x - half, y, half * 2, tall - y - tall * 0.05, [half * 0.28, half * 0.28, 5, 5]);
      c.fill();
      oval(c, x, y + half * 0.34, half * 0.97, half * 0.4, '#b97a4a');
      c.fillStyle = '#fff6dc';
      c.font = `700 ${Math.round(half * 0.72)}px Georgia, serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      if (at || !won) c.fillText(String(at + 1), x, tall * 0.95 - half * 0.42);
      else pie(c, x, tall * 0.95 - half * 1.02, half * 0.52);
      const hop = !at && !calm ? Math.abs(Math.sin(now / 240)) * 0.8 : 0;
      const pose: Pose = { ...stood, x, y: y - half * 0.06, up: hop, angle: Math.PI / 2 - (at - 1) * 0.12, droop: hop ? 0.2 : 0 };
      const truck = rig(kits[order[at]], k * ratio);
      drawShadow(c, truck, pose, k, ratio);
      drawTruck(c, truck, pose, k, ratio);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(() => frame(performance.now()));
  return canvas;
}
/** The Golden Pie itself. */
export function pie(c: Brush, x: number, y: number, r: number) {
  c.fillStyle = key;
  c.beginPath();
  c.ellipse(x, y, r * 1.52, r * 0.78, 0, 0, 7);
  c.fill();
  c.beginPath();
  c.moveTo(x - r * 1.4, y + r * 0.1);
  c.lineTo(x - r * 0.95, y + r * 1.12);
  c.lineTo(x + r * 0.95, y + r * 1.12);
  c.lineTo(x + r * 1.4, y + r * 0.1);
  c.fill();
  c.fillStyle = '#e39a1b';
  c.beginPath();
  c.moveTo(x - r * 1.24, y + r * 0.14);
  c.lineTo(x - r * 0.84, y + r);
  c.lineTo(x + r * 0.84, y + r);
  c.lineTo(x + r * 1.24, y + r * 0.14);
  c.fill();
  for (let i = 0; i < 9; i++) disc(c, x + Math.cos((i / 9) * Math.PI) * r * 1.22, y + r * 0.08 + Math.sin((i / 9) * Math.PI) * r * 0.5, r * 0.24, '#ffcf4a');
  oval(c, x, y, r * 1.36, r * 0.62, '#ffcf4a');
  oval(c, x, y - r * 0.02, r * 1.02, r * 0.42, '#7a4626');
  oval(c, x - r * 0.3, y - r * 0.12, r * 0.4, r * 0.13, '#a9683c');
}

const pips = (n: number) => {
  const made = el('span', 'mp-pips');
  for (let i = 0; i < 4; i++) made.append(el('i', i < n ? 'on' : ''));
  return made;
};
export function shop(s: Mudpie, spend: (part: Part) => void) {
  const made = el('div', 'mp-shop');
  for (const part of parts) {
    const cost = price(s, part);
    const [name, what] = blurbs[part];
    const tag = el('span', 'mp-price', cost === null ? 'Full' : String(cost));
    const item = button('mp-part', el('strong', '', name), () => spend(part));
    item.append(el('small', '', what), pips(s.upgrades[part]), tag);
    item.dataset.part = part;
    item.disabled = cost === null || cost > s.cash;
    item.dataset.full = String(cost === null);
    item.setAttribute('aria-label', cost === null ? `${name}, as good as it gets` : `${name}, level ${s.upgrades[part]} of 4. ${what}. Costs ${cost}.`);
    made.append(item);
  }
  return made;
}
/** Season table. After a race it also says who scored what. */
export function season(s: Mudpie, gained: number[] | null) {
  const list = el('ol', 'mp-table');
  table(s).forEach((i, at) => {
    const row = el('li', '', el('b', 'mp-rank', String(at + 1)), badge(i), el('span', 'mp-name', drivers[i]));
    if (gained) row.append(el('span', 'mp-gain', `+${gained[i]}`));
    row.append(el('strong', '', String(s.points[i])));
    row.dataset.you = String(!i);
    list.append(row);
  });
  return list;
}
export const gains = (o: Outcome) => [0, 1, 2, 3].map((i) => (i === 0 && !o.prize ? 0 : POINTS[o.order.indexOf(i)]));

export function verdict(s: Mudpie): [string, string] {
  const o = s.outcome!;
  const at = o.order.indexOf(0) + 1;
  if (!o.prize) return ['Out of time', 'No points or prize this time: they start at half the laps. Keep moving and you will get there.'];
  const title = at === 1 ? 'You won!' : `${ordinal(at)} place`;
  const line =
    o.time === null ? 'The flag fell, but you did at least half the laps, so it still counts.'
    : o.record ? `${clock(o.time)}, your best here so far.`
    : `${clock(o.time)}. Your best here is ${clock(s.best[s.round]!)}.`;
  return [title, line];
}
export function takings(s: Mudpie) {
  const o = s.outcome!;
  const row = el('p', 'mp-takings', o.prize ? `Prize ${o.prize}` : 'No prize this race');
  if (o.coins) row.append(`, and ${o.coins * COIN} for ${o.coins} ${o.coins === 1 ? 'coin' : 'coins'}`);
  row.append(money(o.prize + o.coins * COIN));
  return row;
}
export function closing(s: Mudpie): [string, string] {
  const order = table(s);
  if (champion(s)) {
    const lead = s.points[0] - s.points[order[1]];
    return ['The Golden Pie is yours', `Season ${s.season} won ${lead ? `by ${lead} ${lead === 1 ? 'point' : 'points'}` : 'on the last race'}. Next season the lanes run the other way, and everyone has been practising.`];
  }
  const back = s.points[order[0]] - s.points[0];
  return [`${drivers[order[0]]} takes the season`, `You finished ${ordinal(order.indexOf(0) + 1)}, ${back} ${back === 1 ? 'point' : 'points'} back. You keep the truck, the parts and the winnings.`];
}
export const heading = (s: Mudpie) => `Season ${s.season} · Race ${s.round + 1} of ${ROUNDS}`;
