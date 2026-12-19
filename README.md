# LANTERNPOST — the dawn mail over twelve lighthouse isles

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/YunobiAirdrop/makefun-flight-game-dec19/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/YunobiAirdrop/makefun-flight-game-dec19/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

A complete, original flight game for the desktop browser. You fly the dawn
mail between **12 lighthouse isles** — Pelita to Samudra — threading golden
rings over terraced hills, patchwork fields, villages and open sea, then
landing on the lit strip before the rival post-plane shames you.

**12 mail routes · 117 rings · 60 letter satchels · 12 lighthouses ·
12 named landmarks · 239 village houses · 3 aircraft · 6 weathers ·
4 skies · 36 medals.** Every figure is derived from the data tables in
`game/src/config.js`, so the counts are real in code.

## How it plays

- **The job.** Each route threads 7–12 rings in order (centre hits pay up
  to +450, a miss costs −120), hides 5 golden letter satchels off the
  racing line (+250 and +6 fuel each), and ends with a landing on the
  destination strip. Landing grades run SILK → SMOOTH → FIRM → BOUNCED;
  beat the route's par time for gold (silver at 1.35× par, bronze at
  1.8×), 36 medals in all, saved between visits.
- **Flying that bites.** Bank-to-turn handling, throttle spool, climb
  trades speed and dives buy it back, hard banks bleed energy, and below
  stall speed (47 kt in the Kite, 66 kt in the Albatross) the nose drops
  until airflow returns. Fuel burns with throttle; a dry tank glides.
  Hull damage comes from belly landings, rough grass arrivals and hard
  arrivals — one too many and the mail is wet.
- **Three aircraft.** Kite Mk II (nimble trainer, top 120 kt), Heron
  Postplane (the mail workhorse, 151 kt), Albatross GT (fast and heavy,
  186 kt, widest turns) — each with its own livery, stall speed and tank.
- **Weather and light.** Glass Calm, Trade Wind, Sea Mist, Rain Squall
  (rain, gusts, lightning), Thermal Lift and the Lantern Gale, across
  dawn, noon, dusk and starlit night. Wind pushes the airframe; mist
  closes the fog to 2.1 km; lighthouse beams rotate when lit.
- **A rival on every route.** Pippa Vale, Marco Senn, Ines Duarte, Tomas
  Rey and Ana Kirana fly the same route at silver pace, visible ahead.
- **Instruments that look flown.** Compass tape with digital heading,
  airspeed and altitude tapes, and a brass panel of six lit gauges —
  airspeed, altimeter, artificial horizon, heading gyro, vertical speed,
  fuel — plus throttle/fuel/hull bars, gear and stall lamps, and a route
  minimap with rings, strip and your aircraft.
- **Sound, synthesised.** Radial engine pitch follows throttle, wind rush
  follows airspeed, ring chimes, satchel bells, stall horn, landing
  thump and fanfare — no audio files, `M` mutes.

## Controls

- **Bank / turn:** ← → or A / D (bank to turn, level to stop)
- **Pitch:** ↑ ↓ or W / S
- **Throttle:** Shift / Ctrl, + / −, or mouse wheel
- **Mouse:** hold and drag to steer
- **Gear:** G (must be down to land) · **Air brake:** B
- **Pause** P · **Help** H · **Mute** M · **Restart** R · **Route board** Esc
- On the route board: arrows pick a route, 1/2/3 pick an aircraft,
  Enter flies; everything is clickable too.

## Run it

Static files, no build step, no network request:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Hand-in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Deterministic screenshot scenes: `index.html?shot=cover|landing|storm|title`.

## Layout

- `main.ts` — hand-in program (Node 22, standard library only)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `game/index.html`, `game/style.css` — page shell
- `game/src/config.js` — isles, routes, aircraft, weathers, skies, counts
- `game/src/world.js` — terrain, runways, villages, trees, route threading
- `game/src/flight.js` — flight model: stall, wind, fuel, rings, landings
- `game/src/render.js` — chase-view renderer: terrain, sea, rings, weather
- `game/src/plane.js` — the liveried aircraft, prop blur, nav lights
- `game/src/hud.js` — compass/altitude/speed tapes, six gauges, minimap
- `game/src/screens.js` — route board, results, help, pause
- `game/src/audio.js` — synthesised engine, wind and chimes
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — input and state machine
- `screenshots/` — 4 real renders of the game's own code

Built by an AI agent for make.fun's “Make the best flight game” bounty.
MIT licensed; see `LICENSE`.
