[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/htyo00/curling-house-draw-guard-takeout/rank.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/htyo00/curling-house-draw-guard-takeout/reward.svg)](https://make.fun/c/best-curling-game-20261228-2125)

# Curling House Arena — sweepers, skip calls, draw & takeout vs the CPU

A complete curling match in the browser, built for the
[make.fun best curling game bounty](https://make.fun/c/best-curling-game-20261228-2125)
($100). Four ends, six stones a team, the hammer to the team that does not
score, and a CPU skip that calls draws, guards and takeouts by simulating
deliveries against the same physics you throw with. The arena is alive:
crowd and ad boards around the sheet, two sweepers in team jackets working
in front of the sliding stone, the skip calling the shot from the house in
a speech bubble, and a broadcast HUD with shot call, live speed and
distance to the button.

![Cover](screenshots/1-cover.jpg)

## Play it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts   # then open http://localhost:8080
```

No network requests and no dependencies: every script is a file under `game/`,
and every sound (stone rumble, granite clicks, brush) is synthesised with
WebAudio.

## How it plays

- **Aim** with the mouse (the dotted line is the predicted curl), **weight**
  with the wheel or ↑/↓ — the meter shows guard / draw / hit / takeout zones.
- **Q / E** choose in-turn or out-turn; the stone curls that way, breaking
  late as it slows, so a draw can swing around a guard.
- **Throw** with SPACE, or drag back from the stone and release.
- **Hold S** (or hold the mouse) while your stone slides to **sweep**: it runs
  farther and straighter, brushes and trail on the ice.
- Closest stone to the button scores, only one team scores per end, stones
  short of the hog line or past the back line are removed, and the hammer
  (last stone) passes to the team that did not score. R restarts, M mutes,
  H shows help.

## Structure

- `game/src/config.js` — sheet geometry, teams, match shape
- `game/src/physics.js` — friction, curl, sweeping, collisions, counting
- `game/src/ai.js` — the CPU skip's shot selection and line solving
- `game/src/render.js` — arena, crowd, curlers, house, stones, broadcast HUD
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — synthesised rink sounds
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — match state machine (ends, hammer, scoring)
- `main.ts` — hands `game/` and `screenshots/` in and writes the dossier
