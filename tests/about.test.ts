import { expect, test } from 'bun:test';
import { aboutHtml } from '../src/about';

test('About carries the disclaimer, the report route and the security address', () => {
  const html = aboutHtml({ version: '1.2.3', canReport: true, harbor: false });
  for (const text of ['No warranty', 'No support', 'Your games and backups', 'Privacy', 'Hosted service', 'Limitation of liability', 'you accept these terms', 'mailto:security@pip-n-pine.com', 'id="about-report"', 'Cloudflare', 'Copyright © 2026 solar-io', 'gpl-3.0.html'])
    expect(html).toContain(text);
});

test('privacy text only describes sending where this page can send', () => {
  expect(aboutHtml({ version: '1', canReport: true, harbor: false })).toContain('sent to our report service');
  const local = aboutHtml({ version: '1', canReport: false, harbor: false });
  expect(local).toContain('This copy sends nothing by itself.');
  expect(local).not.toContain('report service');
});
