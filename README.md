# Ember Reach — Survey of the Far Belt

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/micayuna/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/micayuna/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot the survey cutter **MSV Lumen** through the Ember Reach star system.
Six original worlds orbit the star Ember — scorched Cinder, dune-world Veyl,
ocean Thessa, ice-world Korr, ringed giant Sable, and dark Nyx — each hiding
two or three survey sites. Scan to reveal them, fly in close, and survey
them for Helium-3, water ice, xenocrystal, and relics older than the Gate.

The mission is a race against the clock: a solar storm arrives in 12 minutes.
Survey all six worlds, then dock at **Halcyon Gate** before it hits. Fuel
burns only while you thrust, so drift is free — but gravity, asteroid belts,
and ion storms all have opinions about your route.

## How to play

Serve the game folder with any static server, then open it in desktop Chrome:

```
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in your browser.

| Input | Action |
| --- | --- |
| W A S D / arrow keys | Thrust (fuel burns while thrusting) |
| Mouse click | Set a waypoint — the ship steers itself there |
| E / Space | Scan — reveals nearby sites |
| F | Survey a nearby site / dock at Halcyon Gate |
| M | Toggle sound |
| P | Pause |
| R | Restart the mission |

## The game

- **Thrust + inertia flight** with gravity from the star and the planets,
  a waypoint autopilot, and an engine-hum that follows your thrust.
- **Scan & survey loop**: the scan pulse reveals sites in range; surveying
  one writes a timestamped entry into the discovery log and banks its
  resource. Surveying a world's first site marks the world done.
- **Hazards**: an asteroid belt between Korr and Sable, two ion storms that
  drain fuel, the star's scorching corona, and the 12-minute solar storm
  countdown on the mission clock.
- **Dense HUD**: fuel and hull gauges, cargo figures for all four resources,
  an objective tracker with one pip per world, the mission clock, a
  timestamped discovery log, and a live star-chart minimap.
- **Deterministic screenshots**: `?shot=cover|survey|discovery|complete&seed=1`
  freezes one fixed frame per scene, so every screenshot renders identically.
- **Synthesized sound**: all effects are WebAudio oscillators built at play
  time — no audio files, no network requests, no external assets at all.

## Layout

```
game/
  index.html        page + styles, loads the scripts in order
  src/
    world.js        Ember system data: star, planets, sites, hazards, seeded RNG
    ship.js         ship physics, gravity, input, collisions
    scan.js         scan pulse, discovery log, survey, docking, mission end
    render.js       canvas drawing: star, planets, belt, Gate, ship
    hud.js          HUD, log panel, star chart, prompts, end screens
    audio.js        synthesized WebAudio sounds + engine hum
    shots.js        deterministic screenshot scenes
    main.js         game state, main loop, input wiring
main.ts             copies game/ + screenshots/ to /output, writes dossier.json
vendor/
  makefun-game.ts   kit library, unchanged
```

All art is drawn from code on canvas. Original names, worlds, and fiction —
nothing copied from any commercial game.

## License

MIT — see [LICENSE](LICENSE).
