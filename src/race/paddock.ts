import { classes, scores, slotId, type Series } from './series';
import { courses, finish } from './circuit';
import { places, rank } from './grid';

export function paddock(panel: HTMLElement, s: Series, changed: () => void) {
  const button = (label: string, click: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = click;
    panel.append(b);
    return b;
  };
  if (s.distance === finish && s.cup) {
    const headline = document.createElement('strong');
    headline.textContent = `Race ${s.course + 1} · ${places[rank(s)]} · ${s.time.toFixed(2)} s`;
    const field = document.createElement('ol');
    scores(s).forEach(({ name, points, id }, i) => {
      const li = document.createElement('li');
      li.classList.toggle('rally-you', id === 0);
      li.textContent = `${i + 1}. ${name} ${points}`;
      field.append(li);
    });
    const next = document.createElement('span');
    next.textContent = courses[s.course + 1] ? `Next: ${courses[s.course + 1].name}` : 'Final cup standings';
    panel.append(headline, field, next);
    return;
  }
  // Next race is checkpointed at t=0. It is not a fresh cup.
  if (s.time !== 0 || s.results.length) return;
  const mode = button('Single', () => {
    s.cup = !s.cup;
    if (s.cup) s.course = 0;
    refresh();
  });
  const track = button('', () => {
    s.course = (s.course + 1) % courses.length;
    refresh();
  });
  track.className = 'rally-course';
  const tiers = classes.map((label, tier) =>
    button(label, () => {
      s.tier = tier;
      refresh();
    }),
  );
  const ghost = button('', () => {
    s.showGhost = !s.showGhost;
    refresh();
  });
  function refresh(commit = true) {
    mode.textContent = s.cup ? 'Cup' : 'Single';
    mode.title = 'Switch between one race and the four-race cup';
    track.disabled = s.cup;
    track.textContent = s.cup ? 'All 4 circuits' : `${courses[s.course].name} ›`;
    track.title = 'Next circuit';
    tiers.forEach((b, i) => b.setAttribute('aria-pressed', String(i === s.tier)));
    const record = s.records[slotId(s)];
    ghost.hidden = !record && !s.cup;
    ghost.disabled = !s.records.some((r, i) => r && i % 3 === s.tier);
    ghost.textContent = record
      ? `Best ${record.time.toFixed(2)} s · Ghost ${s.showGhost ? 'on' : 'off'}`
      : ghost.disabled
        ? '4 races · Points cup'
        : `Ghost ${s.showGhost ? 'on' : 'off'}`;
    ghost.setAttribute('aria-pressed', String(s.showGhost));
    if (commit) changed();
  }
  refresh(false);
}
