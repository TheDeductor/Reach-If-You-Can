# Agent instructions: Reach If You Can

We are in a 6-hour hackathon (ends 6:00 PM IST). A working, deployed game beats everything.

## Read in order
docs/01_PRODUCT.md, 02_STORY.md, 03_ENGINE.md, 04_AI.md, 05_TECH.md, then follow 07_PLAN.md.
06_ART_AUDIO.md and 08_TEST_SUBMIT.md when reached. 09_LATER.md is NOT to be built today.

## Rules
1. Build one plan block at a time. After each: run tests and `npm run build`, tell me what to click, commit, then wait.
2. The engine decides all outcomes. The LLM only writes text and labels tone.
3. Every AI feature has a written fallback. The game must be fully playable with no API key.
4. Never put the API key in client code, logs or git. `.env` is in `.gitignore` before the first commit.
5. TypeScript strict. No `any`. Pure functions in src/game with no React or fetch.
6. No new dependencies, features or refactors unless I ask.
7. If something takes over 15 minutes to fix, stop and propose a simpler version.
8. Never claim something works without running it. Say what you did not test.
