import { GROUPS, TECHNIQUES } from "../techniques.js";
import { useData, allStats, streak, answeredToday, STATUS_LABEL } from "../store.js";
import { pct } from "../ui.jsx";

export default function Home() {
  const d = useData();
  const stats = allStats(d);
  const solid = TECHNIQUES.filter((t) => stats[t.id].status === "solid").length;
  const weak = TECHNIQUES.filter((t) => stats[t.id].status === "needs-work").length;
  const days = streak(d);
  const today = answeredToday(d);

  return (
    <div className="home">
      <section className="hero">
        <h1>Mental math, and the methods behind it.</h1>
        <p className="muted">Learn a technique, practise it until it's automatic, then mix them up.</p>
        <div className="summary">
          <div>
            <b>{solid}</b>
            <span>of {TECHNIQUES.length} solid</span>
          </div>
          <div>
            <b>{today}</b>
            <span>answered today</span>
          </div>
          <div>
            <b>{days}</b>
            <span>day streak</span>
          </div>
        </div>
      </section>

      <section className="drills">
        <a className="drill-card" href="#/drill/mixed">
          <span className="drill-title">Mixed drill</span>
          <span className="muted">20 problems from the techniques you've opened. You pick the method.</span>
        </a>
        <a className="drill-card" href="#/drill/weak">
          <span className="drill-title">Weak spots{weak ? <span className="count">{weak}</span> : null}</span>
          <span className="muted">10 problems, weighted toward what needs work.</span>
        </a>
      </section>

      {GROUPS.map((g) => (
        <section key={g.id} className="group">
          <div className="group-head">
            <h2>{g.label}</h2>
            <p className="muted">{g.blurb}</p>
          </div>
          <div className="tech-grid">
            {TECHNIQUES.filter((t) => t.group === g.id).map((t) => {
              const s = stats[t.id];
              return (
                <a key={t.id} className="tech-card" href={`#/learn/${t.id}`}>
                  <div className="tech-top">
                    <span className="tech-name">{t.name}</span>
                    <span className={`pill ${s.status}`}>{STATUS_LABEL[s.status]}</span>
                  </div>
                  <span className="tagline">{t.tagline}</span>
                  {s.total > 0 && (
                    <span className="tech-meta muted">
                      {pct(s.acc)} right · {s.total} answered
                    </span>
                  )}
                </a>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
