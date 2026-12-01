#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PACKAGE_ROOT = path.resolve(__dirname, "..");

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
  "oar"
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

function printHelp() {
  console.log(`OAR — Orchestrated Agentic Review (Plan · Build · Review · Approve)

Usage:
  oar <command> [options]

Commands:
  install [--global | --target <dir>]   Install OAR skill, slash commands (/oar, /oar:plan, /oar:build, /oar:review), and isolated subagents into Claude Code
  init [--dir <project-dir>] [--force]  Scaffold oar/ workspace (config.md, brief.md, decisions.md, baseline/, runs/)
  verify-tokens [options]               Gate 2 automated audit: detect hardcoded hex/rgb/hsl colors outside token files
  verify-contrast [options]             Gate 3 automated audit: calculate exact WCAG AA contrast ratios (4.5:1 body, 3.0:1 large/UI)
  doctor [--dir <project-dir>]          Validate oar/config.md, oar/brief.md, and OAR skill installation status
  help                                  Show this help message

Options for verify-tokens:
  --src <paths>       Comma-separated source directories/files to scan (default: ".")
  --tokens <paths>    Comma-separated token file paths to allowlist (e.g., "src/styles/tokens.css,tailwind.config.ts")
  --out <file>        Write report to file (e.g., "oar/runs/2026-11-30/grep-cycle-1.txt")

Options for verify-contrast:
  --fg <hex> --bg <hex> [--type body|large|ui]   Measure a single foreground/background pair
  --manifest <json-file>                         Measure all light/dark pairs in a JSON manifest
  --out <file>                                   Write markdown contrast report to file
`);
}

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
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function copySkillBundle(baseClaudeDir) {
  const skillsDest = path.join(baseClaudeDir, "skills", "oar");
  const commandsDest = path.join(baseClaudeDir, "commands");
  const agentsDest = path.join(baseClaudeDir, "agents");

  copyDirRecursive(path.join(PACKAGE_ROOT, "skills", "oar"), skillsDest);
  copyDirRecursive(path.join(PACKAGE_ROOT, "commands"), commandsDest);
  copyDirRecursive(path.join(PACKAGE_ROOT, "agents"), agentsDest);

  return { skillsDest, commandsDest, agentsDest };
}

function runInstall(flags) {
  const isGlobal = Boolean(flags.global);
  const baseClaudeDir = flags.target
    ? path.resolve(String(flags.target))
    : isGlobal
      ? path.join(os.homedir(), ".claude")
      : path.resolve(process.cwd(), ".claude");

  const { skillsDest } = copySkillBundle(baseClaudeDir);

  console.log(`OAR installed successfully into ${baseClaudeDir}`);
  console.log(`  - Skill:     ${skillsDest}/SKILL.md`);
  console.log(`  - Commands:  /oar, /oar:plan, /oar:build, /oar:review`);
  console.log(`  - Subagents: oar-builder, oar-reviewer, oar-approver`);
  return 0;
}

