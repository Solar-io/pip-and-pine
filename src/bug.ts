// The way to tell us something: a ladybird printed in the shelf's own inks. One mark
// everywhere, so a player who has seen it once knows it again on a pause card.
const ink = '#153e35';
export const ladybird = `<svg class="pp-bug" viewBox="0 0 32 32" width="26" height="26" fill="none" stroke-linecap="round" aria-hidden="true"><g transform="rotate(22 16 16)">
  <path stroke="${ink}" stroke-width="2.1" d="M7.5 13.5 3.6 11M6.4 19H2.2M8 24.4 5 27.6M24.5 13.5 28.4 11M25.6 19h4.2M24 24.4l3 3.2M13.2 6 11 2.2M18.8 6 21 2.2"/>
  <path fill="${ink}" d="M9.3 11.5a6.7 7 0 0 1 13.4 0Z"/>
  <path fill="#f36533" d="M16 8.8c6 0 10 4.5 10 10.2S21.5 29.6 16 29.6 6 24.7 6 19 10 8.8 16 8.8Z"/>
  <path fill="#c94a24" d="M16 29.6c5.5 0 10-4.9 10-10.6q0-2.5-.8-4.6Q24 25.5 16 26.2Z"/>
  <path stroke="${ink}" stroke-width="1.9" d="M16 9.5v19.6"/>
  <path fill="${ink}" d="M9.3 16.2a2.2 2.2 0 1 1 4.4 0 2.2 2.2 0 1 1-4.4 0m9 0a2.2 2.2 0 1 1 4.4 0 2.2 2.2 0 1 1-4.4 0M9.6 23a1.9 1.9 0 1 1 3.8 0 1.9 1.9 0 1 1-3.8 0m9 0a1.9 1.9 0 1 1 3.8 0 1.9 1.9 0 1 1-3.8 0"/>
  <path fill="#fff3d3" d="M12.2 7.9a1.1 1.1 0 1 1 2.2 0 1.1 1.1 0 1 1-2.2 0m5.4 0a1.1 1.1 0 1 1 2.2 0 1.1 1.1 0 1 1-2.2 0"/>
  <path stroke="#ffd9a8" stroke-width="1.5" d="M8 15.6q.9-2.7 3-3.9"/>
</g></svg>`;

/** Any button with `data-report` opens the report form. See `main.ts`. */
export function reportButton(className: string) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.dataset.report = '';
  button.innerHTML = `${ladybird}<span>Bug or idea</span>`;
  return button;
}
