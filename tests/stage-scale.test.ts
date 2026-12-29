import { expect, test } from 'bun:test';
import { scalable } from '../scripts/scale';

test('ordinary lengths follow the design pixel and nothing else changes', () => {
  expect(scalable('a{padding:4px -.5px 0px;font:700 13px/1.2 x}')).toBe(
    'a{padding:calc(4*var(--px)) calc(-.5*var(--px)) 0px;font:700 calc(13*var(--px))/1.2 x}',
  );
  // An opt-out, a name, a hex colour and other units.
  const kept = 'a{border:2Px solid #12px;width:var(--w12px);height:12dvh}';
  expect(scalable(kept)).toBe(kept);
});

test('conditions, comments, strings and urls keep their real pixels', () => {
  const kept = `/* 4px */ @media (min-width:640px) and (max-height: 40px) {a{content:"9px";background:url(a-3px.png)}}
@container (max-width: 580px) {} @supports (width: 1px) {}`;
  expect(scalable(kept)).toBe(kept);
  expect(scalable('@media (min-width:640px){a{top:1px}}')).toBe('@media (min-width:640px){a{top:calc(1*var(--px))}}');
});

test('only a staged table on a tablet or desktop changes the design pixel', async () => {
  const css = (await Bun.file('src/stage.css').text()).replace(/\/\*[\s\S]*?\*\//g, '');
  const gate = css.indexOf('@media (min-width: 640px) and (min-height: 600px)');
  expect(gate).toBeGreaterThan(0);
  // Before the gate the pixel is a real one; after it there is a single block, so nothing leaks out.
  expect(css.slice(0, gate)).toContain(':root { --px: 1Px; }');
  expect(css.slice(0, gate)).not.toContain('.pp-');
  let depth = 0,
    end = 0;
  for (let i = css.indexOf('{', gate); i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) {
      end = i + 1;
      break;
    }
  }
  expect(css.slice(end).replace(/\s/g, '')).toBe('}');
  // The pixel itself is only set on a staged table, and the shell decides which those are.
  for (const [rule] of css.slice(gate, end).matchAll(/[^{}]*\{[^{}]*--px:[^{}]*\}/g)) expect(rule).toContain('.pp-stage');
});
