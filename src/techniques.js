// Every technique: a lesson (how and why) plus gen(), which makes a random practice problem.
// A problem is { prompt, answer, kind, steps }:
//   kind "exact" (default): answer must match; "money": match to the cent;
//   "estimate": within ESTIMATE_TOLERANCE of the exact answer.
// steps is the worked solution for that problem, using the technique.

export const ESTIMATE_TOLERANCE = 0.1;

const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const chance = (p) => Math.random() < p;
export const fmt = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
export const money = (cents) =>
  "$" + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pad2 = (n) => String(n).padStart(2, "0");
const sign = (d) => (d < 0 ? "−" : "+");
const order = (a, b) => (chance(0.5) ? `${fmt(a)} × ${fmt(b)}` : `${fmt(b)} × ${fmt(a)}`);

export const GROUPS = [
  {
    id: "foundations",
    label: "Foundations",
    blurb: "Adding, subtracting and multiplying without carrying digits on paper.",
  },
  { id: "squares", label: "Squares", blurb: "Patterns that make squaring and near-square products instant." },
  {
    id: "everyday",
    label: "Everyday",
    blurb: "Percentages, tips, splitting and estimating: the math you actually meet.",
  },
];

export const TECHNIQUES = [
  // ───────────────────────────── Foundations ─────────────────────────────
  {
    id: "left-to-right",
    group: "foundations",
    name: "Left-to-right addition",
    tagline: "467 + 285 → 667 → 747 → 752",
    target: 8,
    lesson: {
      idea: "Paper addition starts at the ones column, but your head holds a running total better than a row of carries. Keep the first number whole and add the second one place at a time, biggest place first.",
      steps: [
        "Keep the first number as your running total.",
        "Add the hundreds of the second number.",
        "Add the tens.",
        "Add the ones.",
      ],
      example: {
        prompt: "467 + 285",
        steps: ["Break 285 into 200 + 80 + 5", "467 + 200 = 667", "667 + 80 = 747", "747 + 5 = 752"],
        answer: "752",
      },
      why: "Addition can be done in any order, so 467 + 285 = 467 + 200 + 80 + 5. Going big to small means you know the rough size of the answer from the first step, and you only ever hold one number.",
      tips: [
        'Say the running total out loud (or in your head): "six sixty-seven, seven forty-seven, seven fifty-two."',
        "If a part of the second number is close to a round number, use compensation instead: + 298 is + 300 − 2.",
        "Works the same for money: $34.75 + $18.50 → 52.75 → 53.25.",
      ],
      watch: ["Don't drop the zero when a place is empty: 467 + 205 is 667 then 672, no tens step."],
    },
    gen() {
      let a, b;
      do {
        a = chance(0.25) ? r(1200, 8999) : r(120, 989);
        b = r(120, 989);
      } while ((a % 10) + (b % 10) < 10 && (Math.floor(a / 10) % 10) + (Math.floor(b / 10) % 10) < 10);
      const parts = [Math.floor(b / 100) * 100, (Math.floor(b / 10) % 10) * 10, b % 10].filter(Boolean);
      const steps = [`Break ${b} into ${parts.join(" + ")}`];
      let cur = a;
      for (const p of parts) {
        steps.push(`${fmt(cur)} + ${p} = ${fmt(cur + p)}`);
        cur += p;
      }
      return { prompt: `${fmt(a)} + ${b}`, answer: a + b, steps };
    },
  },
  {
    id: "subtract-up",
    group: "foundations",
    name: "Subtract by counting up",
    tagline: "512 − 278: 278 → 300 → 512",
    target: 8,
    lesson: {
      idea: "Subtraction is the distance between two numbers. Instead of borrowing, hop from the smaller number up to a round number, then on to the bigger one, and add the hops. It's how a cashier counts change.",
      steps: [
        "Start at the number you're taking away.",
        "Hop up to the next round number (the next hundred, or the next ten).",
        "Hop from there to the bigger number.",
        "Add the hops together.",
      ],
      example: {
        prompt: "512 − 278",
        steps: ["Count up from 278 to 512", "278 → 300 is +22", "300 → 512 is +212", "22 + 212 = 234"],
        answer: "234",
      },
      why: "a − b is how far you travel from b to a. Splitting the trip at a round number keeps every hop free of borrowing.",
      tips: [
        "Shortcut for 1,000 − x (or 100, 10,000): every digit from 9, the last from 10. 1,000 − 387: 9−3, 9−8, 10−7 = 613.",
        "Small gaps across a hundred are fastest this way: 403 − 396 is 4 + 3 = 7.",
        "For change: $20 − $13.65 → 13.65 to 14 is 35¢, 14 to 20 is $6, so $6.35.",
      ],
      watch: [
        'The "9s and a 10" rule needs the number to end in a non-zero digit. For 1,000 − 380, do 100 − 38 = 62, then add the zero: 620.',
      ],
    },
    gen() {
      if (chance(0.3)) {
        const four = chance(0.3);
        const big = four ? 10000 : 1000;
        let b;
        do b = four ? r(1001, 9989) : r(101, 989);
        while (b % 10 === 0);
        const digits = String(b).split("").map(Number);
        const out = digits.map((d, i) => (i === digits.length - 1 ? 10 - d : 9 - d));
        const steps = [
          "Every digit from 9, the last one from 10",
          ...digits.map((d, i) =>
            i === digits.length - 1 ? `10 − ${d} = ${out[i]}` : `9 − ${d} = ${out[i]}`,
          ),
          `Read it off: ${fmt(big - b)}`,
        ];
        return { prompt: `${fmt(big)} − ${fmt(b)}`, answer: big - b, steps };
      }
      let a, b;
      do {
        a = r(312, 989);
        b = r(105, a - 40);
      } while (a % 10 >= b % 10 || b % 10 === 0);
      const hops = [];
      let cur = b;
      const nextH = Math.ceil(b / 100) * 100;
      const nextT = Math.ceil(b / 10) * 10;
      if (nextH <= a && nextH !== b) {
        hops.push([cur, nextH]);
        cur = nextH;
      } else if (nextT <= a && nextT !== b) {
        hops.push([cur, nextT]);
        cur = nextT;
      }
      if (cur !== a) hops.push([cur, a]);
      const steps = [`Count up from ${b} to ${a}`, ...hops.map(([x, y]) => `${x} → ${y} is +${y - x}`)];
      if (hops.length > 1) steps.push(`${hops.map(([x, y]) => y - x).join(" + ")} = ${a - b}`);
      return { prompt: `${a} − ${b}`, answer: a - b, steps };
    },
  },
  {
    id: "compensation",
    group: "foundations",
    name: "Compensation",
    tagline: "49 × 6 = 50 × 6 − 6",
    target: 8,
    lesson: {
      idea: "Numbers just below (or above) a round number are awkward; the round number is easy. Do the problem with the round number, then fix the small difference.",
      steps: [
        "Spot the number near a round one: 49 is 50 − 1.",
        "Do the problem with the round number: 50 × 6 = 300.",
        "Work out the correction: 1 × 6 = 6.",
        "Apply it: 300 − 6 = 294.",
      ],
      example: {
        prompt: "49 × 6",
        steps: ["49 is 50 − 1", "50 × 6 = 300", "1 × 6 = 6", "300 − 6 = 294"],
        answer: "294",
      },
      why: "49 × 6 = (50 − 1) × 6 = 50 × 6 − 1 × 6. For addition, + 198 = + 200 − 2. You're borrowing a round number and paying it back.",
      tips: [
        "Multiplying: the correction is multiplied too. 198 × 4 = 800 − 8, not 800 − 2.",
        "Adding: 347 + 198 = 347 + 200 − 2 = 545.",
        "Subtracting: 512 − 98 = 512 − 100 + 2 = 414 (you took away too much, so give some back).",
        "Prices: 4 items at $2.99 = $12 − 4¢ = $11.96.",
      ],
      watch: [
        "Direction of the fix trips people up. If you rounded up, take back; if you rounded down, add on. For subtraction it flips.",
      ],
    },
    gen() {
      const roll = Math.random();
      if (roll < 0.55) {
        const up = roll > 0.42;
        const base = pick([20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300]);
        const d = base >= 100 ? r(1, 3) : r(1, 2);
        const n = up ? base + d : base - d;
        const k = r(3, 9);
        const steps = [
          `${n} is ${base} ${up ? "+" : "−"} ${d}`,
          `${base} × ${k} = ${fmt(base * k)}`,
          `${d} × ${k} = ${d * k}`,
          `${fmt(base * k)} ${up ? "+" : "−"} ${d * k} = ${fmt(n * k)}`,
        ];
        return { prompt: order(n, k), answer: n * k, steps };
      }
      const b = pick([99, 98, 97, 199, 198, 299, 298, 49, 48, 999]);
      const round = Math.ceil(b / 50) * 50;
      const d = round - b;
      if (roll < 0.8) {
        const a = r(120, 880);
        return {
          prompt: `${a} + ${b}`,
          answer: a + b,
          steps: [
            `${b} is ${round} − ${d}`,
            `${a} + ${round} = ${fmt(a + round)}`,
            `${fmt(a + round)} − ${d} = ${fmt(a + b)}`,
          ],
        };
      }
      const a = r(b + 60, b + 900);
      return {
        prompt: `${fmt(a)} − ${b}`,
        answer: a - b,
        steps: [
          `${b} is ${round} − ${d}`,
          `${fmt(a)} − ${round} = ${fmt(a - round)}`,
          `You took away ${d} too many, so add ${d} back: ${fmt(a - b)}`,
        ],
      };
    },
  },
  {
    id: "double-halve",
    group: "foundations",
    name: "Double and halve",
    tagline: "35 × 14 = 70 × 7",
    target: 8,
    lesson: {
      idea: "Doubling one factor and halving the other leaves the product unchanged. Keep doing it until one factor becomes round, especially when the other ends in 5.",
      steps: [
        "Find the even factor; halve it.",
        "Double the other factor.",
        "Repeat until one factor ends in 0 (or the problem looks easy).",
        "Multiply.",
      ],
      example: {
        prompt: "35 × 14",
        steps: ["Halve 14, double 35", "35 × 14 = 70 × 7", "70 × 7 = 490"],
        answer: "490",
      },
      why: "(a × 2) × (b ÷ 2) = a × b. Doubling a number ending in 5 makes it end in 0, which is easy to multiply.",
      tips: [
        "16 × 25 → 8 × 50 → 4 × 100 = 400.",
        "Works in reverse too: 4.5 × 8 → 9 × 4 = 36.",
        "Pairs with ×5 and ×25: 25 × 36 is 100 × 9 after halving twice.",
      ],
      watch: ["Stop when it's easy. Halving an odd number gives a fraction: fine, but usually slower."],
    },
    gen() {
      let a, b;
      if (chance(0.2)) {
        a = 125;
        b = 8 * r(2, 9);
      } else {
        a = pick([15, 25, 35, 45, 55, 65, 75]);
        b = 2 * r(3, 24);
      }
      const steps = [`Halve ${b}, double ${a}`];
      let x = a,
        y = b;
      while (x % 10 !== 0 && y % 2 === 0) {
        steps.push(`${x} × ${y} = ${x * 2} × ${y / 2}`);
        x *= 2;
        y /= 2;
      }
      steps.push(`${x} × ${y} = ${fmt(x * y)}`);
      return { prompt: order(a, b), answer: a * b, steps };
    },
  },
  {
    id: "times-5-25-50",
    group: "foundations",
    name: "×5, ×25, ×50",
    tagline: "68 × 25 = 6,800 ÷ 4",
    target: 6,
    lesson: {
      idea: "5, 25 and 50 are fractions of 10 and 100 in disguise. Multiply by the 10 or 100 (just add zeros), then divide.",
      steps: [
        "× 5 = × 10, then halve.",
        "× 50 = × 100, then halve.",
        "× 25 = × 100, then halve twice (÷ 4).",
      ],
      example: {
        prompt: "68 × 25",
        steps: ["× 25 = × 100 ÷ 4", "68 × 100 = 6,800", "Halve: 3,400", "Halve again: 1,700"],
        answer: "1,700",
      },
      why: "5 = 10 ÷ 2, 50 = 100 ÷ 2, 25 = 100 ÷ 4. Adding zeros and halving are both easier than multiplying.",
      tips: [
        "Halve first if the number is even: 86 × 5 = 43 × 10 = 430.",
        "× 125 = × 1,000 ÷ 8 (halve three times).",
        "Quarters: 24 × $0.25 = 2,400 ÷ 4 cents = $6.",
      ],
      watch: ["An odd number × 5 ends in 5: 87 × 5 = 870 ÷ 2 = 435."],
    },
    gen() {
      const roll = Math.random();
      if (roll < 0.4) {
        const n = chance(0.6) ? r(14, 98) : r(102, 498);
        return {
          prompt: order(n, 5),
          answer: n * 5,
          steps: ["× 5 = × 10, then halve", `${n} × 10 = ${fmt(n * 10)}`, `Halve: ${fmt(n * 5)}`],
        };
      }
      if (roll < 0.75) {
        const n = r(12, 96);
        return {
          prompt: order(n, 25),
          answer: n * 25,
          steps: [
            "× 25 = × 100 ÷ 4",
            `${n} × 100 = ${fmt(n * 100)}`,
            `Halve: ${fmt(n * 50)}`,
            `Halve again: ${fmt(n * 25)}`,
          ],
        };
      }
      const n = r(12, 98);
      return {
        prompt: order(n, 50),
        answer: n * 50,
        steps: ["× 50 = × 100, then halve", `${n} × 100 = ${fmt(n * 100)}`, `Halve: ${fmt(n * 50)}`],
      };
    },
  },
  {
    id: "times-9-99",
    group: "foundations",
    name: "×9, ×19, ×99",
    tagline: "36 × 99 = 3,600 − 36",
    target: 7,
    lesson: {
      idea: "9 is 10 − 1, 99 is 100 − 1, 19 is 20 − 1. Multiply by the round number and subtract one copy of the original.",
      steps: [
        "× 9: add a zero, subtract the number.",
        "× 99: add two zeros, subtract the number.",
        "× 19: double, add a zero, subtract the number.",
      ],
      example: {
        prompt: "36 × 99",
        steps: ["× 99 = × 100 − × 1", "36 × 100 = 3,600", "3,600 − 36 = 3,564"],
        answer: "3,564",
      },
      why: "It's compensation with a fixed pattern: n × 99 = n × 100 − n.",
      tips: [
        "n × 99 for two-digit n: the answer starts with n − 1 and ends with 100 − n. 36 × 99 → 35 | 64 = 3,564.",
        "× 11 is the mirror: × 10 + n (or use the ×11 trick).",
        "× 98 = × 100 − 2n.",
      ],
      watch: ["Subtract the original number, not 1: 47 × 9 = 470 − 47, not 470 − 1."],
    },
    gen() {
      const roll = Math.random();
      if (roll < 0.45) {
        const n = chance(0.7) ? r(13, 98) : r(102, 499);
        return {
          prompt: order(n, 9),
          answer: n * 9,
          steps: ["× 9 = × 10 − × 1", `${n} × 10 = ${fmt(n * 10)}`, `${fmt(n * 10)} − ${n} = ${fmt(n * 9)}`],
        };
      }
      if (roll < 0.85) {
        const n = r(12, 98);
        return {
          prompt: order(n, 99),
          answer: n * 99,
          steps: [
            "× 99 = × 100 − × 1",
            `${n} × 100 = ${fmt(n * 100)}`,
            `${fmt(n * 100)} − ${n} = ${fmt(n * 99)}`,
          ],
        };
      }
      const n = r(12, 49);
      return {
        prompt: order(n, 19),
        answer: n * 19,
        steps: ["× 19 = × 20 − × 1", `${n} × 20 = ${fmt(n * 20)}`, `${fmt(n * 20)} − ${n} = ${fmt(n * 19)}`],
      };
    },
  },
  {
    id: "times-11",
    group: "foundations",
    name: "×11",
    tagline: "63 × 11 = 6 (6+3) 3 = 693",
    target: 5,
    lesson: {
      idea: "Multiplying by 11 adds each pair of neighbouring digits. Write the outer digits, put the sums of neighbours in between, and carry if a sum hits 10 or more.",
      steps: [
        "Two digits (ab): write a, then a + b, then b.",
        "Three digits (abc): a, a + b, b + c, c.",
        "If a middle sum is 10 or more, keep the ones digit and carry 1 to the left.",
      ],
      example: {
        prompt: "78 × 11",
        steps: ["Outer digits: 7 _ 8", "Middle: 7 + 8 = 15", "Write 5, carry 1 onto the 7 → 858"],
        answer: "858",
      },
      why: "n × 11 = n × 10 + n. Shifting n one place left and adding it to itself lines each digit up with its neighbour.",
      tips: [
        "Check: the answer to a two-digit × 11 always starts with the first digit (or one more, if it carried).",
        "× 111 works the same with three-digit-wide sums, but that's a party trick.",
        "If the carry pattern feels shaky, n × 10 + n is always there: 78 × 11 = 780 + 78.",
      ],
      watch: ["Carries go left, and can chain: 979 × 11 = 9 | 16 | 16 | 9 → 10,769."],
    },
    gen() {
      const n = chance(0.65) ? r(12, 99) : r(102, 989);
      const d = String(n).split("").map(Number);
      const ans = n * 11;
      if (d.length === 2) {
        const s = d[0] + d[1];
        return {
          prompt: order(n, 11),
          answer: ans,
          steps:
            s < 10
              ? [`Outer digits: ${d[0]} _ ${d[1]}`, `Middle: ${d[0]} + ${d[1]} = ${s}`, `→ ${ans}`]
              : [
                  `Outer digits: ${d[0]} _ ${d[1]}`,
                  `Middle: ${d[0]} + ${d[1]} = ${s}`,
                  `Write ${s % 10}, carry 1 onto the ${d[0]} → ${fmt(ans)}`,
                ],
        };
      }
      const s1 = d[0] + d[1],
        s2 = d[1] + d[2];
      return {
        prompt: order(n, 11),
        answer: ans,
        steps: [
          `Ends: ${d[0]} _ _ ${d[2]}`,
          `Neighbours: ${d[0]} + ${d[1]} = ${s1}, ${d[1]} + ${d[2]} = ${s2}`,
          `Line up ${d[0]} | ${s1} | ${s2} | ${d[2]}`,
          s1 >= 10 || s2 >= 10 ? `Carry the 1s leftward → ${fmt(ans)}` : `Read it off → ${fmt(ans)}`,
        ],
      };
    },
  },
  {
    id: "split-multiply",
    group: "foundations",
    name: "2-digit × 2-digit",
    tagline: "34 × 27 = 34 × 20 + 34 × 7",
    target: 15,
    lesson: {
      idea: "Split one number into tens and ones, multiply the other number by each part, and add. Two small products are easier to hold than one big one.",
      steps: [
        "Split one factor into tens + ones: 27 = 20 + 7.",
        "Multiply by the tens: 34 × 20 = 680.",
        "Multiply by the ones: 34 × 7 = 238.",
        "Add, left to right: 680 + 238 = 918.",
      ],
      example: {
        prompt: "34 × 27",
        steps: ["Split 27 into 20 + 7", "34 × 20 = 680", "34 × 7 = 238", "680 + 238 = 918"],
        answer: "918",
      },
      why: "Distributive law: 34 × 27 = 34 × (20 + 7) = 34 × 20 + 34 × 7.",
      tips: [
        "Before splitting, look for a faster route: near a round number (compensation), ends in 5 (double/halve), equal distance from a midpoint (difference of squares).",
        "Split the number whose ones digit is smaller; that product is easier.",
        "34 × 7 itself is 30 × 7 + 4 × 7 = 210 + 28.",
      ],
      watch: [
        "Holding the first product while working the second is the hard part. Say it once out loud, then add the second product to it straight away.",
      ],
    },
    gen() {
      let a, b;
      do {
        a = r(13, 89);
        b = r(13, 89);
      } while (a % 10 === 0 || b % 10 === 0 || a % 10 === 1 || b % 10 === 1 || a === b);
      const [x, y] = b % 10 <= a % 10 ? [a, b] : [b, a];
      const yt = Math.floor(y / 10) * 10,
        yo = y % 10;
      return {
        prompt: `${a} × ${b}`,
        answer: a * b,
        steps: [
          `Split ${y} into ${yt} + ${yo}`,
          `${x} × ${yt} = ${fmt(x * yt)}`,
          `${x} × ${yo} = ${x * yo}`,
          `${fmt(x * yt)} + ${x * yo} = ${fmt(a * b)}`,
        ],
      };
    },
  },

  // ─────────────────────────────── Squares ───────────────────────────────
  {
    id: "square-5",
    group: "squares",
    name: "Squares ending in 5",
    tagline: "65² = 6 × 7 | 25 = 4,225",
    target: 5,
    lesson: {
      idea: "For any number ending in 5, take the digits in front of the 5, multiply by the next number up, and write 25 on the end.",
      steps: ["Drop the 5: 65 → 6.", "Multiply by the next number up: 6 × 7 = 42.", "Tack on 25: 4,225."],
      example: {
        prompt: "65²",
        steps: ["Take 6, times the next number up: 6 × 7 = 42", "Tack on 25 → 4,225"],
        answer: "4,225",
      },
      why: "(10n + 5)² = 100n² + 100n + 25 = 100 × n(n + 1) + 25.",
      tips: [
        "Works past 100: 115² → 11 × 12 = 132 → 13,225.",
        "Halves too: 7.5² = 56.25 (7 × 8 = 56, then .25).",
        "Know 15² to 95² cold; they're anchors for other tricks.",
      ],
      watch: ["It's n × (n + 1), not n × n: 35² is 3 × 4 = 12 → 1,225."],
    },
    gen() {
      const k = chance(0.85) ? r(1, 9) : r(10, 12);
      const n = 10 * k + 5;
      return {
        prompt: `${n}²`,
        answer: n * n,
        steps: [
          `Take ${k}, times the next number up: ${k} × ${k + 1} = ${k * (k + 1)}`,
          `Tack on 25 → ${fmt(n * n)}`,
        ],
      };
    },
  },
  {
    id: "square-50",
    group: "squares",
    name: "Squares near 50",
    tagline: "47² = (25 − 3) | 3² = 2,209",
    target: 8,
    lesson: {
      idea: "50² is 2,500. For a number 50 + d, the first two digits are 25 + d and the last two digits are d².",
      steps: [
        "How far from 50? 47 is 50 − 3.",
        "First two digits: 25 − 3 = 22.",
        "Last two digits: 3² = 9, written 09.",
        "Put them together: 2,209.",
      ],
      example: {
        prompt: "47²",
        steps: ["47 is 50 − 3", "25 − 3 = 22 (hundreds)", "3² = 9 → 09", "22 | 09 → 2,209"],
        answer: "2,209",
      },
      why: "(50 + d)² = 2,500 + 100d + d² = 100 × (25 + d) + d².",
      tips: ["56² → 25 + 6 = 31, 6² = 36 → 3,136.", "Range 41 to 59 keeps d² to two digits."],
      watch: ["Always write d² as two digits: 3² is 09, so 47² is 2,209, not 229."],
    },
    gen() {
      let d;
      do d = r(-9, 9);
      while (d === 0);
      const n = 50 + d,
        a = Math.abs(d);
      return {
        prompt: `${n}²`,
        answer: n * n,
        steps: [
          `${n} is 50 ${sign(d)} ${a}`,
          `25 ${sign(d)} ${a} = ${25 + d} (hundreds)`,
          `${a}² = ${a * a} → ${pad2(a * a)}`,
          `${25 + d} | ${pad2(a * a)} → ${fmt(n * n)}`,
        ],
      };
    },
  },
  {
    id: "square-100",
    group: "squares",
    name: "Squares near 100",
    tagline: "97² = 94 | 09 = 9,409",
    target: 8,
    lesson: {
      idea: "For a number 100 + d, the front is the number plus d (or minus, if below 100), and the last two digits are d².",
      steps: [
        "How far from 100? 97 is 100 − 3.",
        "Front: move the same distance again: 97 − 3 = 94.",
        "Back: 3² = 09.",
        "Together: 9,409.",
      ],
      example: {
        prompt: "104²",
        steps: ["104 is 100 + 4", "104 + 4 = 108", "4² = 16", "108 | 16 → 10,816"],
        answer: "10,816",
      },
      why: "(100 + d)² = 10,000 + 200d + d² = 100 × (100 + 2d) + d², and 100 + 2d is just the number plus d again.",
      tips: [
        "If d² has three digits, carry: 88² → 88 − 12 = 76, 12² = 144 → 7,600 + 144 = 7,744.",
        "Same idea near 1,000 with three-digit tails: 997² = 994 | 009 = 994,009.",
      ],
      watch: ["Write d² with two digits: 102² = 104 | 04 = 10,404."],
    },
    gen() {
      let d;
      do d = r(-12, 12);
      while (d === 0);
      const n = 100 + d,
        a = Math.abs(d),
        sq = a * a;
      return {
        prompt: `${n}²`,
        answer: n * n,
        steps: [
          `${n} is 100 ${sign(d)} ${a}`,
          `${n} ${sign(d)} ${a} = ${n + d}`,
          `${a}² = ${sq}`,
          sq < 100
            ? `${n + d} | ${pad2(sq)} → ${fmt(n * n)}`
            : `${n + d} | ${sq}: the 1 carries → ${fmt((n + d) * 100)} + ${sq} = ${fmt(n * n)}`,
        ],
      };
    },
  },
  {
    id: "diff-squares",
    group: "squares",
    name: "Difference of squares",
    tagline: "47 × 53 = 50² − 3²",
    target: 10,
    lesson: {
      idea: "When two numbers sit the same distance either side of an easy number, their product is that number squared minus the distance squared.",
      steps: [
        "Find the midpoint: 47 and 53 sit around 50.",
        "Distance from the midpoint: 3.",
        "Square both: 2,500 and 9.",
        "Subtract: 2,491.",
      ],
      example: {
        prompt: "47 × 53",
        steps: ["They sit 3 either side of 50", "50² = 2,500", "3² = 9", "2,500 − 9 = 2,491"],
        answer: "2,491",
      },
      why: "(m − d)(m + d) = m² − d².",
      tips: [
        "Midpoints ending in 5 work too, using the squares-ending-in-5 trick: 32 × 38 = 35² − 3² = 1,225 − 9 = 1,216.",
        "Spot it by adding: if a + b is a round even number, the midpoint is (a + b) ÷ 2.",
      ],
      watch: ["Subtract the distance squared, not the distance: 49 × 51 = 2,500 − 1, not 2,500 − 2."],
    },
    gen() {
      const m = pick([20, 30, 40, 50, 60, 70, 80, 90, 25, 35, 45, 55]);
      const d = r(1, m <= 25 ? 4 : 6);
      const a = m - d,
        b = m + d;
      return {
        prompt: chance(0.5) ? `${a} × ${b}` : `${b} × ${a}`,
        answer: a * b,
        steps: [
          `They sit ${d} either side of ${m}`,
          `${m}² = ${fmt(m * m)}`,
          `${d}² = ${d * d}`,
          `${fmt(m * m)} − ${d * d} = ${fmt(a * b)}`,
        ],
      };
    },
  },

  // ────────────────────────────── Everyday ───────────────────────────────
  {
    id: "percentages",
    group: "everyday",
    name: "Percentages",
    tagline: "15% of 260 = 26 + 13",
    target: 8,
    lesson: {
      idea: "Build any percentage from 10%, which is just moving the decimal point one place. 5% is half of 10%, 1% is a tenth of 10%. And x% of y is always the same as y% of x, so pick whichever is easier.",
      steps: [
        "10%: move the decimal one place left. 10% of 260 = 26.",
        "5%: half of that. 13.",
        "Combine: 15% = 10% + 5% = 39. 30% = 3 × 10%. 45% = 4 × 10% + 5%.",
        "Stuck? Flip it: 8% of 25 = 25% of 8 = 2.",
      ],
      example: {
        prompt: "35% of 80",
        steps: ["10% of 80 = 8", "30% = 3 × 8 = 24", "5% = half of 10% = 4", "35% = 24 + 4 = 28"],
        answer: "28",
      },
      why: "Percent means per hundred: x% of y = x × y ÷ 100, which is symmetric in x and y.",
      tips: [
        "25% = ÷ 4, 50% = ÷ 2, 75% = ÷ 4 × 3, 20% = ÷ 5.",
        "Discounts: 30% off means you pay 70%. 30% off $80 → pay 7 × $8 = $56.",
        "1%: move the decimal two places. Useful for 19% = 20% − 1%.",
      ],
      watch: ["A 20% rise then a 20% drop doesn't get you back: 100 → 120 → 96."],
    },
    gen() {
      if (chance(0.3)) {
        const p = pick([4, 8, 12, 16, 24, 32, 36, 44, 48, 68]);
        const base = pick([25, 50]);
        const ans = (p * base) / 100;
        return {
          prompt: `${p}% of ${base}`,
          answer: ans,
          steps: [
            "x% of y = y% of x",
            `${p}% of ${base} = ${base}% of ${p}`,
            `${base}% of ${p} = ${p} ÷ ${100 / base} = ${ans}`,
          ],
        };
      }
      const p = pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 60, 70, 75]);
      const base = 20 * r(2, 30);
      const ans = (p * base) / 100;
      if (p === 25 || p === 75) {
        const q = base / 4;
        return {
          prompt: `${p}% of ${fmt(base)}`,
          answer: ans,
          steps:
            p === 25
              ? ["25% = a quarter", `${fmt(base)} ÷ 4 = ${fmt(q)}`]
              : ["75% = three quarters", `A quarter: ${fmt(base)} ÷ 4 = ${fmt(q)}`, `× 3 = ${fmt(ans)}`],
        };
      }
      const ten = base / 10,
        k = Math.floor(p / 10),
        five = p % 10 === 5;
      const steps = [`10% of ${fmt(base)} = ${fmt(ten)}`];
      if (k > 1) steps.push(`${k * 10}% = ${k} × ${fmt(ten)} = ${fmt(k * ten)}`);
      if (five) {
        steps.push(`5% = half of 10% = ${fmt(ten / 2)}`);
        if (k > 0) steps.push(`${p}% = ${fmt(k * ten)} + ${fmt(ten / 2)} = ${fmt(ans)}`);
      }
      return { prompt: `${p}% of ${fmt(base)}`, answer: ans, steps };
    },
  },
  {
    id: "tips-bills",
    group: "everyday",
    name: "Tips and splitting bills",
    tagline: "20% on $67.40 = 6.74 × 2",
    target: 12,
    lesson: {
      idea: "Every tip starts from 10%: move the decimal. 20% is double that, 15% is 10% plus half, 18% is 20% minus 2%. Splitting is division you can do in friendly chunks.",
      steps: [
        "10% of the bill: move the decimal. $67.40 → $6.74.",
        "20%: double it. $13.48.",
        "15%: 10% + half of 10%. 18%: 20% − 2% (2% is 10% ÷ 5).",
        "Splitting: break the total into pieces that divide evenly, or halve twice for 4 ways.",
      ],
      example: {
        prompt: "18% tip on $54.00",
        steps: ["20% = $10.80", "2% = 10% ÷ 5 = $1.08", "$10.80 − $1.08 = $9.72"],
        answer: "$9.72",
      },
      why: "Tips are percentages, and percentages are built from 10%. Splitting a total into round chunks is the distributive law: (90 + 20.70) ÷ 3 = 30 + 6.90.",
      tips: [
        "Round the bill first if you only need a fair tip: $67.40 → about $67 → $13.40.",
        "Splitting 3 ways: $110.70 → $90 ÷ 3 = $30, $20.70 ÷ 3 = $6.90 → $36.90.",
        "Tip on the pre-tax amount if you like; that's the number on the bill before tax.",
      ],
      watch: ["Answer to the cent: type 13.48, not 13.5 (13.50 is fine)."],
    },
    gen() {
      const roll = Math.random();
      if (roll < 0.25) {
        const bill = r(150, 1500) * 10;
        return {
          prompt: `20% tip on ${money(bill)}`,
          answer: bill / 5 / 100,
          kind: "money",
          steps: [`10% = move the decimal: ${money(bill / 10)}`, `Double it → ${money(bill / 5)}`],
        };
      }
      if (roll < 0.45) {
        const bill = r(10, 150) * 100 + pick([0, 20, 40, 60, 80]);
        const ten = bill / 10,
          five = bill / 20;
        return {
          prompt: `15% tip on ${money(bill)}`,
          answer: (ten + five) / 100,
          kind: "money",
          steps: [
            `10% = ${money(ten)}`,
            `5% = half of that = ${money(five)}`,
            `${money(ten)} + ${money(five)} = ${money(ten + five)}`,
          ],
        };
      }
      if (roll < 0.6) {
        const bill = r(20, 150) * 100;
        const twenty = bill / 5,
          two = bill / 50;
        return {
          prompt: `18% tip on ${money(bill)}`,
          answer: (twenty - two) / 100,
          kind: "money",
          steps: [
            `20% = ${money(twenty)}`,
            `2% = 10% ÷ 5 = ${money(two)}`,
            `${money(twenty)} − ${money(two)} = ${money(twenty - two)}`,
          ],
        };
      }
      if (roll < 0.85) {
        const n = pick([2, 3, 4, 5, 6]);
        const per = r(8, 60) * 100 + r(0, 19) * 5;
        const total = per * n;
        let steps;
        if (n === 4)
          steps = ["4 ways = halve twice", `Half: ${money(total / 2)}`, `Half again: ${money(per)}`];
        else if (n === 2) steps = [`Half of ${money(total)} = ${money(per)}`];
        else {
          const big = Math.floor(total / (n * 1000)) * n * 1000;
          const rest = total - big;
          steps = big
            ? [
                `Break it up: ${money(big)} + ${money(rest)}`,
                `${money(big)} ÷ ${n} = ${money(big / n)}`,
                `${money(rest)} ÷ ${n} = ${money(rest / n)}`,
                `${money(big / n)} + ${money(rest / n)} = ${money(per)}`,
              ]
            : [`${money(total)} ÷ ${n} = ${money(per)}`];
        }
        return { prompt: `Split ${money(total)} ${n} ways`, answer: per / 100, kind: "money", steps };
      }
      const D = r(40, 200);
      const n = pick([2, 4]);
      const bill = D * 100,
        tip = bill / 5,
        total = bill + tip;
      return {
        prompt: `${money(bill)} bill + 20% tip, split ${n} ways`,
        answer: total / n / 100,
        kind: "money",
        steps: [
          `Tip: 20% of ${money(bill)} = ${money(tip)}`,
          `Total: ${money(total)}`,
          `÷ ${n} = ${money(total / n)}`,
        ],
      };
    },
  },
  {
    id: "quick-divide",
    group: "everyday",
    name: "Quick division",
    tagline: "435 ÷ 5 = 870 ÷ 10",
    target: 8,
    lesson: {
      idea: "Dividing by 5, 25 or 50 is multiplying by 2, 4 or 2 and then dropping zeros. Dividing by 4 or 8 is halving two or three times.",
      steps: [
        "÷ 5 = × 2, then ÷ 10.",
        "÷ 25 = × 4, then ÷ 100.",
        "÷ 50 = × 2, then ÷ 100.",
        "÷ 4 or ÷ 8: halve two or three times.",
      ],
      example: {
        prompt: "1,700 ÷ 25",
        steps: ["÷ 25 = × 4 ÷ 100", "1,700 × 4 = 6,800", "÷ 100 = 68"],
        answer: "68",
      },
      why: "5 = 10 ÷ 2, so ÷ 5 = ÷ 10 × 2. Same for 25 = 100 ÷ 4 and 50 = 100 ÷ 2.",
      tips: [
        "÷ 5 gives a decimal for numbers not ending in 0 or 5: 437 ÷ 5 = 874 ÷ 10 = 87.4.",
        "Price per unit: $3.75 for 5 → 7.50 ÷ 10 = 75¢ each.",
      ],
      watch: ["Halve carefully on odd steps: 196 → 98 → 49 → 24.5."],
    },
    gen() {
      const roll = Math.random();
      if (roll < 0.35) {
        let x;
        if (chance(0.3)) {
          do x = r(61, 999);
          while (x % 5 === 0);
        } else x = 5 * r(12, 199);
        const ans = (x * 2) / 10;
        return {
          prompt: `${fmt(x)} ÷ 5`,
          answer: ans,
          steps: ["÷ 5 = × 2, then ÷ 10", `${fmt(x)} × 2 = ${fmt(x * 2)}`, `÷ 10 = ${fmt(ans)}`],
        };
      }
      if (roll < 0.6) {
        const q = r(4, 99),
          x = 25 * q;
        return {
          prompt: `${fmt(x)} ÷ 25`,
          answer: q,
          steps: ["÷ 25 = × 4, then ÷ 100", `${fmt(x)} × 4 = ${fmt(x * 4)}`, `÷ 100 = ${q}`],
        };
      }
      if (roll < 0.75) {
        const q = r(3, 99),
          x = 50 * q;
        return {
          prompt: `${fmt(x)} ÷ 50`,
          answer: q,
          steps: ["÷ 50 = × 2, then ÷ 100", `${fmt(x)} × 2 = ${fmt(x * 2)}`, `÷ 100 = ${q}`],
        };
      }
      const q = r(13, 125),
        x = 8 * q;
      return {
        prompt: `${fmt(x)} ÷ 8`,
        answer: q,
        steps: ["÷ 8 = halve three times", `${fmt(x)} → ${fmt(x / 2)} → ${fmt(x / 4)} → ${q}`],
      };
    },
  },
  {
    id: "estimating",
    group: "everyday",
    name: "Estimating",
    tagline: "387 × 42 ≈ 400 × 40",
    target: 12,
    lesson: {
      idea: "Most of the time you need the size of the answer, not the digits. Round to friendly numbers, do the easy version, and you're usually within a few percent. Any answer within 10% counts here.",
      steps: [
        "Round each number to something friendly: 387 ≈ 400, 42 ≈ 40.",
        "Do the easy problem: 400 × 40 = 16,000.",
        "Sanity-check the direction: one rounded up, one down, so they roughly cancel.",
      ],
      example: {
        prompt: "Estimate 387 × 42",
        steps: ["387 ≈ 400, 42 ≈ 40", "400 × 40 = 16,000", "Exact: 16,254, so 16,000 is well within 10%"],
        answer: "≈ 16,000",
      },
      why: "Rounding a number by a few percent moves the answer by about the same few percent. Rounding one factor up and the other down cancels much of the error.",
      tips: [
        "For division, round to numbers that divide cleanly: 4,870 ÷ 23 ≈ 4,800 ÷ 24 = 200.",
        "A shopping basket: round every price to the nearest dollar and add.",
        "If both numbers rounded the same way, nudge the answer back the other way.",
      ],
      watch: ["Count the zeros: 400 × 40 has three zeros, so 16 with three zeros = 16,000."],
    },
    gen() {
      const roll = Math.random();
      const close = (est, exact) => Math.abs(est - exact) / exact < 0.08;
      if (roll < 0.45) {
        let a, b, fa, fb;
        do {
          a = r(210, 980);
          b = r(21, 98);
          fa = Math.round(a / 50) * 50;
          fb = Math.round(b / 10) * 10;
        } while (!close(fa * fb, a * b));
        return {
          prompt: `Estimate ${a} × ${b}`,
          answer: a * b,
          kind: "estimate",
          steps: [`${a} ≈ ${fa}, ${b} ≈ ${fb}`, `${fa} × ${fb} = ${fmt(fa * fb)}`, `Exact: ${fmt(a * b)}`],
        };
      }
      if (roll < 0.75) {
        let a, b, fb, fa;
        do {
          b = r(12, 48);
          a = b * r(21, 190) + r(0, b - 1);
          fb = Math.round(b / 5) * 5;
          fa = Math.round(a / fb) * fb;
        } while (!close(fa / fb, a / b) || fb === b);
        return {
          prompt: `Estimate ${fmt(a)} ÷ ${b}`,
          answer: a / b,
          kind: "estimate",
          steps: [
            `${b} ≈ ${fb}`,
            `${fmt(a)} ≈ ${fmt(fa)}, which ${fb} divides evenly`,
            `${fmt(fa)} ÷ ${fb} = ${fmt(fa / fb)}`,
            `Exact: ${fmt(Math.round((a / b) * 10) / 10)}`,
          ],
        };
      }
      const prices = Array.from({ length: 5 }, () => r(149, 2499));
      const dollars = prices.map((c) => Math.round(c / 100));
      const total = prices.reduce((s, c) => s + c, 0);
      const est = dollars.reduce((s, d) => s + d, 0);
      return {
        prompt: `Estimate the total: ${prices.map(money).join(" + ")}`,
        answer: total / 100,
        kind: "estimate",
        steps: [`Round each to the dollar: ${dollars.join(" + ")}`, `= $${est}`, `Exact: ${money(total)}`],
      };
    },
  },
];

export const BY_ID = Object.fromEntries(TECHNIQUES.map((t) => [t.id, t]));

export function parseAnswer(text) {
  const cleaned = String(text)
    .replace(/[$,%\s]/g, "")
    .replace(/^≈/, "");
  if (cleaned === "" || !/^-?\d*\.?\d+$/.test(cleaned)) return null;
  return Number(cleaned);
}

export function isCorrect(problem, value) {
  if (value == null) return false;
  if (problem.kind === "estimate")
    return Math.abs(value - problem.answer) / Math.abs(problem.answer) <= ESTIMATE_TOLERANCE;
  if (problem.kind === "money") return Math.abs(value - problem.answer) < 0.005;
  return Math.abs(value - problem.answer) < 1e-9;
}

export function displayAnswer(problem) {
  if (problem.kind === "money") return money(Math.round(problem.answer * 100));
  return fmt(problem.answer);
}
