import type { Cabinet } from './contract';
import { fieldOrders, type Site } from './field-orders';
import { quarrySite } from './quarry';
import { watchSite } from './pinewatch';
import { lampSite } from './lanes';
import { room } from './room';
import { WaveClock } from './waves';

// Local silhouettes: the same equipment can be recognized before purchase and after placement.
const art: Record<string, string> = {
  Cannon:
    '<circle cx="14" cy="18" r="10" fill="#4bbaa6"/><path d="M10 14 24 3l6 7-14 11Z" fill="#95dbbb"/><circle cx="14" cy="18" r="5" fill="#154942"/>',
  Mortar:
    '<path d="M3 24h25v5H3z" fill="#ffae51"/><circle cx="16" cy="15" r="12" fill="#e96a35"/><circle cx="17" cy="12" r="8" fill="#ffcf69"/><circle cx="17" cy="12" r="5" fill="#532536"/>',
  Frost: '<path d="M16 1 26 13 16 31 6 13Z" fill="#34d5ff"/><path d="m16 1 2 12-2 18-5-17Z" fill="#efffff"/>',
  Bolts: '<path d="M17 1 4 18h10l-3 13 17-20H17Z" fill="#ffde6c"/>',
  Wall: '<path d="M3 6h6v5h4V6h6v5h4V6h6v21H3Z" fill="#f0ad67"/><path d="M3 17h26M10 17v10M21 17v10"/>',
  Archer: '<path d="M4 4q27 0 24 24ZM3 29 26 5M19 5h7v7" stroke="#ffcf73" fill="none" stroke-width="3"/>',
  Ember:
    '<path d="M18 1Q33 15 24 26T5 21L9 9l4 7Z" fill="#ff7543"/><path d="m18 15 4 10-5 4-6-4Z" fill="#ffe36d"/>',
  Warden: '<circle cx="12" cy="13" r="8" fill="#d9e6ea"/><path d="M4 30 7 20h11l3 10Z" fill="#35c4b4"/><path d="m17 17 8-8M21 4l9 9-4 4-9-9Z" fill="#f4f8fa" stroke-width="2.5"/>',
  Max: '<path d="M3 26 4 8l7 8 5-12 5 12 7-8 1 18Z" fill="#ffd93d"/>',
  Upgrade: '<path d="M16 2 2 16h8v13h12V16h8Z" fill="#8ee3a9"/>',
  Sell: '<circle cx="16" cy="16" r="13" fill="#e38a36"/><circle cx="16" cy="15" r="10" fill="#ffd16c"/><path d="M11 15h10" stroke-width="3"/>',
  Shield: '<path d="m16 2 12 5q0 16-12 23Q4 23 4 7Z" fill="#84dafa"/>',
  Wick: '<path d="M6 8h20v16H6ZM10 4h12M10 28h12" fill="#ffad56"/><ellipse cx="16" cy="16" rx="5" ry="8" fill="#fff2b3"/>',
};

