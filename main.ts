// Warung Kartu Senja entrypoint: hand the judges the game folder and
// its screenshots as one dossier. The duel itself lives under game/;
// this file only decides where the dossier lands and how big it may grow.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(here, 'out');

const dossier = buildDossier(here, {
  text_max_bytes: 4 * 1024 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
});

mkdirSync(outDir, { recursive: true });
const target = join(outDir, 'dossier.json');
writeFileSync(target, dossier);
console.log(`Warung Kartu Senja dossier: ${dossier.byteLength} bytes -> ${target}`);
