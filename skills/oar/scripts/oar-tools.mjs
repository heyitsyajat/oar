#!/usr/bin/env node
/**
 * Self-contained OAR helper bundled inside skills/oar/scripts/oar-tools.mjs
 * Works immediately when installed via `npx skills add heyitsyajat/oar` (skills.sh)
 * OR via `npm install oar-skill`.
 *
 * Commands:
 *   node scripts/oar-tools.mjs setup [--global] [--dir <project-dir>]
 *   node scripts/oar-tools.mjs verify-tokens [--src <dirs>] [--tokens <files>] [--out <file>]
 *   node scripts/oar-tools.mjs verify-contrast [--fg <hex> --bg <hex> --type body|large|ui] [--manifest <json>] [--out <file>]
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_DIR = path.resolve(__dirname, "..");

const IGNORED_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  "coverage",
  ".next",
  ".nuxt",
  ".svelte-kit",
  "out",
  ".turbo",
  "oar",
  ".claude",
  ".agents"
]);

const SCANNABLE_EXTENSIONS = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".css",
  ".scss",
  ".sass",
  ".less",
  ".vue",
  ".svelte",
  ".astro",
  ".dart",
  ".kt",
  ".swift",
  ".xml",
  ".html"
]);

const RAW_COLOR_REGEX =
  /(#[0-9a-fA-F]{3,8}\b|\brgba?\s*\([^)]*\)|\bhsla?\s*\([^)]*\)|\boklch\s*\([^)]*\)|\boklab\s*\([^)]*\))/g;

function parseFlags(args) {
  const flags = { _: [] };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = args[i + 1];
      if (!next || next.startsWith("--")) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    } else {
      flags._.push(arg);
    }
  }
  return flags;
}

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  try {
    if (fs.lstatSync(dest).isSymbolicLink()) fs.unlinkSync(dest);
  } catch {
    // dest does not exist yet
  }
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDirRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

const IDE_SKILL_DIRS = {
  "claude-code": { project: ".claude", global: () => path.join(os.homedir(), ".claude") },
  codex: { project: ".agents", global: () => path.join(os.homedir(), ".agents") },
  "gemini-cli": { project: ".agents", global: () => path.join(os.homedir(), ".agents") },
  cursor: { project: ".agents", global: () => path.join(os.homedir(), ".agents") },
  windsurf: { project: ".windsurf", global: () => path.join(os.homedir(), ".codeium", "windsurf") },
  "github-copilot": { project: ".agents", global: () => path.join(os.homedir(), ".agents") },
  cline: { project: ".agents", global: () => path.join(os.homedir(), ".agents") },
  roo: { project: ".roo", global: () => path.join(os.homedir(), ".roo") },
  opencode: { project: ".agents", global: () => path.join(os.homedir(), ".agents") },
  goose: { project: ".goose", global: () => path.join(os.homedir(), ".config", "goose") },
  amp: { project: ".agents", global: () => path.join(os.homedir(), ".agents") },
  zed: { project: ".agents", global: () => path.join(os.homedir(), ".agents") },
  continue: { project: ".continue", global: () => path.join(os.homedir(), ".continue") },
  "kiro-cli": { project: ".kiro", global: () => path.join(os.homedir(), ".kiro") },
  trae: { project: ".trae", global: () => path.join(os.homedir(), ".trae") },
  "qwen-code": { project: ".qwen", global: () => path.join(os.homedir(), ".qwen") }
};

function runSetup(flags) {
  const projectDir = flags.dir ? path.resolve(String(flags.dir)) : process.cwd();
  const isGlobal = Boolean(flags.global);
  const rawIde = flags.ide || flags.agent || "claude-code";
  const ideList =
    rawIde === "all" || rawIde === "*"
      ? Object.keys(IDE_SKILL_DIRS)
      : String(rawIde)
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);

  for (const ide of ideList) {
    const cfg = IDE_SKILL_DIRS[ide] || IDE_SKILL_DIRS["claude-code"];
    const baseDir = isGlobal ? cfg.global() : path.join(projectDir, cfg.project);
    const destSkillDir = path.join(baseDir, "skills", "oar");

    // Materialize real files if destSkillDir was a symlink or missing
    if (path.resolve(SKILL_DIR) !== path.resolve(destSkillDir)) {
      copyDirRecursive(SKILL_DIR, destSkillDir);
    }

    // Install sibling stage skills (oar-plan, oar-build, oar-review) if bundled
    const siblingSkillsSrc = path.join(SKILL_DIR, "assets", "subskills");
    if (fs.existsSync(siblingSkillsSrc)) {
      for (const name of fs.readdirSync(siblingSkillsSrc)) {
        copyDirRecursive(path.join(siblingSkillsSrc, name), path.join(baseDir, "skills", name));
      }
    }

    if (ide === "claude-code" || ide === "claude") {
      copyDirRecursive(path.join(SKILL_DIR, "assets", "commands"), path.join(baseDir, "commands"));
      copyDirRecursive(path.join(SKILL_DIR, "assets", "agents"), path.join(baseDir, "agents"));
    }
    console.log(`  - Installed OAR into ${baseDir} (${ide})`);
  }

  const oarDir = path.join(projectDir, "oar");
  fs.mkdirSync(path.join(oarDir, "baseline"), { recursive: true });
  fs.mkdirSync(path.join(oarDir, "runs"), { recursive: true });

  const templatesSrc = path.join(SKILL_DIR, "assets", "templates");
  if (fs.existsSync(templatesSrc)) {
    for (const file of fs.readdirSync(templatesSrc)) {
      const target = path.join(oarDir, file);
      if (!fs.existsSync(target) || flags.force) {
        fs.copyFileSync(path.join(templatesSrc, file), target);
      }
    }
  }

  console.log(`OAR setup complete:`);
  console.log(`  - Project workspace ready at ${oarDir}`);
  console.log(`  - Note: Restart or open a new Claude Code / IDE chat session if slash commands were just added.`);
  return 0;
}

function collectFiles(targetPath, out = []) {
  if (!fs.existsSync(targetPath)) return out;
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    if (SCANNABLE_EXTENSIONS.has(path.extname(targetPath).toLowerCase())) out.push(targetPath);
    return out;
  }
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      collectFiles(path.join(targetPath, entry.name), out);
    } else if (SCANNABLE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      out.push(path.join(targetPath, entry.name));
    }
  }
  return out;
}

function runVerifyTokens(flags) {
  const cwd = flags.dir ? path.resolve(String(flags.dir)) : process.cwd();
  const srcPaths = flags.src
    ? String(flags.src)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : ["."];
  const resolvedTokens = new Set(
    (flags.tokens ? String(flags.tokens).split(",") : [])
      .map((s) => s.trim())
      .filter(Boolean)
      .map((p) => path.resolve(cwd, p))
  );

  const files = [];
  for (const s of srcPaths) collectFiles(path.resolve(cwd, s), files);

  const violations = [];
  for (const filePath of files) {
    if (resolvedTokens.has(filePath)) continue;
    let inTokenDir = false;
    for (const allowed of resolvedTokens) {
      if (filePath.startsWith(allowed + path.sep)) {
        inTokenDir = true;
        break;
      }
    }
    if (inTokenDir) continue;

    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    let inBlockComment = false;
    lines.forEach((line, idx) => {
      let seg = line;
      if (inBlockComment) {
        const end = seg.indexOf("*/");
        if (end === -1) return;
        seg = seg.slice(end + 2);
        inBlockComment = false;
      }
      while (true) {
        const start = seg.indexOf("/*");
        if (start === -1) break;
        const end = seg.indexOf("*/", start + 2);
        if (end === -1) {
          seg = seg.slice(0, start);
          inBlockComment = true;
          break;
        }
        seg = seg.slice(0, start) + " " + seg.slice(end + 2);
      }
      seg = seg.replace(/(^|[^:])\/\/.*$/, "$1");
      if (!seg.trim()) return;

      RAW_COLOR_REGEX.lastIndex = 0;
      let match;
      while ((match = RAW_COLOR_REGEX.exec(seg)) !== null) {
        const val = match[0];
        if (val.startsWith("#") && ![3, 4, 6, 8].includes(val.length - 1)) continue;
        violations.push({
          file: path.relative(cwd, filePath).split(path.sep).join("/"),
          line: idx + 1,
          value: val
        });
      }
    });
  }

  const report =
    violations.length === 0
      ? "OAR Gate 2 [G2-RAW-COLOR]: PASS — 0 hardcoded color values found outside token files.\n"
      : [
          `OAR Gate 2 [G2-RAW-COLOR]: FAIL — ${violations.length} hardcoded color value(s) found outside token files:`,
          ...violations.map((v) => `- Gate 2 [G2-RAW-COLOR]: ${v.value} in ${v.file}:${v.line}`)
        ].join("\n") + "\n";

  if (flags.out) {
    const outPath = path.resolve(cwd, String(flags.out));
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, report, "utf8");
  }
  process.stdout.write(report);
  return violations.length === 0 ? 0 : 1;
}

