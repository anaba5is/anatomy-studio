// Give Vite the same corrected meshes as Pages while keeping source assets
// untouched. Reflinks share disk blocks where the filesystem supports them.
import { constants, cpSync, mkdirSync, readdirSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const staging = join(root, "node_modules/.cache/anatomy-studio/public");
mkdirSync(staging, { recursive: true });
cpSync(join(root, "public"), staging, { recursive: true, mode: constants.COPYFILE_FICLONE });
const dir = join(staging, "models");
// cpSync overlays a previous build. Never let an old uncompressed mesh
// shadow its newly staged gzip equivalent.
const sourceFiles = new Set(readdirSync(join(root, 'public/models')));
for (const file of readdirSync(dir)) {
  if (file.endsWith('.bin') && !sourceFiles.has(file) && sourceFiles.has(file + '.gz'))
    unlinkSync(join(dir, file));
}
for (const args of [
  ["scripts/repair-male.mjs", "--write", dir],
  ["scripts/fit-male-foot-nerves.mjs", dir],
]) {
  execFileSync(process.execPath, args, { cwd: root, stdio: "inherit" });
}