export function fieldWheel(
  outer: HTMLElement,
  canvas: HTMLCanvasElement,
  cart: Cabinet,
  state: any,
  command: (x: number, y: number) => void,
  height: number,
  signal: AbortSignal,
) {
  const { id, width } = cart;
  const wheel = document.createElement('div');
  wheel.className = 'field-wheel';
  wheel.setAttribute('role', 'group');
  wheel.hidden = true;
  const wave = document.createElement('button');
  wave.className = 'field-wave';
  const title = document.createElement('strong');
  title.className = 'field-caption';
  const close = document.createElement('button');
  close.className = 'field-close';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Close menu');
  outer.append(wheel);
  const clock = new WaveClock();
  const auto = document.createElement('button');
  auto.className = 'field-auto';
  auto.textContent = 'Auto';
  auto.setAttribute('aria-label', 'Auto waves');
  auto.setAttribute('aria-pressed', 'false');
  auto.title = 'Start the next wave after five seconds';
  const count = document.createElement('span');
  count.className = 'wave-count';
  count.hidden = true;
  count.setAttribute('role', 'timer');
  const exit = document.createElement('button');
  exit.className = 'field-exit';
  exit.setAttribute('aria-label', 'Exit full screen');
  exit.title = 'Exit full screen';
  exit.innerHTML =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5"/></svg>';
  exit.onclick = () => document.getElementById('fullscreen')?.click();
  outer.querySelector('.arc-pace')!.before(wave);
  outer.querySelector('.arc-pause')!.after(exit);
  outer.querySelector('.arc-hud strong')!.before(auto);
  wave.append(count);
  const waveLabel = document.createElement('span');
  wave.prepend(waveLabel);
  const site = (): Site =>
    id === 'quarry' ? quarrySite(state) : id === 'pinewatch' ? watchSite(state) : lampSite(state);
  const current = () => (id === 'lanes' ? state.row : state.selected);
  let target = -1,
    phase = false,
    signature = '',
    preview: number[] | undefined;
  const active = () => outer.classList.contains('arc-live') && outer.dataset.running === 'true';
  const clear = () => {
    target = -1;
    signature = '';
    wheel.hidden = true;
    preview = undefined;
  };
  close.onclick = clear;
  function locate(view: Site) {
    const b = canvas.getBoundingClientRect(),
      root = outer.getBoundingClientRect();
    const x = b.left - root.left + (view.center[0] * b.width) / width;
    const y = b.top - root.top + (view.center[1] * b.height) / height;
    const w = wheel.offsetWidth,
      h = wheel.offsetHeight;
    const { side, top: brow, bottom: chin } = room(outer);
    const left = Math.min(root.width - side - w - 5, Math.max(side + 5, x - w / 2));
    const top = Math.min(root.height - chin - h - 4, Math.max(brow + 38, y - h / 2 + 14));
    wheel.style.left = `${left}px`;
    wheel.style.top = `${top}px`;
    wheel.style.setProperty('--tip-x', `${x - left}px`);
    wheel.style.setProperty('--tip-y', `${y - top}px`);
  }
  function render(view: Site) {
    if (!view.choices.length) return clear();
    preview = view.preview;
    title.textContent = view.title;
    wheel.setAttribute('aria-label', view.title);
    wheel.dataset.count = String(view.choices.length);
    wheel.replaceChildren(title, close);
    view.choices.forEach((choice, i) => {
      const key = document.createElement('button');
      key.className = 'field-item';
      key.disabled = !!choice.disabled;
      key.setAttribute('aria-label', [choice.name, choice.price, choice.detail].filter(Boolean).join(' · '));
      if (choice.selected !== undefined) key.setAttribute('aria-pressed', String(choice.selected));
      // Only constant illustration data goes into markup. Labels always use text nodes.
      const icon = art[choice.name];
      if (icon)
        key.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true" stroke="#201e29" stroke-width="1.5" stroke-linejoin="round">${icon}</svg>`;
      const name = document.createElement('span'),
        price = document.createElement('b');
      name.textContent = choice.name;
      price.textContent = choice.price;
      key.append(name, price);
      if (choice.detail) key.title = choice.detail;
      key.onclick = () => {
        if (!active() || target !== current() || phase !== state.live) return clear();
        const now = site().choices[i];
        if (!now || now.disabled || now.name !== choice.name) return;
        clear();
        for (const [x, y] of now.taps) command(x, y);
      };
      wheel.append(key);
    });
    wheel.hidden = false;
    locate(view);
  }
  function tap(x: number, y: number) {
    if (!active()) return false;
    if (target !== -1) {
      clear();
      return true;
    }
    if (y >= height - 0.01) return true;
    command(x, y);
    const view = site();
    if (id === 'pinewatch' && Math.hypot(x - view.center[0], y - view.center[1]) >= 39) return true;
    if (id === 'quarry' && (Math.abs(x - view.center[0]) > 29 || Math.abs(y - view.center[1]) > 29))
      return true;
    if (id === 'lanes' && (y < 70 || (state.live && x > 115))) return true;
    target = current();
    phase = state.live;
    render(view);
    signature = JSON.stringify(view);
    return true;
  }
  const primary = () => {
    const actions = fieldOrders(id, state).actions;
    return id === 'lanes' ? actions[2] : actions[actions.length - 1];
  };
  // Only a ready, idle wave may count down. In combat the same key is a
  // tactical action (Bloom, Signal or Track) and must never fire automatically.
  function advance(now: number) {
    if (!clock.auto || !active()) return;
    const ready = !state.live && !primary().disabled && cart.result(state) === null;
    if (clock.advance(now, ready)) {
      const action = primary();
      clear();
      command(action.x, action.y);
    }
  }
  auto.onclick = () => {
    if (!active()) return;
    clock.toggle();
    auto.setAttribute('aria-pressed', String(clock.auto));
    auto.title = clock.auto ? 'Stop automatic waves' : 'Start the next wave after five seconds';
    advance(performance.now());
    update();
  };
  wave.onclick = () => {
    if (!active()) return;
    const action = primary();
    clear();
    if (action.disabled) return;
    command(action.x, action.y);
    if (id === 'quarry' && state.live && action.label === 'Track lead') {
      target = current();
      phase = true;
      render(site());
    }
  };
  function update() {
    if (!active()) return clear();
    const action = primary();
    wave.hidden = id === 'pinewatch' && (state.live || action.disabled === true);
    const text = action.label.replace(/^Start /, '').replace(/^Send wave /, 'Wave ');
    if (waveLabel.textContent !== text) waveLabel.textContent = text;
    const seconds = state.live ? 0 : clock.seconds;
    count.hidden = !seconds;
    if (seconds && count.textContent !== `${seconds}s`) count.textContent = `${seconds}s`;
    if (wave.disabled !== !!action.disabled) wave.disabled = !!action.disabled;
    if (target === -1) return;
    if (target !== current() || phase !== state.live) return clear();
    const view = site(),
      key = JSON.stringify(view);
    if (key !== signature) {
      render(view);
      signature = key;
    }
  }
  outer.addEventListener(
    'click',
    (e) => {
      if (e.target === outer) clear();
    },
    { signal },
  );
  const observer = new ResizeObserver(() => {
    if (!wheel.hidden) locate(site());
  });
  observer.observe(canvas);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  function trace(c: CanvasRenderingContext2D) {
    if (!preview?.length) return;
    c.save();
    c.beginPath();
    for (const i of preview) c.lineTo(34 + (i % 11) * 57, 80 + Math.floor(i / 11) * 57);
    c.strokeStyle = '#123c42';
    c.lineWidth = 8;
    c.stroke();
    c.setLineDash([8, 8]);
    c.strokeStyle = '#82ffdc';
    c.lineWidth = 4;
    c.stroke();
    c.restore();
  }
  return { tap, update, clear, trace, advance, pause: () => clock.pause(performance.now()) };
}
