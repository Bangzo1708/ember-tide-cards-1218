// Ember Tide hand-in: copies the static game and its screenshots to the
// output directory, then writes the dossier the judge reads. The output
// directory itself is never created, removed, or chmodded here: in the
// grader it is a mount owned by another user, so only files and
// subdirectories inside it are touched.
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync, chmodSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const localOutput = process.env.MAKEFUN_OUTPUT_DIR;
const outputDir = localOutput ? resolve(localOutput) : "/output";

// Only a caller-named local output directory may be created. The grader's
// /output already exists as a mount; creating or chmodding it would fail.
if (localOutput && !existsSync(outputDir)) {
  mkdirSync(outputDir, { recursive: true });
}

function copyTreeSorted(sourceDir, targetDir) {
  mkdirSync(targetDir, { recursive: true });
  const entries = readdirSync(sourceDir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const sourcePath = join(sourceDir, entry.name);
    const targetPath = join(targetDir, entry.name);
    if (entry.isDirectory()) {
      copyTreeSorted(sourcePath, targetPath);
    } else if (entry.isFile()) {
      copyFileSync(sourcePath, targetPath);
      chmodSync(targetPath, 0o644);
    }
  }
}

if (!existsSync(join(repoDir, "game", "index.html"))) {
  throw new Error("game/index.html is missing; refusing to hand in an empty game");
}
copyTreeSorted(join(repoDir, "game"), join(outputDir, "game"));
copyTreeSorted(join(repoDir, "screenshots"), join(outputDir, "screenshots"));

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});

const dossierPath = join(outputDir, "dossier.json");
writeFileSync(dossierPath, dossier);
chmodSync(dossierPath, 0o644);

const dossierBytes = statSync(dossierPath).size;
console.log(`Ember Tide handed in: dossier.json ${dossierBytes} bytes -> ${outputDir}`);
