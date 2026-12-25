import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "../src/App.jsx";
import ErrorScreen from "../src/ErrorScreen.jsx";
import { importJSON, resetAll } from "../src/store.js";
import { TECHNIQUES } from "../src/techniques.js";

const KEY = "mathquest.v1";
const saved = () => JSON.parse(localStorage.getItem(KEY));
const input = () => screen.getByRole("textbox", { name: "Your answer" });

function open(hash) {
  location.hash = hash;
  render(<App />);
  return userEvent.setup();
}

beforeEach(() => {
  vi.stubGlobal("scrollTo", () => {});
  resetAll();
});
afterEach(cleanup);

/** A picked file. jsdom's own has no text(). */
const file = (text) =>
  Object.assign(new File([text], "a.json", { type: "application/json" }), { text: async () => text });

/** Every problem in these tests is 85², so its answer is known. */
const always85 = () =>
  vi
    .spyOn(
      TECHNIQUES.find((t) => t.id === "square-5"),
      "gen",
    )
    .mockImplementation(() => ({
      prompt: "85²",
      answer: 7225,
      steps: ["8 × 9 = 72", "Put 25 on the end: 7,225"],
    }));

test("a set of ten: Enter checks and moves on, and the results are saved", async () => {
  always85();
  const user = open("#/practice/square-5");
  expect(document.activeElement).toBe(input());
  for (let i = 0; i < 10; i++) {
    await user.keyboard(i === 3 ? "1{Enter}" : "7,225{Enter}");
    expect(
      screen.getByText(i === 3 ? "Not quite" : "Right", { exact: false, selector: ".verdict" }),
    ).toBeTruthy();
    await user.keyboard("{Enter}");
  }
  expect(document.querySelector(".big-score").textContent).toBe("9/10");
  expect(screen.getByText(/you said 1\)/)).toBeTruthy();
  expect(saved().attempts.filter((a) => a.ok)).toHaveLength(9);
  expect(saved().sessions).toMatchObject([{ kind: "technique", tech: "square-5", n: 10, correct: 9 }]);

  await user.click(screen.getByRole("button", { name: "Go again" }));
  expect(document.activeElement).toBe(input());
  expect(document.querySelector(".timer").textContent).toMatch(/^0\.\ds/);
});

test("an empty or unreadable answer isn't counted", async () => {
  always85();
  const user = open("#/practice/square-5");
  await user.keyboard("{Enter}abc{Enter}");
  expect(saved().attempts).toHaveLength(0);
  expect(screen.getByRole("button", { name: "Check" })).toBeTruthy();
});

