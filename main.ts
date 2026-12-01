// NOVA SALVAGE — make.fun entry program (Node 22, standard library only).
//
// Reviser rewrite (Akun 1 v2): the staging pipeline is split into small
// named stages — locate the repo, resolve the output root, stage the game
// and screenshots, then assemble the dossier — instead of one linear
// top-level script. Behaviour and bytes are unchanged on purpose.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output is fully deterministic: the same inputs always produce the
// same bytes (no timestamps are written anywhere).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

interface Stage {
  repo: string;
  out: string;
  gameOut: string;
  shotsOut: string;
}

function locateRepo(): string {
  return fileURLToPath(new URL('.', import.meta.url));
}

function resolveOutputRoot(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
}

function describeStage(): Stage {
  const repo = locateRepo();
  const out = resolveOutputRoot();
  return {
    repo,
    out,
    gameOut: join(out, 'game'),
    shotsOut: join(out, 'screenshots'),
  };
}

// Caps from the scorer: game/ at most 993 entries / 48 MiB, paths at most
// 1000 bytes, index.html at most 1 MiB; screenshots at most 4 files of
// 256 KiB; dossier text at most 160 KiB.
function scorerCaps(): DossierCaps {
  return {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
}

function stageGameFiles(stage: Stage): void {
  mkdirSync(stage.out, { recursive: true });
  cpSync(join(stage.repo, 'game'), stage.gameOut, { recursive: true });
}

function stageScreenshotFiles(stage: Stage): void {
  mkdirSync(stage.shotsOut, { recursive: true });
  const source = join(stage.repo, 'screenshots');
  if (existsSync(source)) {
    cpSync(source, stage.shotsOut, { recursive: true });
  }
}

function assembleManifest(stage: Stage): void {
  const text = buildDossier(stage.out, scorerCaps());
  writeFileSync(join(stage.out, 'dossier.json'), text);
}

function runEntry(): number {
  const stage = describeStage();
  stageGameFiles(stage);
  stageScreenshotFiles(stage);
  try {
    assembleManifest(stage);
  } catch (err) {
    console.error(`main.ts: no dossier.json written: ${(err as Error).message}`);
    return 1;
  }
  return 0;
}

process.exitCode = runEntry();
