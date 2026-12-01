// Emberfall Harbor — main.ts
// Entry point for the make.fun grader (Node 22, standard library only).
// Copies game/ and screenshots/ from this repository into the output
// directory (MAKEFUN_OUTPUT_DIR, or /output) and writes dossier.json
// with buildDossier from vendor/makefun-game.ts. Deterministic: two runs
// write the same bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Start from a clean output directory so stale files never leak in.
if (existsSync(outDir)) rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

// Validate the entry layout before copying: the game page must exist and
// the screenshots directory must hold 3 or 4 images.
const indexHtml = join(repoRoot, 'game', 'index.html');
if (!existsSync(indexHtml)) {
  throw new Error('game/index.html is missing: a game is a directory of static files, its index.html at its root');
}
const shotFiles = readdirSync(join(repoRoot, 'screenshots')).filter((f) => !f.startsWith('.'));
if (shotFiles.length < 3 || shotFiles.length > 4) {
  throw new Error('screenshots/ must hold 3 or 4 images, found ' + shotFiles.length);
}

cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log('wrote dossier.json (' + dossier.length + ' bytes) to ' + outDir);
