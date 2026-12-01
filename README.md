# NOVA SALVAGE

[![Best Arcade Game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/walta-exchange/arcade-game-akun1-v2/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/walta-exchange/arcade-game-akun1-v2/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

**NOVA SALVAGE** — an original arcade space shooter. Pilot the last salvage
ship through the void: blast void-rocks, hunt wisps, chain combos, and dare
the close kill for bonus points. Pure static files, no network, no build step.

## How to play

- **Move:** Arrow keys / A D, or steer with the mouse.
- **Fire:** hold Space, or hold the mouse button.
- **Pause:** P. **Restart instantly:** Space or click on the game-over screen.
- **Goal:** clear each wave's quota. Chain kills to raise the combo (up to x6).
  Kills made dangerously close to your ship pay a DARING bonus. Gold rocks are
  worth 150 points. Wisps sometimes drop a TRIPLE SHOT power-up.
- **Lives:** 3. One hit costs a life — the game always tells you what killed
  you ("Taken down by a void-rock." / "Taken down by a wisp.").

## Run it

Serve `game/` with any static server and open `index.html`, for example:

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in desktop Chrome.

## Determinism

The simulation is fully deterministic: a fixed-seed RNG (mulberry32) and a
fixed 1/60 s timestep, with no wall-clock or unseeded randomness anywhere in
the simulation path. Two scripted 60-second runs produce bit-identical
state (see `game/src/world.js` and `game/src/random.js`).

## Entry

Built for the [Best Arcade Game](https://make.fun/c/best-arcade-game-20261201-2000)
bounty on make.fun by **@walta-exchange**. `main.ts` copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
kit's `buildDossier` from `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).
