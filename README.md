# Emberfall Harbor

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/LRH985621/best-arcade-game/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/LRH985621/best-arcade-game/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game for the [Make the best arcade game](https://make.fun/c/best-arcade-game-20261201-2000) bounty. You are the keeper of the last lighthouse skiff in Emberfall Harbor. Ash-creatures fall from the night sky; hold the harbor, graze their bullets, spend the embers they drop, and sink the bosses that rise every fifth wave.

## How to play

- **WASD / Arrow keys** — steer the skiff
- **Mouse** — aim, hold **left click** to fire
- **SPACE / SHIFT** — dash (briefly invulnerable, rams enemies)
- **P** — pause · **M** — mute · **R** — instant restart after game over

## What is inside

- **10 ash-creature kinds**, each with its own movement and attack: Ash Mote, Ember Bat, Cinder Wasp, Soot Crab, Spark Jelly, Smoke Wraith, Coal Golem, Gale Kite, Lantern Eel, Pyre Moth — plus elite variants
- **3 rotating bosses** on every 5th wave: The Drowned Lighthouse, Captain Cinder, The Ash Leviathan
- **6 upgrades** in the between-wave harbor shop (Twin Cannons, Rapid Boiler, Reinforced Hull, Magnet Lantern, Dash Dynamo, Ember Greed), 3 levels each
- **6 medals** and a persistent top-5 local leaderboard
- **Risk pays**: graze bullets up close to build a combo multiplier (up to x8), wave-clear low-lamp bonuses, big boss bounties
- **Feel**: hit-stop, screen shake, damage flash, dash ghosts, particle explosions, floating score text, a clear death cause on the game-over screen
- **Endless waves** with a rising difficulty curve; synthesized WebAudio sound effects and a looping music bed (no audio files)
- **Zero network**: all art is hand-drawn Canvas 2D, all sound is synthesized, system fonts only

## Run it

Serve `game/` with any static server and open `game/index.html` in a desktop browser, for example:

```sh
cd game && python3 -m http.server 8080
```

## Layout

- `game/index.html` — the page
- `game/src/config.js` — all tuning constants, enemy/boss/upgrade/medal tables
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized sound effects and music
- `game/src/entities.js` — player skiff, creatures, bullets, bosses
- `game/src/waves.js` — wave director, boss scheduling, elites
- `game/src/shop.js` — upgrade shop logic
- `game/src/particles.js` — particles, floating texts, screen shake
- `game/src/render.js` — all drawing: harbor, sprites, menus
- `game/src/hud.js` — score, lamps (lives), wave, combo bar, boss bar
- `game/src/storage.js` — high scores and medals (localStorage, try/catch)
- `game/src/shots.js` — deterministic `?shot=` staging for screenshots
- `game/src/main.js` — main loop and state machine
- `main.ts` — copies `game/` and `screenshots/` to the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
