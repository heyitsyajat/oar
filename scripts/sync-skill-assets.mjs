#!/usr/bin/env node
/**
 * Keeps skills/oar/assets/* synchronized with top-level commands/, agents/, and templates/oar/
 * so both `npm install oar-skill` and `npx skills add heyitsyajat/oar` (skills.sh) always ship
 * identical, up-to-date files.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

function syncDir(src, dest) {
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) syncDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

syncDir(path.join(ROOT, "commands"), path.join(ROOT, "skills", "oar", "assets", "commands"));
syncDir(path.join(ROOT, "agents"), path.join(ROOT, "skills", "oar", "assets", "agents"));
syncDir(
  path.join(ROOT, "templates", "oar"),
  path.join(ROOT, "skills", "oar", "assets", "templates")
);

for (const sub of ["oar-plan", "oar-build", "oar-review"]) {
  syncDir(
    path.join(ROOT, "skills", sub),
    path.join(ROOT, "skills", "oar", "assets", "subskills", sub)
  );
}

console.log("Synced commands/, agents/, templates/, and subskills -> skills/oar/assets/");
