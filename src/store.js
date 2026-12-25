// Progress lives in localStorage under one key. It's per browser: phone and desktop keep separate
// histories, so the Progress screen offers JSON export/import to move it between them.
import { useSyncExternalStore } from "react";
import { TECHNIQUES, BY_ID } from "./techniques.js";

const KEY = "mathquest.v1";
const MAX_ATTEMPTS = 5000;
const RECENT = 20;

const empty = () => ({ version: 1, attempts: [], sessions: [], seen: {} });

const isRecord = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const isAttempt = (a) =>
  isRecord(a) && typeof a.t === "string" && Number.isFinite(a.ms) && Number.isFinite(a.at);

/** Progress from its JSON, without any damaged rows, or null if it isn't Math Quest's. */
function parse(text) {
  let d;
  try {
    d = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(d) || d.version !== 1 || !Array.isArray(d.attempts)) return null;
  return {
    ...d,
    attempts: d.attempts.filter(isAttempt),
    sessions: Array.isArray(d.sessions) ? d.sessions.filter(isRecord) : [],
    seen: isRecord(d.seen) ? d.seen : {},
  };
}

let saveFailed = false;

/** False when the browser couldn't keep it: storage is full or turned off. */
function store(key, text) {
  try {
    localStorage.setItem(key, text);
    return true;
  } catch (error) {
    console.error("Couldn't save progress", error);
    return false;
  }
}

/** What's saved. Something unreadable is set aside under its own key, so the next answer can't overwrite it. */
function read() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch (error) {
    console.error("Couldn't read saved progress", error);
  }
  if (raw === null) return empty();
  const saved = parse(raw);
  if (!saved) store(`${KEY}.unreadable`, raw);
  return saved ?? empty();
}

let data = read();
const listeners = new Set();
const notify = () => listeners.forEach((l) => l());

/** Keeps going from memory when saving fails; `useSaveFailed` is how the page says so. */
function write(next) {
  data = next;
  saveFailed = !store(KEY, JSON.stringify(data));
  notify();
  return !saveFailed;
}

// Another tab saved something (the key is null when it cleared everything).
window.addEventListener("storage", (e) => {
  if (e.key !== KEY && e.key !== null) return;
  data = read();
  notify();
});

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True while the last save didn't work. */
export function useSaveFailed() {
  return useSyncExternalStore(subscribe, () => saveFailed);
}

export function useData() {
  return useSyncExternalStore(subscribe, () => data);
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

/** The progress in an export file. Throws if the file isn't one. */
export function readExport(text) {
  const d = parse(text);
  if (!d) throw new Error("that isn't a Math Quest export.");
  return d;
}

/** Replaces what's here with an export. Throws if the file isn't one; false if the browser couldn't keep it. */
export function importJSON(text) {
  return write(readExport(text));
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
