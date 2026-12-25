import { useEffect, useMemo, useRef, useState } from "react";
import { BY_ID, parseAnswer, isCorrect, displayAnswer, ESTIMATE_TOLERANCE } from "../techniques.js";
import { recordAttempt, recordSession, drillWeights, weightedPick, median, useData } from "../store.js";
import { Steps, pct, secs } from "../ui.jsx";

const COUNTS = { technique: 10, mixed: 20, weak: 10 };
const TITLES = { mixed: "Mixed drill", weak: "Weak spots" };

function makeProblem(techId, last) {
  const t = BY_ID[techId];
  let p;
  let tries = 0;
  do p = t.gen();
  while (last && p.prompt === last.prompt && tries++ < 10);
  return { ...p, techId };
}

export default function Practice({ mode, techId }) {
  const data = useData();
  const count = COUNTS[mode];
  // Weights are fixed when the set starts, so answers during the set don't reshuffle it.
  // oxlint-disable-next-line react/exhaustive-deps -- only when the set starts
  const weights = useMemo(() => (mode === "technique" ? null : drillWeights(data, mode)), []);
  const pickTech = () => (mode === "technique" ? techId : weightedPick(weights));

  const sessionId = useRef(Date.now().toString(36));
  const [problem, setProblem] = useState(() => makeProblem(pickTech()));
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState("question"); // question | feedback | done
  const [hints, setHints] = useState(0);
  const [results, setResults] = useState([]);
  const [startedAt, setStartedAt] = useState(() => performance.now());
  const [now, setNow] = useState(() => performance.now());
  const [nudge, setNudge] = useState(false);
  const inputRef = useRef(null);
  const resultsRef = useRef(results);
  resultsRef.current = results;
  const savedRef = useRef(false);

  const saveSession = (rs) => {
    if (savedRef.current || !rs.length) return;
    savedRef.current = true;
    recordSession({
      id: sessionId.current,
      at: Date.now(),
      kind: mode,
      tech: techId || null,
      n: rs.length,
      correct: rs.filter((r) => r.ok && !r.hint).length,
      medianMs: median(rs.filter((r) => r.ok).map((r) => r.ms)),
    });
  };

  // Leaving mid-set still records what was answered.
  // oxlint-disable-next-line react/exhaustive-deps -- only on the way out
  useEffect(() => () => saveSession(resultsRef.current), []);

  useEffect(() => {
    if (phase !== "question") return;
    const iv = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(iv);
  }, [phase, problem]);

  // The input is gone while the results show, so "Go again" needs this as much as the first problem.
  const done = phase === "done";
  useEffect(() => {
    if (!done) inputRef.current?.focus();
  }, [done]);

  const answer = (giveUp = false) => {
    const value = giveUp ? null : parseAnswer(input);
    if (!giveUp && value == null) {
      setNudge(true);
      setTimeout(() => setNudge(false), 400);
      return;
    }
    const ms = Math.round(performance.now() - startedAt);
    const ok = isCorrect(problem, value);
    const res = { problem, value, ok, ms, hint: hints > 0, gaveUp: giveUp };
    recordAttempt({ t: problem.techId, ok, ms, hint: hints > 0, s: sessionId.current });
    setResults((rs) => [...rs, res]);
    setPhase("feedback");
  };

  const next = () => {
    if (results.length >= count) {
      saveSession(results);
      setPhase("done");
      return;
    }
    setProblem(makeProblem(pickTech(), problem));
    setInput("");
    setHints(0);
    setPhase("question");
    setStartedAt(performance.now());
    setNow(performance.now());
    // Focus inside the tap handler so phone keyboards stay open between problems.
    inputRef.current?.focus();
  };

  const restart = () => {
    sessionId.current = Date.now().toString(36);
    savedRef.current = false;
    setResults([]);
    setProblem(makeProblem(pickTech()));
    setInput("");
    setHints(0);
    setPhase("question");
    setStartedAt(performance.now());
    setNow(performance.now());
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (phase === "question") answer();
    else if (phase === "feedback") next();
  };

  const tech = BY_ID[problem.techId];
  const title = mode === "technique" ? BY_ID[techId].name : TITLES[mode];
  const backHref = mode === "technique" ? `#/learn/${techId}` : "#/";

  if (done) return <Summary {...{ results, mode, techId, title, restart, backHref }} />;

  const last = results[results.length - 1];
  const elapsed = (now - startedAt) / 1000;
  const overTarget = elapsed > tech.target;

  return (
    <div className="practice">
      <div className="practice-head">
        <a href={backHref} className="back">
          ← {mode === "technique" ? "Lesson" : "Techniques"}
        </a>
        <span className="muted small">
          {title} · {Math.min(results.length + (phase === "question" ? 1 : 0), count)} / {count}
        </span>
      </div>
      <div className="progress-bar">
        <i style={{ width: `${(results.length / count) * 100}%` }} />
      </div>

      <form className="card problem" onSubmit={onSubmit} autoComplete="off">
        <div className="problem-meta">
          {mode !== "technique" && phase === "feedback" ? (
            <span className="eyebrow">{tech.name}</span>
          ) : (
            <span />
          )}
          {phase === "question" && (
            <span className={`timer ${overTarget ? "over" : ""}`}>
              {elapsed.toFixed(1)}s<span className="muted"> / {tech.target}s</span>
            </span>
          )}
        </div>
        <div
          className={`prompt ${problem.prompt.length > 34 ? "long" : problem.prompt.length > 16 ? "mid" : ""}`}
        >
          {problem.prompt}
        </div>
        {problem.kind === "estimate" && phase === "question" && (
          <div className="muted small center">Within {ESTIMATE_TOLERANCE * 100}% counts</div>
        )}

        <div className={`answer-row ${nudge ? "nudge" : ""}`}>
          {problem.kind === "money" && <span className="unit">$</span>}
          <input
            ref={inputRef}
            className={`answer ${phase === "feedback" ? (last.ok ? "right" : "wrong") : ""}`}
            inputMode="decimal"
            enterKeyHint={phase === "question" ? "done" : "next"}
            placeholder="?"
            value={input}
            readOnly={phase !== "question"}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Your answer"
          />
        </div>

        {phase === "question" ? (
          <>
            {hints > 0 && <Steps steps={problem.steps} shown={hints} />}
            <div className="row">
              <button type="submit" className="btn primary">
                Check
              </button>
              {hints < problem.steps.length - 1 && (
                <button type="button" className="btn ghost" onClick={() => setHints(hints + 1)}>
                  Hint{hints ? ` (${hints + 1})` : ""}
                </button>
              )}
              <button type="button" className="btn ghost" onClick={() => answer(true)}>
                Show me
              </button>
            </div>
          </>
        ) : (
          <div className="feedback">
            <div className={`verdict ${last.ok ? "right" : "wrong"}`}>
              {last.ok
                ? last.hint
                  ? "Right, with a hint"
                  : "Right"
                : last.gaveUp
                  ? "Here's how"
                  : "Not quite"}
              <span className="muted">
                {" "}
                · {displayAnswer(problem)}
                {problem.kind === "estimate" ? " exact" : ""} · {secs(last.ms)}
              </span>
            </div>
            <Steps steps={problem.steps} />
            <button type="submit" className="btn primary wide">
              {results.length >= count ? "See results" : "Next"}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

function Summary({ results, mode, techId, title, restart, backHref }) {
  const right = results.filter((r) => r.ok && !r.hint).length;
  const med = median(results.filter((r) => r.ok).map((r) => r.ms));
  const misses = results.filter((r) => !r.ok || r.hint);
  const byTech = {};
  for (const r of results) {
    const b = (byTech[r.problem.techId] ??= { n: 0, ok: 0 });
    b.n++;
    if (r.ok && !r.hint) b.ok++;
  }
  const target = mode === "technique" ? BY_ID[techId].target : null;

  return (
    <div className="practice">
      <div className="practice-head">
        <a href={backHref} className="back">
          ← {mode === "technique" ? "Lesson" : "Techniques"}
        </a>
        <span className="muted small">{title}</span>
      </div>
      <div className="card summary-card">
        <div className="big-score">
          {right}
          <span className="muted">/{results.length}</span>
        </div>
        <div className="muted">
          {pct(right / results.length)} right · median {secs(med)}
          {target ? ` (target ${target}s)` : ""}
        </div>
        <div className="row center">
          <button className="btn primary" onClick={restart}>
            Go again
          </button>
          <a className="btn ghost" href="#/progress">
            Progress
          </a>
        </div>
      </div>

      {mode !== "technique" && (
        <div className="card">
          <h2>By technique</h2>
          <table className="table">
            <tbody>
              {Object.entries(byTech)
                .sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n)
                .map(([id, b]) => (
                  <tr key={id}>
                    <td>
                      <a href={`#/learn/${id}`}>{BY_ID[id].name}</a>
                    </td>
                    <td className="num">
                      {b.ok}/{b.n}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {misses.length > 0 && (
        <div className="card">
          <h2>Worth another look</h2>
          {misses.map((r, i) => (
            <div key={i} className="miss">
              <div className="miss-head">
                <b>{r.problem.prompt}</b>
                <span className="muted">
                  {" "}
                  = {displayAnswer(r.problem)}
                  {r.value != null && !r.ok ? ` (you said ${r.value.toLocaleString("en-US")})` : ""}
                  {r.ok && r.hint ? " (used a hint)" : ""}
                </span>
              </div>
              <Steps steps={r.problem.steps} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