function parseHex(hex) {
  const c = String(hex).trim().replace(/^#/, "");
  if (c.length === 3) {
    return [c[0] + c[0], c[1] + c[1], c[2] + c[2]].map((x) => parseInt(x, 16));
  }
  return [c.slice(0, 2), c.slice(2, 4), c.slice(4, 6)].map((x) => parseInt(x, 16));
}

function lum(hex) {
  const [r, g, b] = parseHex(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(fg, bg) {
  const l1 = lum(fg);
  const l2 = lum(bg);
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}

function runVerifyContrast(flags) {
  const pairs = [];
  if (flags.fg && flags.bg) {
    pairs.push({
      name: flags.name || "CLI pair",
      mode: flags.mode || "unspecified",
      type: flags.type || "body",
      foreground: String(flags.fg),
      background: String(flags.bg)
    });
  } else {
    const manifestPath = path.resolve(
      process.cwd(),
      flags.manifest ? String(flags.manifest) : "oar/contrast-pairs.json"
    );
    const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    pairs.push(...(parsed.pairs || []));
  }

  let failed = 0;
  const lines = [
    "# OAR Gate 3 — WCAG AA Contrast Audit",
    "",
    "| Pair | Mode | Type | Foreground | Background | Ratio | Target | Verdict |",
    "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |"
  ];
  const failures = [];
  for (const p of pairs) {
    const r = ratio(p.foreground, p.background);
    const isLargeOrUi = ["large", "ui"].includes(String(p.type || "body").toLowerCase());
    const min = isLargeOrUi ? 3.0 : 4.5;
    const rule = isLargeOrUi ? "G3-UI-LARGE-CONTRAST" : "G3-BODY-CONTRAST";
    const pass = r >= min;
    if (!pass) {
      failed++;
      failures.push(
        `- Gate 3 [${rule}]: ${p.name} (${p.mode}) measured ${r}:1 < ${min.toFixed(1)}:1 (${p.foreground} on ${p.background})`
      );
    }
    lines.push(
      `| ${p.name} | ${p.mode || "-"} | ${p.type || "body"} | \`${p.foreground}\` | \`${p.background}\` | **${r}:1** | \`>= ${min.toFixed(1)}:1\` | ${pass ? "PASS" : `FAIL (${rule})`} |`
    );
  }
  lines.push("");
  lines.push(
    failed === 0
      ? `Verdict: PASS (${pairs.length}/${pairs.length} pairs meet WCAG AA)`
      : `Verdict: FAIL (${failed} pair(s) failed WCAG AA)\n${failures.join("\n")}`
  );
  const outText = lines.join("\n") + "\n";
  if (flags.out) {
    const outPath = path.resolve(process.cwd(), String(flags.out));
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, outText, "utf8");
  }
  process.stdout.write(outText);
  return failed === 0 ? 0 : 1;
}

const [cmd = "help", ...rest] = process.argv.slice(2);
const flags = parseFlags(rest);
if (cmd === "setup") process.exitCode = runSetup(flags);
else if (cmd === "verify-tokens") process.exitCode = runVerifyTokens(flags);
else if (cmd === "verify-contrast") process.exitCode = runVerifyContrast(flags);
else {
  console.log(
    "Usage: node scripts/oar-tools.mjs <setup|verify-tokens|verify-contrast> [options]"
  );
}
