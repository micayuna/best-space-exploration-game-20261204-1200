/* main.ts — the entry program for Ember Reach (best-space-exploration-game-20261204-1200).
 *
 * Copies game/ and screenshots/ from this repository into the output
 * directory (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes
 * /output/dossier.json with buildDossier from vendor/makefun-game.ts.
 *
 * Node 22 standard library only. Deterministic: the same repository
 * writes the same bytes on every run. The output directory itself is
 * never removed; only the game/ and screenshots/ trees inside it are
 * refreshed, so a re-run cannot leave stale files behind.
 */
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

/** The repository root: the directory this file lives in. */
const repoRoot: string = dirname(fileURLToPath(import.meta.url));

/** Where the entry goes: the grader's /output, or MAKEFUN_OUTPUT_DIR outside it. */
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

/** Refresh one tree inside the output directory: remove it if present,
 * then copy it from the repository. */
function refreshTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  if (!existsSync(from)) {
    throw new Error(`main.ts: ${name}/ is missing from the repository`);
  }
  if (existsSync(to)) {
    rmSync(to, { recursive: true, force: true });
  }
  cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
refreshTree("game");
refreshTree("screenshots");

const dossier: Uint8Array = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
