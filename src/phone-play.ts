import type { Bleed, Cabinet, Outlook } from './contract';
import { modern as modernRace } from './race/pine';
import { inRiver } from './race/arena';
import { fieldWheel } from './field-wheel';
import { handheld } from './handheld';
import { room, shelfFoot, shelves, spread } from './room';
import { tint } from './tint';

// A phone has one control surface and one picture: the whole screen. Before a run, on Pause
// and after the end the picture stays, and the shelf toolbar floats over the top of it, with
// the result under it. Elsewhere, pausing restores the original canvas. Neither changes the
// saved game.
export function phonePlay(
  outer: HTMLElement,
  canvas: HTMLCanvasElement,
  cart: Cabinet,
  state: unknown,
  command: (x: number, y: number) => void,
  repaint: () => void,
  bleed: Bleed,
  signal: AbortSignal,
) {
  const { media, matches: pinned } = handheld();
  const { id, width, height, grain = 2 } = cart;
  const mapHeight = id === 'pinewatch' ? 504 : id === 'lanes' ? 475 : id === 'quarry' ? 510 : 0;
  outer.dataset.game = id;
  // Keep desktop play inside the page until the player requests full screen.
  if (mapHeight && (!navigator.maxTouchPoints || matchMedia('(pointer: fine)').matches)) outer.classList.add('field-desktop');
  const wheel =
    mapHeight && outer.classList.contains('arc-defense')
      ? fieldWheel(outer, canvas, cart, state, command, mapHeight, signal)
      : null;
  // The road, the bridge and the river already reach every edge.
  const flood = id === 'runner' || !!cart.resize || (id === 'coil' && inRiver(state));
  const sheet = flood ? null : scenery(outer, canvas, cart, state);
  let active = false,
    playing = false,
    tinted = false;
  // A fluid world takes the shape of its stage, or of the whole screen, and paints any
  // leftover at the edges as bleed. Its height in units never changes.
  const stage = cart.resize ? outer.querySelector<HTMLElement>('.arc-stage') : null;
  function fill() {
    if (!stage) return;
    const box = active ? room(outer) : { width: stage.clientWidth, height: stage.clientHeight, side: 0, top: 0, bottom: 0 };
    if (!(box.width > 0 && box.height > 0)) return;
    // The toolbar floating over a paused game is one more top inset. It shrinks the picture,
    // never the world, so the shape is measured with the top inset put back.
    const w = cart.resize!(state, box.width / (box.height + box.top));
    const scale = Math.min(box.width / w, box.height / height);
    const spare = (box.height - height * scale) / 2;
    const side = box.side + (box.width - w * scale) / 2;
    spread(canvas, w, height, { ...box, side, top: box.top + spare, bottom: box.bottom + spare }, scale, bleed);
    outer.style.setProperty('--ratio', String(w / height));
  }
  // Widen the illustrated world, not the karts. Canvas width is always an even
  // number of backing pixels. The field height and steering scale stay fixed.
  function panorama() {
    fill();
    if (!active) return;
    const clear = room(outer);
    const wide = clear.width / Math.max(1, clear.height);
    if (wheel) {
      const logical = Math.max(width, Math.round(mapHeight * wide));
      if (canvas.width !== logical * 2) canvas.width = logical * 2;
    } else if (id === 'runner') {
      if (clear.width > 0) spread(canvas, height * wide, height, clear, clear.height / height, bleed);
    } else if (id === 'rally') {
      // The 3D camera can reframe the track; classic saves still draw a fixed road.
      const camera = modernRace(state);
      const upright = wide <= 1 && camera;
      const landscape = wide > (camera ? 1 : 1.5);
      outer.classList.toggle('arc-wide', upright || landscape);
      outer.classList.toggle('rally-upright', upright);
      if (upright || landscape)
        spread(canvas, Math.min(1650, height * wide), height, clear, clear.height / height, bleed);
      else {
        bleed.side = bleed.top = bleed.bottom = 0;
        if (canvas.width !== width * 2) canvas.width = width * 2;
        if (canvas.height !== height * 2) canvas.height = height * 2;
      }
    }
    sheet?.measure(mapHeight || height);
    // A board that sits in the page on a desktop leaves the page alone.
    tinted = getComputedStyle(outer).position !== 'fixed';
  }
  /** Hold the picture clear of the toolbar and the result, whatever height they have right now. */
  function shelf() {
    const foot = active && !playing ? shelfFoot(outer) : 0;
    if (foot) outer.style.setProperty('--shelf', `${foot}px`);
    else outer.style.removeProperty('--shelf');
  }
  const observer = new ResizeObserver(() => {
    shelf();
    panorama();
    // Nothing else redraws a still picture after the phone is turned.
    if ((active || cart.resize) && !playing) repaint();
  });
  observer.observe(outer);
  if (cart.resize) observer.observe(outer.querySelector('.arc-stage')!);
  for (const part of shelves(outer)) observer.observe(part);
  signal.addEventListener('abort', () => {
    observer.disconnect();
    active = false;
    tint();
  }, { once: true });
  function fit(running: boolean) {
    wheel?.clear();
    playing = running;
    active = pinned() || (running && (id === 'runner' || !!wheel));
    outer.classList.toggle('arc-live', active);
    shelf();
    outer.classList.remove('arc-wide', 'rally-upright');
    const h = active && mapHeight ? mapHeight : height;
    if (!active || !flood) {
      bleed.side = bleed.top = bleed.bottom = 0;
      if (canvas.height !== grain * h) canvas.height = grain * h;
    }
    if (!active && !stage && canvas.width !== grain * width) canvas.width = grain * width;
    if (!stage) outer.style.setProperty('--ratio', String(width / h));
    if (!active) {
      sheet?.fold();
      tint();
    }
    panorama();
  }
  const touchScreen = () => outer.classList.toggle('arc-touch', pinned());
  touchScreen();
  media.addEventListener('change', () => {
    touchScreen();
    fit(playing);
    if (!playing) repaint();
  }, { signal });
  // A swipe is always the game's: no page drag, no pull to refresh and no pinch in play.
  const still = (e: Event) => {
    if (active && playing && e.cancelable) e.preventDefault();
  };
  outer.addEventListener('touchmove', still, { signal, passive: false });
  document.addEventListener('gesturestart', still, { signal, passive: false });
  return {
    fit,
    wheel,
    /** Paint what lies around the field. Call after the field itself. */
    scenery() {
      if (!active) return;
      const shown = sheet?.paint();
      if (tinted) return;
      tinted = true;
      tint(shown ?? canvas);
    },
  };
}

