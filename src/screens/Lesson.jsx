import { useEffect, useState } from "react";
import { BY_ID, GROUPS } from "../techniques.js";
import { useData, techStats, markSeen, STATUS_LABEL } from "../store.js";
import { Steps, Dots, pct, secs } from "../ui.jsx";

export default function Lesson({ id }) {
  const t = BY_ID[id];
  const L = t.lesson;
  const d = useData();
  const s = techStats(d, id);
  const [shown, setShown] = useState(1);

  useEffect(() => {
    markSeen(id);
    setShown(1);
  }, [id]);

  const ex = L.example;
  const done = shown >= ex.steps.length;

  return (
    <article className="lesson">
      <a href="#/" className="back">
        ← Techniques
      </a>
      <p className="eyebrow">{GROUPS.find((g) => g.id === t.group).label}</p>
      <h1>{t.name}</h1>
      <p className="tagline big">{t.tagline}</p>

      <div className="lesson-actions">
        <a className="btn primary" href={`#/practice/${id}`}>
          Practise 10
        </a>
        <span className={`pill ${s.status}`}>{STATUS_LABEL[s.status]}</span>
        {s.total > 0 && (
          <span className="muted small">
            {pct(s.acc)} right · median {secs(s.med)} (target {t.target}s)
          </span>
        )}
      </div>
      {s.recent.length > 0 && <Dots attempts={s.recent} />}

      <section>
        <h2>The idea</h2>
        <p>{L.idea}</p>
      </section>

      <section>
        <h2>How</h2>
        <Steps steps={L.steps} />
      </section>

      <section className="example">
        <h2>Worked example</h2>
        <div className="example-prompt">{ex.prompt}</div>
        <Steps steps={ex.steps} shown={shown} />
        {done ? (
          <div className="example-answer">= {ex.answer}</div>
        ) : (
          <div className="row">
            <button className="btn" onClick={() => setShown(shown + 1)}>
              Next step
            </button>
            <button className="btn ghost" onClick={() => setShown(ex.steps.length)}>
              Show all
            </button>
          </div>
        )}
      </section>

      <section>
        <h2>Why it works</h2>
        <p>{L.why}</p>
      </section>

      <section>
        <h2>Tips</h2>
        <ul className="bullets">
          {L.tips.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Watch out</h2>
        <ul className="bullets warn">
          {L.watch.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      </section>

      <a className="btn primary wide" href={`#/practice/${id}`}>
        Practise 10
      </a>
    </article>
  );
}
