import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { contrastRatio, scanRawColors } from "../bin/oar.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");
const CLI_PATH = path.join(REPO_ROOT, "bin", "oar.js");

test("WCAG contrastRatio calculates exact standard values", () => {
  assert.equal(contrastRatio("#000000", "#FFFFFF"), 21);
  assert.equal(contrastRatio("#FFFFFF", "#FFFFFF"), 1);
  // Dark surface body text check (>= 4.5:1)
  const darkBody = contrastRatio("#F3F4F6", "#0F1115");
  assert.ok(darkBody >= 15, `Expected high contrast on dark surface, got ${darkBody}`);
});

test("scanRawColors flags hardcoded hex/rgb/hsl outside token files and ignores allowlisted token files & oar/", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "oar-tokens-"));
  try {
    fs.mkdirSync(path.join(tmp, "src", "styles"), { recursive: true });
    fs.mkdirSync(path.join(tmp, "src", "components"), { recursive: true });
    fs.mkdirSync(path.join(tmp, "oar", "runs"), { recursive: true });

    fs.writeFileSync(
      path.join(tmp, "src", "styles", "tokens.css"),
      ":root { --surface: #FFFFFF; --text: #111827; }\n"
    );
    fs.writeFileSync(
      path.join(tmp, "src", "components", "Card.tsx"),
      `export const Card = () => <div style={{ background: "#1A1A1A", color: "rgb(255, 0, 0)" }} />;`
    );
    fs.writeFileSync(
      path.join(tmp, "src", "components", "Button.tsx"),
      `/* legacy #ABCDEF\n   still in comment #123456 */\nexport const Button = () => <button className="bg-[var(--surface)]" />; // old #000`
    );
    // Artifact inside oar/ must be ignored automatically
    fs.writeFileSync(
      path.join(tmp, "oar", "runs", "report.html"),
      `<div style="color: #FF00AA">artifact</div>`
    );

    const violations = scanRawColors({
      cwd: tmp,
      srcPaths: ["src"],
      tokenPaths: ["src/styles/tokens.css"]
    });

    assert.equal(violations.length, 2);
    assert.equal(violations[0].file, "src/components/Card.tsx");
    assert.equal(violations[0].value, "#1A1A1A");
    assert.equal(violations[1].value, "rgb(255, 0, 0)");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("CLI init and install scaffold expected workspace and Claude skill files", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "oar-cli-"));
  try {
    const projectDir = path.join(tmp, "demo-app");
    fs.mkdirSync(projectDir, { recursive: true });

    execFileSync(process.execPath, [CLI_PATH, "init", "--dir", projectDir], {
      encoding: "utf8"
    });

    assert.ok(fs.existsSync(path.join(projectDir, "oar", "config.md")));
    assert.ok(fs.existsSync(path.join(projectDir, "oar", "brief.md")));
    assert.ok(fs.existsSync(path.join(projectDir, "oar", "decisions.md")));
    assert.ok(fs.existsSync(path.join(projectDir, "oar", "baseline")));
    assert.ok(fs.existsSync(path.join(projectDir, "oar", "runs")));
    assert.ok(fs.existsSync(path.join(projectDir, ".claude", "commands", "oar.md")));
    assert.ok(fs.existsSync(path.join(projectDir, ".claude", "commands", "oar", "plan.md")));
    assert.ok(fs.existsSync(path.join(projectDir, ".claude", "skills", "oar", "SKILL.md")));

  const customClaudeDir = path.join(tmp, "custom-claude");
    execFileSync(process.execPath, [CLI_PATH, "install", "--target", customClaudeDir], {
      encoding: "utf8"
    });
    const claudeDir = customClaudeDir;

    // Verify CLI still executes when invoked via a symlink (exact behavior of node_modules/.bin/oar)
    const symlinkBin = path.join(tmp, "oar-symlink");
    fs.symlinkSync(CLI_PATH, symlinkBin);
    const helpViaSymlink = execFileSync(symlinkBin, ["help"], { encoding: "utf8" });
    assert.ok(helpViaSymlink.includes("Orchestrated Agentic Review"));

    assert.ok(fs.existsSync(path.join(claudeDir, "skills", "oar", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(claudeDir, "skills", "oar", "references", "builder.md")));
    assert.ok(fs.existsSync(path.join(claudeDir, "skills", "oar", "references", "reviewer.md")));
    assert.ok(fs.existsSync(path.join(claudeDir, "skills", "oar", "references", "approver.md")));
    assert.ok(fs.existsSync(path.join(claudeDir, "commands", "oar.md")));
    assert.ok(fs.existsSync(path.join(claudeDir, "commands", "oar", "plan.md")));
    assert.ok(fs.existsSync(path.join(claudeDir, "commands", "oar", "build.md")));
    assert.ok(fs.existsSync(path.join(claudeDir, "commands", "oar", "review.md")));
    assert.ok(fs.existsSync(path.join(claudeDir, "agents", "oar-builder.md")));
    assert.ok(fs.existsSync(path.join(claudeDir, "agents", "oar-reviewer.md")));
    assert.ok(fs.existsSync(path.join(claudeDir, "agents", "oar-approver.md")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("Skill specification files include all required OAR commands, rules, and improvements", () => {
  const skillMd = fs.readFileSync(path.join(REPO_ROOT, "skills", "oar", "SKILL.md"), "utf8");
  const reviewerMd = fs.readFileSync(
    path.join(REPO_ROOT, "skills", "oar", "references", "reviewer.md"),
    "utf8"
  );
  const approverMd = fs.readFileSync(
    path.join(REPO_ROOT, "skills", "oar", "references", "approver.md"),
    "utf8"
  );

  for (const cmd of ["/oar", "/oar:plan", "/oar:build", "/oar:review"]) {
    assert.ok(skillMd.includes(cmd), `Missing command ${cmd} in SKILL.md`);
  }
  assert.ok(reviewerMd.includes("Gate 5a: Blocking Visual Rules"));
  assert.ok(reviewerMd.includes("Gate 5b: Premium Match"));
  assert.ok(reviewerMd.includes("not re-checked"));
  assert.ok(reviewerMd.includes("SAME-FAILURE TWICE"));
  assert.ok(approverMd.includes("SHIP"));
  assert.ok(approverMd.includes("RETURN TO REVIEWER"));
  assert.ok(approverMd.includes("RETURN TO BUILDER"));
  assert.ok(approverMd.includes("ESCALATE TO HUMAN"));
});

test("skills.sh bundled oar-tools.mjs setup, verify-tokens, and verify-contrast work standalone", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "oar-skills-sh-"));
  try {
    const skillTools = path.join(REPO_ROOT, "skills", "oar", "scripts", "oar-tools.mjs");
    execFileSync(process.execPath, [skillTools, "setup", "--dir", tmp], {
      encoding: "utf8"
    });

    assert.ok(fs.existsSync(path.join(tmp, ".claude", "commands", "oar.md")));
    assert.ok(fs.existsSync(path.join(tmp, ".claude", "commands", "oar", "plan.md")));
    assert.ok(fs.existsSync(path.join(tmp, ".claude", "agents", "oar-reviewer.md")));
    assert.ok(fs.existsSync(path.join(tmp, "oar", "config.md")));
    assert.ok(fs.existsSync(path.join(tmp, "oar", "contrast-pairs.json")));

    const contrastOut = execFileSync(
      process.execPath,
      [skillTools, "verify-contrast", "--manifest", path.join(tmp, "oar", "contrast-pairs.json")],
      { encoding: "utf8" }
    );
    assert.ok(contrastOut.includes("Verdict: PASS"));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("Multi-IDE install supports Claude Code, Codex, Gemini CLI, Cursor, Windsurf, Roo, Goose and replaces symlinks", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "oar-multi-ide-"));
  try {
    // Simulate a broken symlink at .claude/skills/oar (common skills.sh issue in Claude Code)
    fs.mkdirSync(path.join(tmp, ".claude", "skills"), { recursive: true });
    fs.symlinkSync(
      path.join(tmp, ".agents", "skills", "oar"),
      path.join(tmp, ".claude", "skills", "oar")
    );

    execFileSync(
      process.execPath,
      [
        CLI_PATH,
        "install",
        "--dir",
        tmp,
        "--ide",
        "claude-code,codex,gemini-cli,cursor,windsurf,roo,goose"
      ],
      { encoding: "utf8" }
    );

    // Symlink replaced with real directory + all 4 stage skills installed
    assert.equal(fs.lstatSync(path.join(tmp, ".claude", "skills", "oar")).isSymbolicLink(), false);
    assert.ok(fs.existsSync(path.join(tmp, ".claude", "skills", "oar", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(tmp, ".claude", "skills", "oar-plan", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(tmp, ".claude", "skills", "oar-build", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(tmp, ".claude", "skills", "oar-review", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(tmp, ".claude", "commands", "oar", "plan.md")));

    // Codex / Gemini CLI / Cursor (.agents/skills/)
    assert.ok(fs.existsSync(path.join(tmp, ".agents", "skills", "oar", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(tmp, ".agents", "skills", "oar-plan", "SKILL.md")));

    // Windsurf, Roo, Goose
    assert.ok(fs.existsSync(path.join(tmp, ".windsurf", "skills", "oar", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(tmp, ".roo", "skills", "oar", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(tmp, ".goose", "skills", "oar", "SKILL.md")));

    const idesOut = execFileSync(process.execPath, [CLI_PATH, "list-ides"], { encoding: "utf8" });
    assert.ok(idesOut.includes("claude-code"));
    assert.ok(idesOut.includes("gemini-cli"));
    assert.ok(idesOut.includes("codex"));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