function writeIfMissingOrForced(src, dest, force) {
  if (fs.existsSync(dest) && !force) {
    return "skipped (already exists)";
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  return "created";
}

function runInit(flags) {
  const rootDir = flags.dir ? path.resolve(String(flags.dir)) : process.cwd();
  const oarDir = path.join(rootDir, "oar");
  const force = Boolean(flags.force);
  const templateDir = path.join(PACKAGE_ROOT, "templates", "oar");

  fs.mkdirSync(path.join(oarDir, "baseline"), { recursive: true });
  fs.mkdirSync(path.join(oarDir, "runs"), { recursive: true });

  const files = ["config.md", "brief.md", "decisions.md", "contrast-pairs.json"];
  const results = [];
  for (const name of files) {
    const status = writeIfMissingOrForced(
      path.join(templateDir, name),
      path.join(oarDir, name),
      force
    );
    results.push(`  - oar/${name}: ${status}`);
  }

  const gitkeepBaseline = path.join(oarDir, "baseline", ".gitkeep");
  if (!fs.existsSync(gitkeepBaseline)) {
    fs.writeFileSync(gitkeepBaseline, "");
  }

  console.log(`OAR workspace initialized at ${oarDir}`);
  for (const line of results) console.log(line);
  console.log(`  - oar/baseline/: ready`);
  console.log(`  - oar/runs/: ready`);

  if (!flags["no-claude"]) {
    const projectClaudeDir = path.join(rootDir, ".claude");
    copySkillBundle(projectClaudeDir);
    console.log(`  - .claude/: installed skill, /oar* commands, and isolated subagents`);
  }
  return 0;
}

function collectFiles(targetPath, out = []) {
  if (!fs.existsSync(targetPath)) return out;
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    if (SCANNABLE_EXTENSIONS.has(path.extname(targetPath).toLowerCase())) {
      out.push(targetPath);
    }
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

export function scanRawColors({ cwd = process.cwd(), srcPaths = ["."], tokenPaths = [] }) {
  const resolvedTokens = new Set(
    tokenPaths
      .filter(Boolean)
      .map((p) => path.resolve(cwd, p))
  );

  const files = [];
  for (const src of srcPaths) {
    collectFiles(path.resolve(cwd, src), files);
  }

  const violations = [];
  for (const filePath of files) {
    if (resolvedTokens.has(filePath)) continue;
    // Also support directory prefix allowlisting if a token directory was supplied
    let isInsideTokenDir = false;
    for (const allowed of resolvedTokens) {
      if (filePath.startsWith(allowed + path.sep)) {
        isInsideTokenDir = true;
        break;
      }
    }
    if (isInsideTokenDir) continue;

    const content = fs.readFileSync(filePath, "utf8");
    const lines = content.split(/\r?\n/);
    let inBlockComment = false;
    lines.forEach((line, idx) => {
      let scanSegment = line;
      if (inBlockComment) {
        const endIdx = scanSegment.indexOf("*/");
        if (endIdx === -1) return;
        scanSegment = scanSegment.slice(endIdx + 2);
        inBlockComment = false;
      }
      // Strip inline /* ... */ comments and track multi-line /* start
      while (true) {
        const startIdx = scanSegment.indexOf("/*");
        if (startIdx === -1) break;
        const endIdx = scanSegment.indexOf("*/", startIdx + 2);
        if (endIdx === -1) {
          scanSegment = scanSegment.slice(0, startIdx);
          inBlockComment = true;
          break;
        }
        scanSegment = scanSegment.slice(0, startIdx) + " " + scanSegment.slice(endIdx + 2);
      }
      // Strip single-line // comments (ignoring http:// or https://)
      scanSegment = scanSegment.replace(/(^|[^:])\/\/.*$/, "$1");

      const trimmed = scanSegment.trim();
      if (!trimmed) return;

      RAW_COLOR_REGEX.lastIndex = 0;
      let match;
      while ((match = RAW_COLOR_REGEX.exec(scanSegment)) !== null) {
        const value = match[0];
        // Skip URL anchor fragments like href="#section" when not valid 3/4/6/8 hex color
        if (value.startsWith("#")) {
          const hexLen = value.length - 1;
          if (![3, 4, 6, 8].includes(hexLen)) continue;
        }
        violations.push({
          file: path.relative(cwd, filePath).split(path.sep).join("/"),
          line: idx + 1,
          value,
          snippet: trimmed
        });
      }
    });
  }

  return violations;
}

function runVerifyTokens(flags) {
  const cwd = flags.dir ? path.resolve(String(flags.dir)) : process.cwd();
  const srcPaths = flags.src
    ? String(flags.src)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : ["."];
  const tokenPaths = flags.tokens
    ? String(flags.tokens)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const violations = scanRawColors({ cwd, srcPaths, tokenPaths });
  const lines = [];
  if (violations.length === 0) {
    lines.push("OAR Gate 2 [G2-RAW-COLOR]: PASS — 0 hardcoded color values found outside token files.");
  } else {
    lines.push(
      `OAR Gate 2 [G2-RAW-COLOR]: FAIL — ${violations.length} hardcoded color value(s) found outside token files:`
    );
    for (const v of violations) {
      lines.push(`- Gate 2 [G2-RAW-COLOR]: ${v.value} in ${v.file}:${v.line}`);
    }
  }

  const report = lines.join("\n") + "\n";
  if (flags.out) {
    const outPath = path.resolve(cwd, String(flags.out));
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, report, "utf8");
  }
  process.stdout.write(report);
  return violations.length === 0 ? 0 : 1;
}

export function parseHexColor(input) {
  const clean = String(input).trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]+$/.test(clean)) {
    throw new Error(`Invalid hex color: "${input}"`);
  }
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16)
    };
  }
  if (clean.length === 6 || clean.length === 8) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16)
    };
  }
  throw new Error(`Unsupported hex color length: "${input}"`);
}

