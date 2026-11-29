# Line and Mass — 2 fighters, 12 moves, hit-stop, best-of-3 rounds

[![best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/masoplek1011/best-two-player-fighting-game-20261129-1200/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/masoplek1011/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/masoplek1011/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A two-player fighting game for the make.fun bounty **"Make the best two-player fighting game"** ($100 USDC). Two original fighters meet on the Broken Span: **Veyra**, a tall angular striker whose lance poke reaches halfway across the stage, against **Karg**, a low heavy defender who punishes every whiff. The rule of the game is *reach costs recovery* — long attacks leave you visibly extended and open.

## How it plays

- **Best of 3 rounds**, 60-second timer, KO or time-up ends a round, winner screen and rematch (Enter).
- **6 moves per fighter** (12 total): jab, lance poke, heavy kick, uppercut launcher, sweep, and a meter special — each with its own reach, startup and recovery. One heavy button gives four different attacks depending on pose: standing = lance poke, walking forward = heavy kick, holding up = uppercut, crouching = sweep.
- **Hit-stop, screen shake, hit sparks, block sparks, landing dust, damage numbers**, and synthesised WebAudio sounds (no audio files, no network).
- **Blocking**: hold away from your rival. Crouch-block to stop sweeps. Blocking takes chip damage and builds meter; a full meter unlocks the special (G+H / N+M).
- **Stage**: one original arena, the Broken Span at dusk, with parallax skyline and river shimmer that never fights the sprites.

## Controls (two players, one keyboard)

| | Move | Jump | Crouch | Light | Heavy | Special (full meter) | Dash | Block |
|---|---|---|---|---|---|---|---|---|
| **P1 — Veyra** | A / D | W | S | G | H | G+H | double-tap A/D | hold away |
| **P2 — Karg** | ← / → | ↑ | ↓ | N | M | N+M | double-tap ←/→ | hold away |

Press **Enter** to start and to rematch. Deterministic screenshot scenes: open `?shot=start`, `?shot=play`, `?shot=block` or `?shot=end` — same seed, same frame every time.

## How to run

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no libraries, no network: plain canvas JavaScript under `game/`. To hand the entry in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page, canvas only
- `game/src/main.js` — fixed 60 Hz loop, live input, screenshot scenes
- `game/src/input.js` — two-player keyboard mapping
- `game/src/fighter.js` — fighter state, physics, original fighters
- `game/src/moves.js` — the 6 moves and their reach/startup/recovery
- `game/src/combat.js` — hit detection, blocking, chip, meter, hit-stop
- `game/src/render.js` — vector fighters, HUD, banners
- `game/src/stage.js` — the Broken Span arena
- `game/src/ui.js` — screen text and flow helpers
- `game/src/round.js` — best-of-3 rounds, timer, KO
- `game/src/spark.js` — hit/block sparks, dust, damage numbers
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/shots.js` — deterministic `?shot=` scenes
- `main.ts` — copies `game/` + `screenshots/` and writes `dossier.json`
- `screenshots/` — 4 real renders of the game running in a browser
