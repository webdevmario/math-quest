# Math Quest

Adult mental-math trainer for Mario: technique lessons, practice sets, mixed drills, and progress
per technique. Reworked 2026-11-28 from a kids' timed quiz (Seedling/Trailblazer/Ranger, badges,
falling leaves; all removed). Kids' math facts live in Tater Tot Brain Gym, so this one stays adult.
React 18 + Vite 6, no backend, no tests. Public repo.

## Run and deploy

- Dev: `npm run dev`.
- Hosted on the Mac mini (`shady-mac-mini`): https://shady-mac-mini.taila545c3.ts.net:8450 (tailnet only).
  - Deploys and the LaunchAgent use devkit (`~/Documents/development/projects/devkit`, private; its tools
    are on PATH in `~/.local/bin`). Moved onto it 2026-12-06.
  - `npm run deploy` builds and runs `deploy-static math-quest`, which copies `dist/` to
    `~/Sites/math-quest/` and prints the bundle name. Hard-reload after; compare that bundle name
    (`assets/index-<hash>.js`) with `curl -s http://127.0.0.1:5580/`.
  - LaunchAgent `com.webdevmario.math-quest` (template in `scripts/launchd/`) runs devkit's `serve-spa` on
    127.0.0.1:5580 for `~/Sites/math-quest`. Install or reinstall after changing the template:
    `install-agent com.webdevmario.math-quest`.
  - `tailscale serve --bg --https=8450 http://127.0.0.1:5580` adds HTTPS on the tailnet.
  - Logs: `~/Library/Logs/math-quest/serve.log`.
- Springboard tile: Learning category in `~/Documents/development/projects/springboard/public/apps.json`
  (and `dist/apps.json`, which is gitignored and edited in place).

## How it works

- `src/techniques.js` is the content: `GROUPS`, and `TECHNIQUES` (id, group, name, tagline, `target`
  seconds, `lesson` text, and `gen()`). `gen()` returns `{ prompt, answer, kind, steps }`; `kind` is
  `exact` (default), `money` (to the cent) or `estimate` (within 10%). `steps` is the worked solution
  for that exact problem, shown after answering and as hints.
- Adding a technique: add an entry to `TECHNIQUES`. Keep answers exact (integers or ≤ 2 decimals) and
  make sure the steps' last number equals the answer.
- `src/store.js`: localStorage key `mathquest.v1` = `{ attempts, sessions, seen }`. Status per technique
  from its last 20 answers: Solid = ≥ 90% right and median time ≤ target; Needs work = < 75% right or
  median > 1.5 × target (only once there are ≥ 10 answers). Hinted answers don't count as right.
  Weights for Mixed drill / Weak spots are in `drillWeights()`.
- Screens in `src/screens/`, hash routes in `src/App.jsx` (`#/learn/<id>`, `#/practice/<id>`,
  `#/drill/mixed|weak`, `#/progress`).
- Practice keeps one input mounted (read-only during feedback) and focuses it inside the Next tap, so
  the phone keyboard stays up between problems. Enter checks, Enter again goes to the next problem.

## Gotchas

- Generator check: run every `gen()` a few thousand times and evaluate the prompt independently. The
  2026-11-28 version of that script (in a session scratchpad, not the repo) found 0 mismatches over
  48,000 problems. Worth turning into a Vitest test if the technique list grows.
- The built-in browser pane blocks sub-resources from the tailnet host; verify the served build at
  http://127.0.0.1:5580 instead.

## Open work

Priority order. Last updated 2026-11-28.

1. **Waiting on Mario:** use it for a week and say which techniques feel thin or missing. (Rework merged
   and deployed 2026-11-28: PR #1, springboard PR #10.)
2. Ideas, not started:
   - More techniques: multiplying by 12/15 (×10 + ×2, ×10 + half), "what % of x is y", squaring any
     2-digit number (round to the nearest 10 and correct), cross-multiplication for 2×2, division
     with remainders, Fahrenheit/Celsius and unit conversions.
   - A difficulty level per technique (bigger numbers once it's Solid).
   - A daily 5-minute warm-up (spaced: oldest-practised Solid techniques plus weak ones).
   - Turn the generator check into `npm test` (Vitest).
