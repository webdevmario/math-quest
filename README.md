# Math Quest 🌲

A family-friendly math game built with React and Vite. Designed for homeschool families where kids and parents can all practice mental math at their own level.

## Difficulty Levels

- **Seedling** (Ages 6-8) - Addition and subtraction with numbers 1-12
- **Trailblazer** (Ages 9-11) - Addition, subtraction, and multiplication with numbers up to 25
- **Ranger** (Ages 12+) - All four operations with numbers up to 50 and a tighter time limit

## Features

- Adaptive difficulty across three profiles
- Timed rounds with speed bonuses
- Streak tracking
- 8 unlockable badges (Sprout, Swift Fox, Mighty Oak, and more)
- Session summary with accuracy and stats
- Woodland/nature theme with falling leaf animations

## Getting Started

```bash
npm install
npm run dev
```

Then open `http://localhost:5173` in your browser.

## Build for Production

```bash
npm run build
```

The output will be in the `dist` folder, ready to deploy anywhere that serves static files (GitHub Pages, Netlify, Vercel, etc.).

## Deploy to GitHub Pages

1. Install the GitHub Pages plugin:

```bash
npm install -D vite-plugin-gh-pages
```

2. Set the `base` in `vite.config.js` to your repo name:

```js
export default defineConfig({
  base: '/math-quest/',
  plugins: [react()],
})
```

3. Build and deploy:

```bash
npm run build
npx gh-pages -d dist
```
