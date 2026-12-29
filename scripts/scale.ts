// Table styles are written in ordinary px. On a touch tablet the whole table is drawn
// larger, so every one of those lengths has to follow a single number: `--px`, the size of
// one design pixel. It is 1px everywhere else, which leaves phones and desktops unchanged.
// src/stage.css is the only place that sets it.
//
// Real lengths rather than `zoom` or `transform: scale()`: a pointer event, a measured box
// and an inline `translate(…px)` then share one coordinate system in every browser, so taps
// and drags need no correction.

/** Comments, strings, urls and at-rule conditions are copied as they are. */
const skip = /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\((?:[^)"']|"[^"]*"|'[^']*')*\)|@(?:media|container|supports)[^{]*/g;
/** `16Px` opts out: text inside a drawing already grows with the drawing. */
const length = /(?<![\w.#-])(-?(?:\d+\.?\d*|\.\d+))px\b/g;

export function scalable(css: string) {
  const grow = (part: string) => part.replace(length, (whole, n) => (Number(n) === 0 ? whole : `calc(${n}*var(--px))`));
  let out = '',
    at = 0;
  for (const m of css.matchAll(skip)) {
    out += grow(css.slice(at, m.index)) + m[0];
    at = m.index + m[0].length;
  }
  return out + grow(css.slice(at));
}
