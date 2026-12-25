export const pct = (x) => (x == null ? "–" : `${Math.round(x * 100)}%`);
export const secs = (ms) => (ms == null ? "–" : `${(ms / 1000).toFixed(1)}s`);

export function Steps({ steps, shown = steps.length }) {
  return (
    <ol className="steps">
      {steps.slice(0, shown).map((s, i) => (
        <li key={i}>{s}</li>
      ))}
    </ol>
  );
}

// Last answers as a strip of dots: green right, amber right-with-hint, red wrong.
export function Dots({ attempts }) {
  return (
    <span
      className="dots"
      role="img"
      aria-label={`${attempts.filter((a) => a.ok && !a.hint).length} of ${attempts.length} right`}
    >
      {attempts.map((a, i) => (
        <i key={i} className={a.ok ? (a.hint ? "hint" : "ok") : "bad"} />
      ))}
    </span>
  );
}
