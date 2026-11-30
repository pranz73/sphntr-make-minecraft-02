// Songspire's hand-in, Node 22 with the standard library only. It copies the static game (index.html
// and its ES modules) and the screenshots beside this file into /output, then writes /output/dossier.json
// with make.fun's vendored dossier library using the bounty's scorer limits.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// A fresh /output each run keeps the copied tree identical between runs.
mkdirSync(out, { recursive: true });
for (const name of ['game', 'screenshots']) {
  const target = join(out, name);
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  const source = join(root, name);
  if (existsSync(source)) cpSync(source, target, { recursive: true });
}

const dossierOptions = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(out, 'dossier.json'), buildDossier(out, dossierOptions));
console.log(`Songspire handed in at ${out}`);
