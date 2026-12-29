import { expect, test } from 'bun:test';

// Only an installed app on iOS can show the blur; this keeps what was found to stop it there.
const css = await Bun.file('src/mobile.css').text();
const page = await Bun.file('scripts/build.ts').text();
const rule = (selector: string) => css.match(new RegExp(`\\n\\s*${selector.replaceAll('.', '\\.')} \\{([^}]*)\\}`, 'g'))!;

test('the page carries the box iOS looks for under the status bar', () => {
  expect(page).toContain('<div class="pp-edge" aria-hidden="true"></div>');
  const [hidden, shown] = rule('.pp-edge');
  expect(hidden).toContain('display: none'); // Safari and every other browser
  expect(css).toMatch(/@supports \(-webkit-touch-callout: none\) \{\s*@media \(display-mode: standalone\) \{\s*\.pp-edge/);
  for (const line of ['position: fixed', 'inset: 0 0 auto', 'pointer-events: none', 'background-clip: text', 'background-color:'])
    expect(shown).toContain(line);
  expect(Number(shown.match(/height: (\d+)px/)![1])).toBeGreaterThan(10);
});

test('each full-screen game names the colour of its status bar', () => {
  for (const game of ['side', 'rumble', 'mudpie']) expect(css).toContain(`html:has(.${game}) .pp-edge { background-color:`);
});
