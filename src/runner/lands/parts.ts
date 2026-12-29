import { type Brush, cut } from '../ink';

const puff = 'M-120 20Q-150 18 -146 -4Q-136 -26 -104 -22Q-100 -56 -62 -58Q-40 -92 4 -80Q40 -92 58 -56Q92 -58 98 -26Q136 -30 142 -4Q146 18 112 20Z';
const crest = 'M-138 -8Q-130 -26 -104 -22Q-100 -56 -62 -58Q-40 -92 4 -80Q40 -92 58 -56Q34 -70 14 -50Q-18 -66 -40 -36Q-74 -42 -84 -14Q-112 -20 -138 -8Z';
/** A round cloud with its lit side. */
export function cloud(c: Brush, x: number, y: number, size: number, way: number, ink: string, light: string) {
  c.save();
  c.translate(x, y);
  c.scale(size * way, size);
  cut(c, ink, puff);
  cut(c, light, crest);
  c.restore();
}
