/** Average colour of part of a canvas, or nothing where a canvas cannot be read back. */
function blend(source: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
  const chip = document.createElement('canvas');
  chip.width = w > h ? 24 : 1;
  chip.height = w > h ? 1 : 24;
  const c = chip.getContext('2d', { willReadFrequently: true });
  if (!c) return '';
  c.imageSmoothingQuality = 'high';
  c.drawImage(source, x, y, w, h, 0, 0, chip.width, chip.height);
  const { data } = c.getImageData(0, 0, chip.width, chip.height);
  const sum = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) for (let k = 0; k < 3; k++) sum[k] += data[i + k];
  return '#' + sum.map((v) => Math.round((v * 4) / data.length).toString(16).padStart(2, '0')).join('');
}

let plain: string | undefined;
/**
 * Colour what the browser keeps for itself, its bars and the strips beside a notch, from
 * the edges of a full-screen picture, or from the two colours a drawn table names. They
 * cannot be painted, only tinted. No picture gives the page its own colours back.
 */
export function tint(source?: HTMLCanvasElement | readonly [top: string, bottom: string]) {
  const page = document.documentElement.style,
    theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const wash = (top: string, bottom: string) => {
    page.setProperty('--edge-top', top);
    page.setProperty('--edge-bottom', bottom);
    if (theme) {
      plain ??= theme.content;
      theme.content = top;
    }
  };
  if (!source) {
    page.removeProperty('--edge-top');
    page.removeProperty('--edge-bottom');
    if (theme && plain !== undefined) theme.content = plain;
    plain = undefined;
    return;
  }
  if (!('width' in source)) return wash(...source);
  const { width: w, height: h } = source;
  if (!w || !h) return;
  const [top, bottom] =
    w > h
      ? [blend(source, 0, h * 0.1, 8, h * 0.8), blend(source, w - 8, h * 0.1, 8, h * 0.8)]
      : [blend(source, 0, 0, w, 8), blend(source, 0, h - 8, w, 8)];
  if (!top || !bottom) return;
  wash(top, bottom);
}
