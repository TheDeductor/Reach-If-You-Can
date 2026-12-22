<p align="center">
  <img src="docs/banner.png" alt="Reach If You Can — a tiny browser game about one Mumbai morning" width="100%" />
</p>

<p align="center">
  <a href="https://reachifyoucan.netlify.app/"><strong>▶ Play it free in your browser</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/TheDeductor/Reach-If-You-Can/blob/main/reach-if-you-can-demo.mp4"><strong>🎬 Watch 84s Narrated Demo (MP4)</strong></a>
</p>

<p align="center">
  <sub>No install. No sign-up. About five minutes for one run.</sub>
</p>

<p align="center">
  <a href="https://github.com/TheDeductor/Reach-If-You-Can/blob/main/reach-if-you-can-demo.mp4">
    <img src="docs/demo-preview.gif" alt="Reach If You Can — 84s Gameplay Demo Preview (click to watch MP4 with audio)" width="100%" />
  </a>
</p>

<p align="center">
  <sub>Click the preview above to watch the full 84-second narrated gameplay demo with Indian voiceovers &amp; SFX.</sub>
</p>

---

## The story

You slept through your alarm.

It is 8:10 AM in Mumbai, the exam hall opens at 9:30, and your phone is at 30%. You have ₹150 in your pocket, a power bank that is not fully charged, and a city that has no intention of moving out of your way.

You step out of your building into a bright, noisy morning that feels way too big for one small student. The auto stand is just up the road. Raju wants a fare you cannot afford. Rohan is already late too. The railway crossing has its own plans — with boom gates slamming down as a morning local rolls through and a queue piling up right before the barricade — Sharma ji is pouring chai, a dying auto is smoking near the hospital turn, and somewhere past all of it sits your college gate with a guard who will not let you in late.

Every choice costs something: a few minutes, some cash, a bit of energy, or a few percent of that dying battery. Take the bus and save money, or pay for the auto and save time. Stop for chai, or push on. Help Kaka find his way, or hurry past. Listen to Sharma ji and learn about the narrow gali behind the corner shop — the shortcut that can save your morning, if you can find it in time.

Reach the gate before 9:30 and you get an exam entry slip that tells the whole story of your morning: when you arrived, what you spent, how much energy you had left, and every decision on your timeline. Arrive late, and well… the gate is closed.

**Reach If You Can** is a short, hand-drawn 2.5D world about small choices under time pressure. It looks like a flat vector poster, plays like a tiny adventure, and needs nothing more than a browser tab.

<p align="center">
  <img src="docs/screenshots/title.png" alt="Title screen with exam clock, cash, time and energy stats" width="420" />
  &nbsp;
  <img src="docs/screenshots/ending.png" alt="Exam entry slip with result, stats and decision timeline" width="680" />
</p>

<p align="center">
  <img src="docs/screenshots/chai.png" alt="Sharma ji's Chai Tapri popup over the 2.5D Mumbai street" width="100%" />
</p>

## What is inside

- **A hand-built 2.5D world.** Seven stops on one winding S-curve road: Home, Auto Stand, Rail Crossing, Chai Tapri, Hospital Turn, Final Turn and College Gate. Every building, character, vehicle, animal and tree is inline SVG. There are no image files, no sprite sheets and no game engine.
- **Choices that add up.** Transport options, haggling with Raju, events like the railway crossing jam or sudden rain, chai, helping Kaka, and the final call between the main road and Sharma ji's shortcut. Time, money, energy and battery all move with you.
- **A living street.** An auto and pedestrians share the road and react when you stand in their way. Cows rest near the hospital turn, the chai kettle steams, the train runs on a fixed timetable with closing boom gates, and the sky warms up as 9:30 gets closer.
- **A phone and a story.** Your phone holds contacts, battery and clues. The dialogue bar carries each character's mood, and an optional AI layer writes the small report on your exam slip. With no API key, a written fallback keeps the whole game playable offline.
- **A route map and a torn-ticket HUD.** A compact minimap tracks your route and marks the shortcut once you learn about it. Clock, cash, energy, battery and your current objective sit on clean white ticket strips.
- **Two looks.** The default white-and-ink look, and a warm cream classic look at [`/?classic=1`](https://reachifyoucan.netlify.app/?classic=1). An asset gallery at [`/?assets=1`](https://reachifyoucan.netlify.app/?assets=1) shows every hand-drawn SVG piece.

## How to play

| Action | Keys |
| --- | --- |
| Walk | `W A S D` or arrow keys |
| Interact / open the spot | `E` or the white button at the bottom |
| Close a popup | `Esc` |
| Skip auto-walk or a ride | `Space` |
| Go there | The yellow **Go there** button |

Walk to the glowing yellow marker, open the popup, and pick your move. New stops walk you there automatically. The shortcut only appears if you ask Sharma ji about it.

## Run it locally

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the local address Vite prints. To check everything:

```bash
npm test        # 46 tests: game engine, AI client, world layout, TTS coverage
npm run build   # type check + production build
```

## Tech

React 19, TypeScript, Vite, Tailwind CSS v4 and Zustand for state. The game rules live in pure functions in `src/game` and are fully tested. The world, HUD and artwork live in `src/ui`. Optional AI text goes through a small serverless function in `netlify/`, with a fallback for every call. The AI key stays on the server, never in the browser.

## Pages

- [`/`](https://reachifyoucan.netlify.app/) — the game
- [`/?classic=1`](https://reachifyoucan.netlify.app/?classic=1) — warm cream classic look
- [`/?assets=1`](https://reachifyoucan.netlify.app/?assets=1) — all inline SVG assets

---

<p align="center"><sub>Made for a hackathon, with a lot of chai. Good luck with the exam.</sub></p>