test("a hint is remembered, and showing the answer counts as a miss", async () => {
  always85();
  const user = open("#/practice/square-5");
  await user.click(screen.getByRole("button", { name: "Hint" }));
  expect(screen.getByText("8 × 9 = 72")).toBeTruthy();
  await user.type(input(), "7225{Enter}");
  expect(screen.getByText(/Right, with a hint/)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Next" }));
  await user.click(screen.getByRole("button", { name: "Show me" }));
  expect(screen.getByText(/Here's how/)).toBeTruthy();
  expect(saved().attempts).toMatchObject([
    { ok: true, hint: true },
    { ok: false, hint: false },
  ]);
});

test("a drill lists each technique, and leaving the results doesn't save the set twice", async () => {
  always85();
  importJSON(JSON.stringify({ version: 1, attempts: [], seen: { "square-5": 1 } }));
  const user = open("#/drill/weak");
  for (let i = 0; i < 10; i++) await user.keyboard("7225{Enter}{Enter}");
  expect(within(screen.getByRole("table")).getByRole("row").textContent).toContain("10/10");
  location.hash = "#/progress";
  await screen.findByRole("heading", { name: "Recent sessions" });
  expect(saved().sessions).toMatchObject([{ kind: "weak", n: 10, correct: 10 }]);
});

test("leaving partway keeps what was answered", async () => {
  always85();
  const user = open("#/practice/square-5");
  await user.keyboard("7225{Enter}");
  location.hash = "#/progress";
  await screen.findByRole("heading", { name: "Recent sessions" });
  expect(saved().sessions).toMatchObject([{ n: 1, correct: 1 }]);
});

test("a lesson shows its example one step at a time and counts as opened", async () => {
  const user = open("#/learn/left-to-right");
  const example = document.querySelector(".example");
  expect(within(example).getAllByRole("listitem")).toHaveLength(1);
  await user.click(screen.getByRole("button", { name: "Next step" }));
  expect(within(example).getAllByRole("listitem")).toHaveLength(2);
  await user.click(screen.getByRole("button", { name: "Show all" }));
  expect(within(example).getByText("= 752")).toBeTruthy();
  expect(Object.keys(saved().seen)).toEqual(["left-to-right"]);
});

test("an address that doesn't exist shows the techniques", () => {
  open("#/learn/nothing");
  expect(screen.getAllByRole("link", { name: /Left-to-right addition/ })).toHaveLength(1);
});

test("says so when the browser can't save, until it can again", async () => {
  always85();
  vi.spyOn(console, "error").mockImplementation(() => {});
  const user = open("#/practice/square-5");
  const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  await user.keyboard("7225{Enter}");
  expect(screen.getByRole("alert").textContent).toContain("couldn't save your progress");
  full.mockRestore();
  await user.keyboard("{Enter}7225{Enter}");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(saved().attempts).toHaveLength(2);
});

test("importing says whether it worked", async () => {
  const user = open("#/progress");
  const picker = document.querySelector("input[type=file]");
  await user.upload(picker, file("nope"));
  await screen.findByText("Couldn't import: that isn't a Math Quest export.");
  const good = JSON.stringify({
    version: 1,
    attempts: [{ t: "times-11", ok: true, ms: 900, at: Date.now() }],
  });
  await user.upload(picker, file(good));
  await screen.findByText("Imported.");
  await waitFor(() => expect(saved().attempts).toHaveLength(1));
});

test("importing over saved progress asks first", async () => {
  importJSON(JSON.stringify({ version: 1, attempts: [{ t: "times-11", ms: 1, at: 1 }] }));
  const user = open("#/progress");
  const ask = vi.fn(() => false);
  vi.stubGlobal("confirm", ask);
  const picker = document.querySelector("input[type=file]");
  await user.upload(picker, file("nope"));
  await screen.findByText("Couldn't import: that isn't a Math Quest export.");
  expect(ask).not.toHaveBeenCalled();
  const other = JSON.stringify({ version: 1, attempts: [] });
  await user.upload(picker, file(other));
  await screen.findByText("Import canceled. Your progress is unchanged.");
  expect(saved().attempts).toHaveLength(1);
  ask.mockReturnValue(true);
  await user.upload(picker, file(other));
  await screen.findByText("Imported.");
  expect(saved().attempts).toHaveLength(0);
});

test("clearing progress asks first", async () => {
  localStorage.setItem(KEY, JSON.stringify({ version: 1, attempts: [{ t: "times-11", ms: 1, at: 1 }] }));
  window.dispatchEvent(new StorageEvent("storage", { key: KEY }));
  const user = open("#/progress");
  const ask = vi.fn(() => false);
  vi.stubGlobal("confirm", ask);
  await user.click(screen.getByRole("button", { name: "Reset" }));
  expect(saved().attempts).toHaveLength(1);
  ask.mockReturnValue(true);
  await user.click(screen.getByRole("button", { name: "Reset" }));
  expect(saved().attempts).toHaveLength(0);
});

test("a page that breaks shows a message instead of going blank", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const quiet = new AbortController();
  window.addEventListener("error", (e) => e.preventDefault(), { signal: quiet.signal });
  const Broken = () => {
    throw new Error("broken");
  };
  render(
    <ErrorScreen>
      <Broken />
    </ErrorScreen>,
  );
  expect(screen.getByRole("alert").textContent).toContain("This page didn't open");
  quiet.abort();
});
