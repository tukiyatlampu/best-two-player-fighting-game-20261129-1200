// GELORA — Harbour Brawl: the hand-in program (Node 22, stdlib only).
// The game itself is the static site in game/ (open game/index.html in a
// desktop browser, no build step, no network). This program copies game/
// and screenshots/ into the output directory and writes dossier.json
// with the vendored make.fun library, byte-identical to what the scorer
// rebuilds from the same files.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this competition, passed to the dossier builder
// so an over-cap entry fails loudly here instead of silently at grading.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`main.ts: handed in game/ + screenshots/ + dossier.json to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused: ${err.message}`);
  } else {
    console.error(`main.ts: failed: ${err instanceof Error ? err.message : String(err)}`);
  }
  process.exitCode = 1;
}
