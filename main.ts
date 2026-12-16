// Mirror Isles — entry point for the make.fun dossier builder.
// Copies the static game and its screenshots into the output directory,
// then writes dossier.json describing them, using the vendored kit code.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

try {
  mkdirSync(out, { recursive: true });
  cpSync(new URL('./game', import.meta.url), join(out, 'game'), { recursive: true });
  cpSync(new URL('./screenshots', import.meta.url), join(out, 'screenshots'), { recursive: true });

  const dossier = buildDossier(out, {
    text_max_bytes: 1572864,
    screenshots: { max: 4, max_bytes: 262144 },
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log('Mirror Isles dossier written to', join(out, 'dossier.json'));
} catch (err) {
  console.error('Failed to build dossier:', err instanceof Error ? err.message : err);
  process.exit(1);
}
