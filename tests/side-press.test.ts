import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

// The map's button is centred with a transform; a press style that sets `transform`
// replaces it and throws the button half its width to the right.
test('pressing a side-scroller button never replaces its transform', () => {
  const css = readFileSync(new URL('../src/side/side.css', import.meta.url), 'utf8');
  const pressed = [...css.matchAll(/([^{}]*:active[^{}]*)\{([^}]*)\}/g)].filter((m) => /side-enter|side-primary/.test(m[1]));
  expect(pressed.length).toBeGreaterThan(0);
  for (const [, , body] of pressed) expect(body).not.toMatch(/(^|[;\s])transform\s*:/);
});
