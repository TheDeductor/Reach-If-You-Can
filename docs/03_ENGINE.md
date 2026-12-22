# Engine

## State
```ts
type Phase='title'|'pack'|'transport'|'bargain'|'event'|'chai'|'kaka'|'lastLeg'|'gate'|'ending';
interface GameState{version:1;phase:Phase;minutes:number;money:number;energy:number;battery:number;
 item:'powerbank'|'tiffin'|'cash'|null;itemUsed:boolean;transport:string|null;eventId:string|null;
 memory:string[];log:{time:string;text:string}[];seed:number}
```
minutes = minutes after 8:10. One function: `applyChoice(state, choice): state`.

## Rules
- Clamp energy and battery to 0-100. Money never below 0: unaffordable choices are disabled with the reason shown.
- Energy under 25: walking minutes x1.5 (round up). Show "Thak gaye".
- Energy 0: forced rest, 10 min, +20 energy.
- Battery under the cost: phone action disabled. 0%: phone dark. Game stays completable.
- Time only advances through choices. Reading, typing and AI waiting cost nothing.
- There must always be a free option (no softlocks). Test this.
- Random uses the saved seed, so reload does not reroll events.

## Bargaining (own auto)
Input: a number field (offer) plus a text message.
ask=180, floor=110, turn max 3. Tone from previous AI replies: polite or funny lowers floor by 10 (total max 20); rude raises it by 20. Floor can never exceed the current ask.
- turn 1: accept only if offer >= floor + 20 (or offer >= ask); otherwise counter.
- later turns: offer >= ask, or offer >= floor: accept at offer (never above ask, never above money)
- otherwise counter = max(floor, round to 10 of (ask+offer)/2); ask = counter
- offer under 50% of floor: annoyed, uses a turn
- after turn 3: final price = current ask. Take it or choose another transport (3 min lost). Walking away does not reset bargaining; disable own auto afterwards.
Invalid, empty, negative or huge numbers: show a hint, do not use a turn.

## Events
Events are data: {id, transports, clue, title, options[]}. Exactly one per run.

## Save
localStorage key `reach-if-you-can-v1`, saved after each choice. Parse with Zod; if bad or old version, start fresh. Wrap in try/catch.

## Required tests
each transport reaches an ending; broke player can finish; 0 battery can finish; 9:30, 9:31, 9:35, 9:36 boundaries; each of 5 endings reachable by real choice sequences (if one is not, tell me and suggest new numbers); bargaining accept/counter/final; double click applies a choice once.
