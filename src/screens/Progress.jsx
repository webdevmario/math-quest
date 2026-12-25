import { useRef, useState } from "react";
import { GROUPS, TECHNIQUES, BY_ID } from "../techniques.js";
import {
  useData,
  allStats,
  streak,
  STATUS_LABEL,
  exportJSON,
  importJSON,
  readExport,
  resetAll,
} from "../store.js";
import { Dots, pct, secs } from "../ui.jsx";

const KIND = { technique: "Practice", mixed: "Mixed drill", weak: "Weak spots" };

export default function Progress() {
  const d = useData();
  const stats = allStats(d);
  const fileRef = useRef(null);
  const [msg, setMsg] = useState("");

  const total = d.attempts.length;
  const clean = d.attempts.filter((a) => a.ok && !a.hint).length;
  const needsWork = TECHNIQUES.filter((t) => stats[t.id].status === "needs-work");
  const sessions = [...d.sessions].reverse().slice(0, 15);

  const doExport = () => {
    const blob = new Blob([exportJSON()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `math-quest-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const doImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      readExport(text); // a wrong file says so before the question
      const hasProgress = total > 0 || d.sessions.length > 0 || Object.keys(d.seen).length > 0;
      if (
        hasProgress &&
        !confirm(
          "Replace all Math Quest progress on this device with this file? This can't be undone (export first if you want a copy).",
        )
      )
        setMsg("Import canceled. Your progress is unchanged.");
      else setMsg(importJSON(text) ? "Imported." : "Imported, but only until you close this page.");
    } catch (err) {
      setMsg(`Couldn't import: ${err.message}`);
    }
    e.target.value = "";
  };

  const doReset = () => {
    if (
      confirm(
        "Delete all Math Quest progress on this device? This can't be undone (export first if you want a copy).",
      )
    ) {
      resetAll();
      setMsg("Progress cleared.");
    }
  };

  return (
    <div className="progress">
      <h1>Progress</h1>
      <div className="summary">
        <div>
          <b>{total}</b>
          <span>answered</span>
        </div>
        <div>
          <b>{pct(total ? clean / total : null)}</b>
          <span>right overall</span>
        </div>
        <div>
          <b>{streak(d)}</b>
          <span>day streak</span>
        </div>
      </div>

      {needsWork.length > 0 && (
        <div className="card attention">
          <h2>Needs work</h2>
          <ul className="plain">
            {needsWork.map((t) => {
              const s = stats[t.id];
              const slow = s.med != null && s.med > t.target * 1500;
              return (
                <li key={t.id}>
                  <a href={`#/learn/${t.id}`}>{t.name}</a>
                  <span className="muted small">
                    {" "}
                    · {pct(s.acc)} right{slow ? `, median ${secs(s.med)} vs ${t.target}s target` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
          <a className="btn primary" href="#/drill/weak">
            Drill weak spots
          </a>
        </div>
      )}

      {GROUPS.map((g) => (
        <div key={g.id} className="card">
          <h2>{g.label}</h2>
          <div className="stat-list">
            {TECHNIQUES.filter((t) => t.group === g.id).map((t) => {
              const s = stats[t.id];
              return (
                <a key={t.id} href={`#/learn/${t.id}`} className="stat-row">
                  <span className="stat-name">{t.name}</span>
                  <span className={`pill ${s.status}`}>{STATUS_LABEL[s.status]}</span>
                  <span className="stat-nums num muted">
                    {s.total ? (
                      <>
                        {pct(s.acc)} · {secs(s.med)}
                        <span className="faint"> / {t.target}s</span>
                      </>
                    ) : (
                      "–"
                    )}
                  </span>
                  <span className="stat-dots">{s.recent.length > 0 && <Dots attempts={s.recent} />}</span>
                </a>
              );
            })}
          </div>
        </div>
      ))}
      <p className="muted small">
        Status uses your last 20 answers per technique. Solid: 90%+ right and a median time at or under the
        target. Needs work: under 75% right, or slower than 1.5× the target. Answers that used a hint don't
        count as right.
      </p>

      {sessions.length > 0 && (
        <div className="card">
          <h2>Recent sessions</h2>
          <table className="table">
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td className="muted small">
                    {new Date(s.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  </td>
                  <td>{s.kind === "technique" ? (BY_ID[s.tech]?.name ?? s.tech) : KIND[s.kind]}</td>
                  <td className="num">
                    {s.correct}/{s.n}
                  </td>
                  <td className="num muted">{secs(s.medianMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card">
        <h2>Your data</h2>
        <p className="muted small">
          Progress is saved in this browser only. Your phone and your computer keep separate histories; export
          here and import there to move it.
        </p>
        <div className="row">
          <button className="btn" onClick={doExport}>
            Export
          </button>
          <button className="btn" onClick={() => fileRef.current.click()}>
            Import
          </button>
          <button className="btn ghost danger" onClick={doReset}>
            Reset
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={doImport} />
        </div>
        <p className="small" role="status">
          {msg}
        </p>
      </div>
    </div>
  );
}
