# GELORA — Harbour Brawl · a two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/tukiyatlampu/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/tukiyatlampu/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Architecture in one breath:** a fixed-step (60 Hz) fighting simulation
with zero rendering in it (`game/src/simulation.js`) fights from a single
combat-data table (`game/src/combat-data.js`) that also draws the HUD's
move cards and range bars, so the numbers on screen are the numbers the
hitboxes use. Input is one intent shape shared by the keyboard, the CPU
opponent, and the recorded scripts that stage the screenshots — a
screenshot here is a frame the real rules actually reach.

Dusk on Pier 7. **BAGAS, the Crane Hook** — a dock crane operator with a
cargo hook on a chain: slow feet, harbour-long reach. **LARAS, the Net
Weaver** — a fishnet caster: the fastest feet on the pier, short reach,
and a cast net that turns the planks themselves into a weapon. Best of
three rounds, 60 seconds each, one keyboard or against the CPU.

## Play

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

No build step, no network: `game/` is plain static files. Node 22+.

| | Move | Jump | Block | Quick | Heavy | Special (50 meter) |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | A / D | W | S | F | G | H |
| P2 | ← / → | ↑ | ↓ | K | L | ; |

ENTER title → select · A/D + F choose fighter · 1 vs CPU · 2 two players ·
T range guides · P pause · M mute · R rematch · ESC title

## The matchup is the game

- **Cast Net (Laras, special):** a hit snares for 1.2 s. A miss is not a
  whiff — the net drops to the planks as a **trap for 3.5 s**, and the
  middle of the stage becomes hers.
- **Chain Sweep (Bagas, heavy):** the only move that **clears a net
  trap** — but it is his slowest recovery, so clearing is a decision,
  not a reflex.
- **Crane Drop (Bagas, special):** a 214 px hook arc for 16 damage that
  launches — if Laras's net is flying, it does not care.
- Guarding reduces any hit to chip damage; meter is earned by dealing
  and taking hits, so a losing fighter's special comes online first.
- Every move's startup / active / recovery / range / damage lives in
  `combat-data.js`; the select screen's range bars and the in-fight
  move chips are drawn from those same rows.

## Files

- `main.ts` — the hand-in: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` (vendored library).
- `game/index.html` + `game/src/` — the game: `config.js` (stage and
  timing), `combat-data.js` (both fighters, every move), `input.js`
  (keyboard + scripts), `simulation.js` (the whole fight as a fixed-step
  state machine, incl. the CPU), `render.js` (canvas arena, fighters,
  HUD), `audio.js` (synthesized WebAudio sounds, no files),
  `shots.js` (the four staged screenshot scenes), `main.js` (flow).
- `screenshots/` — 4 real renders staged deterministically through the
  simulation (`?shot=clash|select|tactics|winner`, see `shots.json`):
  the snare that decides the cover, the select screen, the Chain
  Sweep clearing a net trap with range guides on, and the K.O. that
  ends the match.
- `vendor/makefun-game.ts` — the kit library, unchanged.
- `TEST_RESULTS.md` — the real runs: logic tests, syntax, determinism,
  clean-room and screenshot verification.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed (see `LICENSE`).
