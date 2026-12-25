# Math Quest

A mental-math trainer for adults: learn the method behind each trick, practise it until it's
automatic, then mix techniques together. React + Vite, no backend.

## What's in it

16 techniques in three groups, each with a lesson (the idea, steps, a worked example you step
through, why it works, tips, common slips) and generated practice problems with a worked solution
for every answer.

- **Foundations:** left-to-right addition, subtracting by counting up, compensation
  (49 × 6 = 300 − 6), double and halve, ×5/×25/×50, ×9/×19/×99, ×11, 2-digit × 2-digit by splitting.
- **Squares:** ending in 5, near 50, near 100, difference of squares (47 × 53 = 50² − 3²).
- **Everyday:** percentages, tips and splitting bills, quick division, estimating.

Practice sets are 10 problems of one technique. **Mixed drill** (20) pulls from the techniques
you've opened, without telling you which method to use. **Weak spots** (10) leans on the ones that
need work.

**Progress** tracks accuracy and median time per technique (last 20 answers) against a target time,
marks each one New / Learning / Needs work / Solid, and keeps a session history. It's stored in
localStorage, so each browser has its own history; export/import JSON moves it between devices.

## Run

```bash
npm install
npm run dev
```

`npm run deploy` builds and copies `dist/` to `~/Sites/math-quest` with `deploy-static` from devkit
(served on the Mac mini; see CLAUDE.md).

`npm run validate` runs lint, the formatting check and the tests.
