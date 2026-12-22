# Test and submit

## If something breaks
| Problem | Do |
|---|---|
| Works locally, not live | check env variable, redeploy, read function logs |
| 401 | wrong key |
| 404 model | change GROQ_MODEL |
| 429 | fallback must show; wait a minute |
| Bad JSON / empty reply | raise max tokens, keep Zod fallback |
| Netlify trouble for 20 min | try Vercel, or submit with local run steps |
| Agent breaks working code | `git restore .` to last commit, ask for a smaller change |

## Checklist (live link, private window)
- [ ] Each transport finishes
- [ ] Game finishes with the API key removed (test locally)
- [ ] Rude then polite runs differ
- [ ] Refresh mid-run keeps state; Play again resets all
- [ ] Double clicks do nothing extra
- [ ] No key in repo or browser network tab
- [ ] Fits 1280x720

## 90-second video
0-10 hook: "Exam in 80 minutes, ₹150, 30% battery."
10-40 type a bargain, price changes.
40-60 Kaka choice, later payoff (use two recorded runs).
60-75 Saathi and ending report.
75-90 "Engine decides, AI performs", show live link.

## Devpost
Public repo link, live link, video, write-up:
"Reach If You Can is a survival story about reaching an exam in an Indian city. Groq-hosted models act as characters, event director, assistant and storyteller, while a tested deterministic engine controls every price and outcome, so text cannot cheat the game."
Edit this to match what you actually shipped. Claim nothing that does not work.
