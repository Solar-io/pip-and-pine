// Fullscreen the document, not a disposable table. Rules, handoff screens and
// rematches must stay inside the same fullscreen element.
const page = document.documentElement;
let mode: 'normal' | 'focus' | 'native' = 'normal';
const corners = {
  expand: 'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
  shrink: 'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5',
};
function update() {
  const active = mode !== 'normal';
  page.classList.toggle('pp-focus', active);
  const button = document.getElementById('fullscreen');
  if (!button) return;
  const label = active ? 'Exit full screen' : 'Full screen';
  button.setAttribute('aria-pressed', String(active));
  button.setAttribute('aria-label', label);
  button.title = label;
  button.querySelector('path')!.setAttribute('d', active ? corners.shrink : corners.expand);
  button.querySelector('span')!.textContent = active ? 'Exit' : label;
}
function change(next: typeof mode) {
  mode = next;
  update();
  window.scrollTo(0, 0);
}
export function leaveScreen() {
  if (mode === 'normal') return;
  change('normal');
  const note = document.getElementById('screen-note');
  if (note) note.textContent = '';
  if (document.fullscreenElement === page) void document.exitFullscreen().catch(() => {});
}
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement === page && mode === 'focus') change('native');
  else if (!document.fullscreenElement && mode === 'native') change('normal');
});
window.addEventListener(
  'keydown',
  (e) => {
    if (e.code !== 'Escape' || mode === 'normal' || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    leaveScreen();
  },
  true,
);
export function screenControl(button: HTMLButtonElement) {
  update();
  button.onclick = async () => {
    if (mode !== 'normal') return leaveScreen();
    change('focus');
    // No iPhone video-only APIs: retain a compact, safe-area aware view if
    // the browser cannot hide its own chrome or a permission policy blocks it.
    if (page.requestFullscreen && document.fullscreenEnabled !== false) {
      try {
        await page.requestFullscreen();
        if (!page.classList.contains('pp-focus') && document.fullscreenElement === page)
          await document.exitFullscreen();
        return;
      } catch {
        /* Keep in-page mode. */
      }
    }
    if (
      !page.classList.contains('pp-focus') ||
      !button.isConnected ||
      matchMedia('(display-mode: standalone)').matches
    )
      return;
    const note = document.getElementById('screen-note')!;
    note.textContent = 'Expanded view · Your browser controls its own bars.';
    window.setTimeout(() => {
      note.textContent = '';
    }, 3500);
  };
}
