# Tech

React + TypeScript + Vite, Tailwind, Zustand, Zod, Vitest, Netlify Functions, Groq through plain fetch. No Phaser today.

## Setup (create the repo AFTER kickoff)
```
npm create vite@latest reach-if-you-can -- --template react-ts
cd reach-if-you-can
npm install zustand zod
npm install tailwindcss @tailwindcss/vite
npm install -D vitest netlify-cli
git init
```
Add `.env`, `node_modules`, `dist`, `.netlify` to .gitignore BEFORE the first commit.
.env: `GROQ_API_KEY=...` (from console.groq.com). Local run: `npx netlify dev`.

## Layout
```
src/game/   state.ts engine.ts bargain.ts events.ts endings.ts engine.test.ts
src/data/   npcs.ts fallbacks.ts
src/ui/     Title Pack Game Map Resources Dialogue Phone Ending
src/ai/     client.ts  (calls /api/ai, timeout, Zod, fallback)
netlify/functions/ai.ts  (config path /api/ai)
```

## Deploy
netlify.toml: build `npm run build`, publish `dist`, functions `netlify/functions`.
Push to a PUBLIC GitHub repo, import it in Netlify, add GROQ_API_KEY in site environment variables, redeploy. Test the live link in a private window.

## README must include
pitch, live link, screenshot, how AI is used (4 kinds), engine-vs-AI diagram, run steps, tools used, credits.