// A second sheet of paper behind a framed field, inked by the game itself in the field's
// own coordinates. Lines and colours therefore meet at the frame wherever it sits.
function scenery(outer: HTMLElement, canvas: HTMLCanvasElement, cart: Cabinet, state: unknown) {
  const { surround } = cart;
  if (!surround) return null;
  const sheet = document.createElement('canvas');
  sheet.className = 'arc-scene';
  sheet.setAttribute('aria-hidden', 'true');
  const c = sheet.getContext('2d')!;
  let view: (Outlook & { kx: number; ky: number; x: number; y: number }) | undefined;
  let shown: unknown;
  let height = cart.height;
  const none = {};
  return {
    /** Read the layout once per change of size, never once per frame. */
    measure(h: number) {
      height = h;
      shown = none;
      if (!sheet.isConnected) outer.append(sheet);
      const box = sheet.getBoundingClientRect(),
        field = canvas.getBoundingClientRect();
      const x = field.left - box.left,
        y = field.top - box.top;
      const slack = Math.max(x, y, box.width - x - field.width, box.height - y - field.height);
      if (!field.width || !field.height || slack < 1) {
        sheet.remove();
        view = undefined;
        return;
      }
      const density = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(box.width * density),
        t = Math.round(box.height * density);
      if (sheet.width !== w) sheet.width = w;
      if (sheet.height !== t) sheet.height = t;
      const kx = field.width / cart.width,
        ky = field.height / h;
      view = {
        left: -x / kx,
        top: -y / ky,
        right: (box.width - x) / kx,
        bottom: (box.height - y) / ky,
        kx: kx * density,
        ky: ky * density,
        x: x * density,
        y: y * density,
      };
    },
    fold() {
      view = undefined;
      sheet.remove();
    },
    paint() {
      if (!view) return null;
      const key = surround.key?.(state, view);
      if (key !== undefined && key === shown) return sheet;
      shown = key;
      const { left, top, right, bottom } = view;
      c.save();
      c.setTransform(view.kx, 0, 0, view.ky, view.x, view.y);
      c.beginPath();
      // Tuck a little under the frame so that no rounding can open a seam.
      c.rect(left - 1, top - 1, right - left + 2, bottom - top + 2);
      c.rect(3, 3, cart.width - 6, height - 6);
      c.clip('evenodd');
      surround.paint(c, state, { left, top, right, bottom });
      c.restore();
      return sheet;
    },
  };
}
