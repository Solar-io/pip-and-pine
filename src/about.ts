// The About page: what the app is, the terms, privacy, and where to report trouble.
// Static text only. Never add user or imported data here.
export const SECURITY_EMAIL = 'security@pip-n-pine.com';
const LICENSE_URL = 'https://www.gnu.org/licenses/gpl-3.0.html';
const SOURCE_URL = 'https://github.com/Solar-io/pip-and-pine';

export interface About {
  version: string;
  /** This page can send reports itself (the official site). */
  canReport: boolean;
  /** This page sends anonymous play counts and time played (the official site). */
  canCount?: boolean;
  harbor: boolean;
}

const term = (title: string, formal: string, light: string) =>
  `<h3>${title}</h3><p class="pp-small">${formal}</p><p class="pp-small"><em>${light}</em></p>`;

export function aboutHtml({ version, canReport, canCount = false, harbor }: About) {
  const report = canReport
    ? 'If you send a report, your notes, type, category, app and build details, date and time, browser, operating system and optional email are encrypted on your device and sent to our report service. An email address is used only to reply to you. A report that cannot be sent waits on your device and is retried. No saves or screenshots are attached.'
    : canCount ? '' : 'This copy sends nothing by itself.';
  const counts = canCount
    ? ' This site counts how many devices visit, which games are started, and how long each game and the menu are in use. There is no name, account or cookie. A count has no ID, and we do not keep your IP address with it. To count each device once, your device remembers the date of its last visit. Time played is sent with when each stretch of play began and a random number that changes every day, and waits on your device while you are offline. Turn all of this off in Settings. Because none of it follows you from one day to the next, it is also sent from browsers that ask sites not to track.'
    : '';
  return `<p class="pp-small">Version ${version} · ${harbor ? 'Harbor Houses only.' : 'Original tables, puzzles and arcade games.'}</p>
    ${harbor ? '' : `<h3>English word list</h3><p class="pp-small">Dewdrop Words uses 105,636 words (3–9 letters) and Letter Loom uses 169,266 (2–15 letters) from the public-domain ENABLE millennial edition by Alan Beale and M. Cooper. The vocabulary remains freely redistributable. This older North American list includes rare and potentially offensive words, and may omit newer or regional spellings.</p>`}
    <h3>Licence</h3><p class="pp-small">Copyright © 2026 solar-io. Pip &amp; Pine is free software: you may share and change it under the <a href="${LICENSE_URL}" target="_blank" rel="noopener">GNU General Public License, version 3</a> only. It comes with no warranty. <a href="${SOURCE_URL}" target="_blank" rel="noopener">Source code</a>.</p>
    ${term('No warranty', 'Pip &amp; Pine is provided “as is”, without warranty of any kind, express or implied, including fitness for a particular purpose. There is no guarantee that it works, keeps working, or meets your needs.', 'In other words: it’s a side project we’re sharing because you might enjoy it too.')}
    ${term('No support', 'No support, maintenance or updates are promised. Reports are read, but there is no commitment to reply, fix or respond within any timeframe.', 'We do read them, though. Good ideas have a way of showing up in the next version.')}
    ${term('Your games and backups', 'Your games are saved in this browser on your device, not encrypted, and you are solely responsible for backing them up. An update, a bug, or clearing browser data can erase them. We do not keep copies and cannot recover them. Safari on iPhone and iPad may clear a website’s saved data if you do not visit for a while; adding Pip &amp; Pine to the Home Screen avoids that, and it keeps its own separate saves.', 'Settings → Export backup. Keep the file somewhere safe and you’re covered.')}
    ${term('Privacy', `There is no account, advertising, outside tracker or game server, and we cannot see your saved games.${counts} Like any website, the services that deliver this page (including Cloudflare) receive your IP address and browser details. ${report} A handoff screen prevents accidental peeks, not cheating.`, 'Your games are your games.')}
    ${term('Hosted service', 'The website may be slow, unavailable, changed or discontinued at any time, with or without notice.', 'We’ll try to keep the lights on. Settings → Save offline copy gives you one of your own.')}
    ${term('Limitation of liability', 'To the fullest extent permitted by law, the authors are not liable for any direct, indirect or consequential loss or damage, including loss of data, arising from your use of, or inability to use, Pip &amp; Pine. By using this website you accept these terms.', 'Thanks for playing. We hope it makes your day a little brighter.')}
    <h3>Problems and security</h3>
    <p class="pp-small">For a bug or an idea, use the Bug or idea button at the top of the games page, or the one below. For a security issue, email <a href="mailto:${SECURITY_EMAIL}">${SECURITY_EMAIL}</a>.</p>
    <button class="pp-button" id="about-report" data-report>Report a bug or idea</button>`;
}
