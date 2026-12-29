// The stage's name keeps clear of the Pause button, whatever the screen's shape.
import { expect, test } from 'bun:test';
import { instruments } from '../src/angler/look/gauges';
import { initial, stages } from '../src/angler/model';

// A brush that only measures: letters about as wide as a heavy system face draws them.
function brush() {
  let font = '';
  const written: { text: string; right: number; y: number }[] = [];
  const measure = (text: string) => ({ width: text.length * Number(/([\d.]+)px/.exec(font)![1]) * 0.6 });
  const pen: any = new Proxy(
    {},
    {
      get: (_, key) =>
        key === 'measureText' ? measure
        : key === 'fillText' ? (text: string, x: number, y: number) => written.push({ text, right: x + measure(text).width, y })
        : key === 'createLinearGradient' ? () => ({ addColorStop() {} })
        : () => {},
      set: (_, key, value) => (key === 'font' && (font = value), true),
    },
  );
  return { pen, written };
}

test('no stage name reaches into the corner kept for Pause', () => {
  const path = globalThis.Path2D;
  globalThis.Path2D ??= class {} as any;
  const corner = 92;
  for (let stage = 1; stage <= stages.length; stage++)
    for (let w = 420; w <= 1100; w += 10) {
      const s = { ...initial(1, w), stage };
      const { pen, written } = brush();
      instruments(pen, s, 1, corner, false);
      const name = written.find((t) => t.text === stages[stage - 1].name)!;
      // On the second line there is nothing to run into.
      if (name.y < 50) expect([stage, w, name.right <= w - corner]).toEqual([stage, w, true]);
    }
  globalThis.Path2D = path;
});
