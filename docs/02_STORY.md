# Story

## Start
8:10 AM, home. Exam gate closes 9:30 (80 minutes). Money ₹150, energy 80, battery 30%.
Pack ONE: power bank (+40% battery, usable once) | tiffin (+25 energy, once) | extra ₹100.

## Beat 1: how will you go?
| Choice | ₹ | Min | Energy | Notes |
|---|---|---|---|---|
| Bus | 20 | 40 | -15 | cheap, delay risk |
| Shared auto | 40 | 30 | -10 | |
| Own auto | bargain | 25 | -5 | asks ₹180 |
| Rohan's bike | 50 fuel | 30 | -5 | needs call, -5% battery |
| Walk | 0 | 65 | -55 | always available |

## Beat 2: one complication (AI director picks from eligible ones)
| id | Eligible | Clue shown first | Options and costs |
|---|---|---|---|
| bus_breakdown | bus | smoke, driver muttering | wait 15 min / get down, auto ₹60, 5 min |
| rail_crossing | shared, own auto | distant train horn | wait 12 min / walk footbridge 6 min, -15 energy, keep fare paid |
| fuel_low | bike | needle on red | pay ₹40, 5 min / push 12 min, -20 energy |
| sudden_rain | walk, bike, bus | dark sky | wait 10 min / go on, -15 energy |
| baraat_jam | any vehicle | band music | wait 10 min / walk the gali 7 min, -12 energy |
| wrong_direction | walk | stranger very confident | trust him 12 min / check map 2 min, -8% battery |

## Beat 3: chai tapri (Sharma ji)
Optional. Chai + bun ₹15, 5 min, +15 energy. Asking about the shortcut is free, 2 min; he is always honest.

## Beat 4: the dilemma (Kaka)
An old man lost his way to the civil hospital. Help: 10 min, -10 energy, memory `helped_kaka`. Refuse or ignore: memory `ignored_kaka`. Never label either choice as "good".

## Beat 5: last stretch
Main road: 10 min, -10 energy. Shortcut (only if Sharma ji told you): 5 min, -8 energy; if it rained, 8 min, -15.

## Beat 6: the gate (Guard Yadav)
If arrival is 9:30 or earlier: entry. If 9:31-9:35: 
- `helped_kaka`: Yadav is Kaka's son, who got a phone call. Entry.
- otherwise: one typed plea, AI replies, gate stays shut.
If after 9:35: shut.

## NPCs
| NPC | Personality | Wants | Sample fallback line |
|---|---|---|---|
| Raju, auto driver | chatty, dramatic, fair underneath | decent fare, respect | "Arre beta, petrol ka bhav dekha hai?" |
| Rohan, friend | lazy, loyal | fuel money | "Aa raha hoon, bas paanch minute." |
| Sharma ji, chai | calm, knows everything | customers | "Pehle chai, phir raasta." |
| Yadav, guard | strict, soft inside | rules followed | "Time matlab time." |
Kaka speaks gently and slowly.

## Endings (first match wins)
1. Gate Band (missed): after 9:35, or 9:31-9:35 without helped_kaka
2. Kisi ne yaad rakha (unexpected help): late but let in
3. Bas Pahunch Gaye (exhausted): energy under 20
4. Mehenga Din (expensive): money under ₹30
5. Full Marks Timing: everything else

## Writing rules
Everyday Indian details (UPI, chutta problem, baraat, crossing). No jokes about caste, religion, region, gender or body. No real brands or people. Every NPC is a person, not a stereotype.
