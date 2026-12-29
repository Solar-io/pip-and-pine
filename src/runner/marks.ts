import { type Brush, cut, line } from './ink';

// The same three signs everywhere, whatever the obstacle is made of. Low with an arrow up:
// jump. Hanging with an arrow down: slide. Tall and solid with a cross: go around.
export const key = '#331f25';

export function chevron(c: Brush, y: number, up: boolean) {
  c.save();
  c.translate(0, y);
  if (!up) c.scale(1, -1);
  cut(c, '#a02319', 'M-27 -12L-18 -21H18L27 -12V12L18 21H-18L-27 12Z', key, 4);
  cut(c, '#e94121', 'M-25 -11L-17 -19H17L25 -11V1L-25 9Z');
  line(c, '#ffb544', 2, -25, 10, -25, -11, -17, -19, 17, -19, 25, -11);
  line(c, '#802319', 11, -14, 9, 0, -4, 14, 9);
  line(c, '#fffbd7', 9, -14, 6, 0, -7, 14, 6);
  c.restore();
}

export function cross(c: Brush, x: number, y: number, size = 1, under = '#201e2c') {
  const a = 15 * size;
  for (const s of [-1, 1]) line(c, under, 16 * size, x - a, y - s * a, x + a, y + s * a);
  for (const s of [-1, 1]) line(c, '#ff8151', 9.5 * size, x - a, y - s * a, x + a, y + s * a);
}
