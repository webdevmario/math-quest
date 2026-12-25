import { beforeEach, describe, expect, test, vi } from "vitest";
import { TECHNIQUES } from "../src/techniques.js";

const KEY = "mathquest.v1";
const SQUARES = TECHNIQUES.find((t) => t.id === "square-5");

/** The store reads what's saved when it loads, so each test loads it fresh. */
async function load(saved) {
  localStorage.clear();
  if (saved !== undefined)
    localStorage.setItem(KEY, typeof saved === "string" ? saved : JSON.stringify(saved));
  vi.resetModules();
  return import("../src/store.js");
}

const attempts = (n, extra = {}) =>
  Array.from({ length: n }, () => ({
    t: SQUARES.id,
    ok: true,
    ms: 1000,
    hint: false,
    at: Date.now(),
    ...extra,
  }));
const progress = (rows, extra = {}) => ({ version: 1, attempts: rows, sessions: [], seen: {}, ...extra });
const saved = () => JSON.parse(localStorage.getItem(KEY));

beforeEach(() => {
  vi.useRealTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("status", () => {
  const slow = SQUARES.target * 1000 + 1;
  const tooSlow = SQUARES.target * 1500 + 1;
  test.each([
    ["new", []],
    ["learning", attempts(9)],
    ["solid", attempts(10)],
    ["solid", [...attempts(9), ...attempts(1, { ok: false })]],
    ["learning", [...attempts(8), ...attempts(2, { ok: false })]],
    ["needs-work", [...attempts(7), ...attempts(3, { ok: false })]],
    ["needs-work", attempts(10, { ok: false })],
    ["needs-work", attempts(10, { hint: true })],
    ["learning", attempts(10, { ms: slow })],
    ["needs-work", attempts(10, { ms: tooSlow })],
    ["solid", [...attempts(30, { ok: false }), ...attempts(20)]],
  ])("is %s", async (status, rows) => {
    const { techStats } = await load();
    expect(techStats(progress(rows), SQUARES.id).status).toBe(status);
  });
});

test("the median is the middle, or halfway between the middle two", async () => {
  const { median } = await load();
  expect(median([])).toBeNull();
  expect(median([9, 1, 5])).toBe(5);
  expect(median([10, 1, 9, 2])).toBe(5.5);
});

test("the streak counts days in a row and survives until the end of today", async () => {
  vi.useFakeTimers({ now: new Date(2027, 2, 10, 9) });
  const { streak, answeredToday } = await load();
  const on = (...days) =>
    progress(days.map((d) => ({ t: "x", ms: 1, at: new Date(2027, 2, d, 22).getTime() })));
  expect(streak(on())).toBe(0);
  expect(streak(on(8, 9))).toBe(2);
  expect(streak(on(7, 8, 9, 10, 10))).toBe(4);
  expect(streak(on(7, 8, 10))).toBe(1);
  expect(streak(on(8))).toBe(0);
  expect(answeredToday(on(9, 10, 10))).toBe(2);
});

describe("drills", () => {
  test("use every technique until one has been opened, then only those", async () => {
    const { drillWeights } = await load();
    expect(drillWeights(progress([]), "mixed")).toHaveLength(TECHNIQUES.length);
    expect(drillWeights(progress([], { seen: { "times-11": 1 } }), "mixed")).toEqual([["times-11", 1.5]]);
  });

  test("weak spots leans on what needs work", async () => {
    const { drillWeights } = await load();
    const d = progress([...attempts(10), ...attempts(10, { t: "times-11", ok: false })]);
    expect(Object.fromEntries(drillWeights(d, "weak"))).toEqual({ "square-5": 0.5, "times-11": 6 });
  });

  test("picks in proportion to the weights", async () => {
    const { weightedPick } = await load();
    const random = vi.spyOn(Math, "random");
    const weights = [
      ["a", 1],
      ["b", 3],
    ];
    expect([0.1, 0.24, 0.26, 0.99].map((x) => (random.mockReturnValue(x), weightedPick(weights)))).toEqual([
      "a",
      "a",
      "b",
      "b",
    ]);
  });
});

describe("saving", () => {
  test("an answer is added to what was there, oldest dropped past 5,000", async () => {
    const { recordAttempt } = await load(progress([...attempts(1, { t: "oldest" }), ...attempts(4999)]));
    recordAttempt({ t: "times-11", ok: true, ms: 5, hint: false });
    expect(saved().attempts).toHaveLength(5000);
    expect(saved().attempts[0].t).toBe(SQUARES.id);
    expect(saved().attempts.at(-1).t).toBe("times-11");
  });

  test.each(["{half a file", '{"version":2}', "[]"])("something unreadable is set aside: %s", async (raw) => {
    const { recordAttempt } = await load(raw);
    recordAttempt({ t: "times-11", ok: true, ms: 5, hint: false });
    expect(saved().attempts).toHaveLength(1);
    expect(localStorage.getItem(`${KEY}.unreadable`)).toBe(raw);
  });

  test("damaged rows are left out, the rest is kept", async () => {
    const { exportJSON } = await load({
      version: 1,
      attempts: [null, {}, ...attempts(2)],
      sessions: "no",
      seen: null,
    });
    expect(JSON.parse(exportJSON())).toMatchObject({
      attempts: attempts(2, { at: expect.any(Number) }),
      sessions: [],
      seen: {},
    });
  });

  test("an answer from another tab isn't lost", async () => {
    const { recordAttempt } = await load(progress(attempts(1)));
    localStorage.setItem(KEY, JSON.stringify(progress(attempts(2))));
    window.dispatchEvent(new StorageEvent("storage", { key: KEY }));
    recordAttempt({ t: SQUARES.id, ok: true, ms: 5, hint: false });
    expect(saved().attempts).toHaveLength(3);
  });
});

describe("import", () => {
  test("brings an export back", async () => {
    const { exportJSON, resetAll, importJSON } = await load(
      progress(attempts(3), { seen: { "times-11": 1 } }),
    );
    const file = exportJSON();
    resetAll();
    expect(saved().attempts).toHaveLength(0);
    expect(importJSON(file)).toBe(true);
    expect(saved()).toEqual(JSON.parse(file));
  });

  test.each(["not json", "null", '{"version":1}', '{"version":2,"attempts":[]}'])(
    "refuses %s and changes nothing",
    async (text) => {
      const { importJSON } = await load(progress(attempts(3)));
      expect(() => importJSON(text)).toThrow("that isn't a Math Quest export.");
      expect(saved().attempts).toHaveLength(3);
    },
  );
});
