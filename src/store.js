// Progress lives in localStorage under one key. It's per browser: phone and desktop keep separate
// histories, so the Progress screen offers JSON export/import to move it between them.
import { useSyncExternalStore } from "react";
import { TECHNIQUES, BY_ID } from "./techniques.js";

const KEY = "mathquest.v1";
const MAX_ATTEMPTS = 5000;
const RECENT = 20;

const empty = () => ({ version: 1, attempts: [], sessions: [], seen: {} });

function read() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.version === 1) return { ...empty(), ...d };
  } catch {
    /* fall through */
  }
  return empty();
}

let data = read();
const listeners = new Set();

function write(next) {
  data = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full or blocked: keep going in memory */
  }
  listeners.forEach((l) => l());
}

window.addEventListener("storage", (e) => {
  if (e.key === KEY) {
    data = read();
    listeners.forEach((l) => l());
  }
});

export function useData() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => data,
  );
}

// attempt: { t: techniqueId, ok, ms, hint, s: sessionId }
export function recordAttempt(attempt) {
  const attempts = [...data.attempts, { ...attempt, at: Date.now() }].slice(-MAX_ATTEMPTS);
  write({ ...data, attempts });
}

export function recordSession(session) {
  write({ ...data, sessions: [...data.sessions, session].slice(-500) });
}

export function markSeen(id) {
  if (data.seen[id]) return;
  write({ ...data, seen: { ...data.seen, [id]: Date.now() } });
}

export function exportJSON() {
  return JSON.stringify(data, null, 2);
}

export function importJSON(text) {
  const d = JSON.parse(text);
  if (!d || d.version !== 1 || !Array.isArray(d.attempts)) throw new Error("Not a Math Quest export");
  write({ ...empty(), ...d });
}

export function resetAll() {
  write(empty());
}

export const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Status rules (last 20 answers; hinted answers don't count as correct):
//   new: never practised · learning: fewer than 10 answers, or in between
//   solid: ≥ 90% right and median correct time ≤ target
//   needs work: ≥ 10 answers and < 75% right, or median time > 1.5 × target
export function techStats(d, id) {
  const t = BY_ID[id];
  const all = d.attempts.filter((a) => a.t === id);
  const recent = all.slice(-RECENT);
  const clean = recent.filter((a) => a.ok && !a.hint);
  const acc = recent.length ? clean.length / recent.length : null;
  const med = median(clean.map((a) => a.ms));
  let status = "new";
  if (all.length) {
    status = "learning";
    if (recent.length >= 10) {
      if (acc >= 0.9 && med != null && med <= t.target * 1000) status = "solid";
      else if (acc < 0.75 || med == null || med > t.target * 1500) status = "needs-work";
    }
  }
  return { id, total: all.length, recent, acc, med, status, seen: !!d.seen[id] || all.length > 0 };
}

export const STATUS_LABEL = { new: "New", learning: "Learning", "needs-work": "Needs work", solid: "Solid" };

export function allStats(d) {
  return Object.fromEntries(TECHNIQUES.map((t) => [t.id, techStats(d, t.id)]));
}

// Mixed drills pull from techniques you've opened or practised (all of them if none yet).
// "Weak spots" leans hard on the ones that need work.
export function drillWeights(d, kind) {
  const stats = allStats(d);
  let pool = TECHNIQUES.filter((t) => stats[t.id].seen);
  if (!pool.length) pool = TECHNIQUES;
  const w =
    kind === "weak"
      ? { "needs-work": 6, learning: 3, new: 2, solid: 0.5 }
      : { "needs-work": 3, learning: 2, new: 1.5, solid: 1 };
  return pool.map((t) => [t.id, w[stats[t.id].status]]);
}

export function weightedPick(weights) {
  const total = weights.reduce((s, [, w]) => s + w, 0);
  let x = Math.random() * total;
  for (const [id, w] of weights) {
    x -= w;
    if (x <= 0) return id;
  }
  return weights[weights.length - 1][0];
}

const dayKey = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

// Consecutive days with at least one answer, ending today (or yesterday, so it doesn't reset at midnight).
export function streak(d) {
  const days = new Set(d.attempts.map((a) => dayKey(a.at)));
  let n = 0;
  const cur = new Date();
  if (!days.has(dayKey(cur))) cur.setDate(cur.getDate() - 1);
  while (days.has(dayKey(cur))) {
    n++;
    cur.setDate(cur.getDate() - 1);
  }
  return n;
}

export function answeredToday(d) {
  const today = dayKey(Date.now());
  return d.attempts.filter((a) => dayKey(a.at) === today).length;
}
