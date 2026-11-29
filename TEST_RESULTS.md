# TEST_RESULTS — GELORA — Harbour Brawl

Recorded from real runs on 2026-11-29/30 (WIB), Node v24.22.1 locally
(grader harness: Node 22+), Chromium headless shell for screenshots.
All commands run against this package; harness scripts live outside it.

## 1. Bounty verification (read-only, before building)

- `get_entry_fee`: `no_entry_fee` — the bounty is free to enter.
- `get_competition` / `get_requirements`: program/v1, judge win rate is
  the rank key, Force_Last, 50 paid places ($20 / $11 / $7 / $5 / $3,
  then $2 to 14th, $1 to 50th), entries close 2026-11-30T12:00:00Z.
- Kit downloaded and verified against the manifest: **24/24 SHA-256
  match, 0 mismatch, 0 missing.**
- Leaderboard is blind (no entries shown); 5,266 submissions were
  already in at build time, most of them generic "Ember Clash" clones —
  this entry differentiates on a named matchup (net trap vs sweep).

## 2. Syntax — every game module parses

```sh
for f in game/src/*.js; do cp "$f" /tmp/chk.mjs && node --check /tmp/chk.mjs; done
```

Result: 8/8 OK — audio, combat-data, config, input, main, render,
shots, simulation.

## 3. Logic tests — 12/12 PASS (headless, the real simulation)

- Heavy lands for exactly its data damage (Laras 100 → 89).
- Blocking reduces the same heavy to its chip value (100 → 97).
- Special is refused at 0 meter; at 60 meter it starts and costs 50.
- Cast Net direct hit: 5 damage and the target is snared.
- A missed Cast Net leaves exactly 1 trap; walking into it snares.
- Chain Sweep inside its arc clears the trap (traps 1 → 0).
- Timer expiry awards the round to the healthier fighter.
- A full CPU-vs-CPU match reaches `matchEnd` with a champion, and two
  identical runs produce identical results (determinism).
- A K.O. at match point ends the match (`matchEnd`, winner index 0).

## 4. Entrypoint / sandbox simulation

```sh
env -i PATH=/usr/local/bin:/usr/bin:/bin MAKEFUN_OUTPUT_DIR=out node main.ts
```

- Bare environment, exit 0; writes `game/` (10 files), `screenshots/`
  (4 images) and `dossier.json` built by the vendored library.
- Run twice into two directories: **outputs byte-identical** (`diff -r`
  clean), including `dossier.json`.
- Clean-room gate: the package copied alone into a fresh directory
  with a minimal environment — `node main.ts` exits 0 and the game
  serves and renders from the copy (screenshot re-captured from the
  clean copy, pixel-identical frame).

## 5. Screenshots — real renders, viewed one by one

Staged deterministically through the simulation itself
(`?shot=clash|select|tactics|winner`), captured in headless Chromium at
1280×720, converted to JPEG q88. Each is under the 256 KiB cap; long
side 1280, short side 720 (caps: ≤1280 / ≥480).

- `1-clash.jpg` 99,303 B — cover: Laras's cast net has just snared
  Bagas mid–Crane Drop windup; SNARED label, −5 damage number, full
  HUD, move chips, SPECIAL READY lit.
- `2-select.jpg` 107,391 B — character select: both fighters at
  portrait scale with their real move/range tables.
- `3-tactics.jpg` 104,484 B — the counter in action: Bagas's Chain
  Sweep is mid-arc through one of Laras's two net traps ("NET CLEARED!"
  reported by the simulation on that step), the second trap still
  armed behind it; range guides on (T key) for quick/heavy.
- `4-winner.jpg` 107,878 B — K.O.: Laras down, Bagas in win pose,
  "WINS THE MATCH" banner and HARBOUR CHAMPION line, both round pips
  lit on his health bar.

First capture exposed three real defects — a 519 px arm drawn from the
projectile's range value, round pips colliding with the fighter title,
and the champion line overlapping the banner text — all fixed in the
renderer and re-captured; the images above are the fixed frames.

## 6. Hygiene scans

- No absolute/home paths, no API keys, tokens or passwords in the
  shipped files (grep scan clean). No `.env` is used; the game needs
  no configuration and makes no network requests (all references are
  files under `game/`).
- `.makefun/owner.json` is exactly 58 bytes:
  `{"wallet": "G9dDsodYieJBpsE5wBZS2drwBBRrRCF6ait6z7fhdod"}` + newline.
- `vendor/makefun-game.ts` is the kit file, unmodified (SHA-256
  dc671875…6129, matching the kit manifest).
