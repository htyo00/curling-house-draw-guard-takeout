[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/htyo00/curling-house-draw-guard-takeout/rank.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/htyo00/curling-house-draw-guard-takeout/reward.svg)](https://make.fun/c/best-curling-game-20261228-2125)

# Curling House Tournament — 3 CPU skips, ice conditions, replay ghost, draw & takeout

A complete curling tournament in the browser, built for the
[make.fun best curling game bounty](https://make.fun/c/best-curling-game-20261228-2125)
($100). Climb a ladder of three CPU skips — Pippa Pebble the draw artist,
Marco Hammer the takeout merchant, and champion Vera Button — each match
four ends, six stones a team, the hammer to the team that does not score.
Every match is played on its own ice: keen ice runs long, swingy ice breaks
late around guards, heavy ice dies early and begs for sweeping; the physics,
the weight meter and the CPU's shot solver all read the same ice. A replay
ghost shows the path the last stone actually took while you aim the next.
The arena is alive: crowd and ad boards around the sheet, two sweepers in
team jackets working in front of the sliding stone, the skip calling the
shot from the house in a speech bubble, a tournament ladder and ice panel,
and a broadcast HUD with shot call, live speed and distance to the button.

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
  (last stone) passes to the team that did not score.
- **G** toggles the replay ghost of the last stone thrown. **R** climbs to
  the next skip after a win, retries the same skip after a loss, and starts
  a fresh tournament after the championship. M mutes, H shows help.

## Structure

- `game/src/config.js` — sheet geometry, teams, tournament ladder, ice conditions
- `game/src/physics.js` — friction, curl, sweeping, collisions, counting
- `game/src/ai.js` — each CPU skip's shot selection, line solving and skill-scaled error
- `game/src/render.js` — arena, crowd, curlers, house, stones, broadcast HUD
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — synthesised rink sounds
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — match state machine (ends, hammer, scoring)
- `main.ts` — hands `game/` and `screenshots/` in and writes the dossier
