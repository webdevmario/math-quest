import { describe, expect, test } from "vitest";
import {
  BY_ID,
  ESTIMATE_TOLERANCE,
  GROUPS,
  TECHNIQUES,
  displayAnswer,
  isCorrect,
  parseAnswer,
} from "../src/techniques.js";

const num = (text) => Number(text.replace(/[$,]/g, ""));

/** Works a prompt out from its text alone, without looking at how the technique made it. */
function solve(prompt) {
  const text = prompt.replace(/^Estimate (the total: )?/, "");
  let m;
  if ((m = text.match(/^(\S+) bill \+ (\d+)% tip, split (\d+) ways$/)))
    return (num(m[1]) * (1 + Number(m[2]) / 100)) / Number(m[3]);
  if ((m = text.match(/^(\d+)% tip on (\S+)$/))) return (Number(m[1]) * num(m[2])) / 100;
  if ((m = text.match(/^Split (\S+) (\d+) ways$/))) return num(m[1]) / Number(m[2]);
  if ((m = text.match(/^(\S+)% of (\S+)$/))) return (num(m[1]) * num(m[2])) / 100;
  if ((m = text.match(/^(\S+)²$/))) return num(m[1]) ** 2;
  const [first, ...rest] = text.split(" ");
  let total = num(first);
  for (let i = 0; i < rest.length; i += 2) {
    const n = num(rest[i + 1]);
    if (rest[i] === "+") total += n;
    else if (rest[i] === "−") total -= n;
    else if (rest[i] === "×") total *= n;
    else if (rest[i] === "÷") total /= n;
    else throw new Error(`Can't read "${prompt}"`);
  }
  return total;
}

describe.each(TECHNIQUES)("$id", (technique) => {
  const problems = Array.from({ length: 1000 }, () => technique.gen());

  test("every answer is right", () => {
    for (const p of problems) {
      const off = Math.abs(p.answer - solve(p.prompt));
      expect(off, `${p.prompt} is not ${p.answer}`).toBeLessThan(p.kind === "money" ? 0.0051 : 1e-6);
    }
  });

  test("the answer it shows would be accepted", () => {
    for (const p of problems) {
      expect(isCorrect(p, parseAnswer(displayAnswer(p))), `${p.prompt} shows ${displayAnswer(p)}`).toBe(true);
    }
  });

  test("the worked solution ends at the answer", () => {
    for (const p of problems) {
      const last = p.steps.at(-1).replace(/[$,]/g, "");
      const shown = p.kind === "estimate" ? "Exact" : displayAnswer(p).replace(/[$,]/g, "");
      expect(last, `${p.prompt}: "${p.steps.at(-1)}"`).toContain(shown);
    }
  });

  test("belongs to a group and its own worked example is right", () => {
    expect(GROUPS.map((g) => g.id)).toContain(technique.group);
    expect(BY_ID[technique.id]).toBe(technique);
    const { prompt, answer } = technique.lesson.example;
    const value = num(answer.replace(/^≈ ?/, ""));
    if (technique.id === "estimating")
      expect(isCorrect({ answer: solve(prompt), kind: "estimate" }, value)).toBe(true);
    else expect(value).toBeCloseTo(solve(prompt), 2);
  });
});

test("reads answers the way people type them", () => {
  expect(parseAnswer(" $1,234.50 ")).toBe(1234.5);
  expect(parseAnswer("45%")).toBe(45);
  expect(parseAnswer(".5")).toBe(0.5);
  expect(parseAnswer("-3")).toBe(-3);
  for (const bad of ["", "  ", "abc", "1.2.3", "12-"]) expect(parseAnswer(bad)).toBeNull();
});

test("exact, money and estimate problems each have their own margin", () => {
  expect(isCorrect({ answer: 40 }, 40)).toBe(true);
  expect(isCorrect({ answer: 40 }, 40.01)).toBe(false);
  expect(isCorrect({ answer: 0 }, null)).toBe(false);
  expect(isCorrect({ answer: 8.64, kind: "money" }, 8.64)).toBe(true);
  expect(isCorrect({ answer: 8.64, kind: "money" }, 8.65)).toBe(false);
  const edge = 100 * ESTIMATE_TOLERANCE;
  expect(isCorrect({ answer: 100, kind: "estimate" }, 100 + edge)).toBe(true);
  expect(isCorrect({ answer: 100, kind: "estimate" }, 100 - edge - 1)).toBe(false);
});