function channelToLinear(channel8Bit) {
  const srgb = channel8Bit / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

export function relativeLuminance({ r, g, b }) {
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

export function contrastRatio(fgHex, bgHex) {
  const l1 = relativeLuminance(parseHexColor(fgHex));
  const l2 = relativeLuminance(parseHexColor(bgHex));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

function thresholdForType(type = "body") {
  const normalized = String(type).toLowerCase();
  if (normalized === "large" || normalized === "ui") {
    return { min: 3.0, ruleId: "G3-UI-LARGE-CONTRAST" };
  }
  return { min: 4.5, ruleId: "G3-BODY-CONTRAST" };
}

function runVerifyContrast(flags) {
  const pairs = [];
  if (flags.fg && flags.bg) {
    pairs.push({
      name: flags.name ? String(flags.name) : "CLI pair",
      mode: flags.mode ? String(flags.mode) : "unspecified",
      type: flags.type ? String(flags.type) : "body",
      foreground: String(flags.fg),
      background: String(flags.bg)
    });
  } else if (flags.manifest) {
    const manifestPath = path.resolve(process.cwd(), String(flags.manifest));
    const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    if (!Array.isArray(parsed.pairs)) {
      throw new Error(`Manifest ${manifestPath} must contain a "pairs" array.`);
    }
    pairs.push(...parsed.pairs);
  } else {
    const defaultManifest = path.resolve(process.cwd(), "oar", "contrast-pairs.json");
    if (fs.existsSync(defaultManifest)) {
      const parsed = JSON.parse(fs.readFileSync(defaultManifest, "utf8"));
      pairs.push(...(parsed.pairs || []));
    } else {
      console.error("Provide --fg <hex> --bg <hex> or --manifest <json-file>.");
      return 2;
    }
  }

  let failed = 0;
  const rows = [
    "# OAR Gate 3 — WCAG AA Contrast Audit",
    "",
    "| Pair | Mode | Type | Foreground | Background | Ratio | Target | Verdict |",
    "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |"
  ];
  const failureLines = [];

  for (const p of pairs) {
    const ratio = contrastRatio(p.foreground, p.background);
    const { min, ruleId } = thresholdForType(p.type);
    const pass = ratio >= min;
    if (!pass) {
      failed++;
      failureLines.push(
        `- Gate 3 [${ruleId}]: ${p.name} (${p.mode}) measured ${ratio}:1 < ${min.toFixed(1)}:1 (${p.foreground} on ${p.background})`
      );
    }
    rows.push(
      `| ${p.name} | ${p.mode || "-"} | ${p.type || "body"} | \`${p.foreground}\` | \`${p.background}\` | **${ratio}:1** | \`>= ${min.toFixed(1)}:1\` | ${pass ? "PASS" : `FAIL (${ruleId})`} |`
    );
  }

  rows.push("");
  if (failed === 0) {
    rows.push(`Verdict: PASS (${pairs.length}/${pairs.length} pairs meet WCAG AA)`);
  } else {
    rows.push(`Verdict: FAIL (${failed} pair(s) failed WCAG AA)`);
    rows.push(...failureLines);
  }

  const output = rows.join("\n") + "\n";
  if (flags.out) {
    const outPath = path.resolve(process.cwd(), String(flags.out));
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, output, "utf8");
  }
  process.stdout.write(output);
  return failed === 0 ? 0 : 1;
}

function runDoctor(flags) {
  const rootDir = flags.dir ? path.resolve(String(flags.dir)) : process.cwd();
  const configPath = path.join(rootDir, "oar", "config.md");
  const briefPath = path.join(rootDir, "oar", "brief.md");
  const decisionsPath = path.join(rootDir, "oar", "decisions.md");

  let issues = 0;
  console.log(`OAR Doctor — inspecting ${rootDir}`);

  for (const [label, p] of [
    ["oar/config.md", configPath],
    ["oar/brief.md", briefPath],
    ["oar/decisions.md", decisionsPath]
  ]) {
    if (!fs.existsSync(p)) {
      console.log(`  [MISSING] ${label} (run 'npx oar init' or '/oar:plan')`);
      issues++;
    } else {
      const content = fs.readFileSync(p, "utf8");
      if (label === "oar/config.md" && content.includes("UNCONFIGURED")) {
        console.log(`  [WARN]    ${label} contains UNCONFIGURED fields — Approver will block SHIP until configured`);
        issues++;
      } else {
        console.log(`  [OK]      ${label}`);
      }
    }
  }

  return issues === 0 ? 0 : 1;
}

async function main() {
  const [command = "help", ...rest] = process.argv.slice(2);
  const flags = parseFlags(rest);

  try {
    switch (command) {
      case "install":
        process.exitCode = runInstall(flags);
        break;
      case "init":
        process.exitCode = runInit(flags);
        break;
      case "verify-tokens":
        process.exitCode = runVerifyTokens(flags);
        break;
      case "verify-contrast":
        process.exitCode = runVerifyContrast(flags);
        break;
      case "doctor":
        process.exitCode = runDoctor(flags);
        break;
      case "help":
      case "--help":
      case "-h":
        printHelp();
        process.exitCode = 0;
        break;
      default:
        console.error(`Unknown command: "${command}"\n`);
        printHelp();
        process.exitCode = 1;
    }
  } catch (err) {
    console.error(`OAR Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  }
}

function isExecutedDirectly() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(__filename);
  } catch {
    return path.resolve(process.argv[1]) === __filename;
  }
}

if (isExecutedDirectly()) {
  main();
}
