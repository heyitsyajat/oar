<div align="center">

# OAR

### **Orchestrated Agentic Review** — `Plan` → `Build` → `Review` → `Approve`

**Stop coding agents from breaking working UI while making changes.**  
A zero-regression Claude Code skill & CLI that separates **Planner**, **Builder**, **Blind Reviewer**, and **Approver** into isolated subagents with strict design-token discipline, measured WCAG AA accessibility, baseline visual diffing, and deterministic loop control.

<br />

[![License: MIT](https://img.shields.io/badge/License-MIT-111827?style=flat-square&labelColor=2563EB&color=111827)](LICENSE)
[![Node.js >= 18](https://img.shields.io/badge/Node.js-%3E%3D18.0-111827?style=flat-square&logo=node.js&logoColor=white)](package.json)
[![skills.sh Compatible](https://img.shields.io/badge/skills.sh-heyitsyajat%2Foar-111827?style=flat-square&labelColor=10B981)](https://skills.sh)
[![npm package](https://img.shields.io/badge/npm-oar--skill-111827?style=flat-square&logo=npm&logoColor=white)](package.json)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-111827?style=flat-square)](package.json)

<br />

[**Why OAR?**](#-the-problem-oar-solves) · [**Installation**](#-installation) · [**Quickstart**](#-quickstart) · [**Slash Commands**](#-slash-commands) · [**Pipeline Architecture**](#-pipeline-architecture) · [**The 7 Quality Gates**](#-the-7-reviewer-quality-gates) · [**CLI Reference**](#-cli-verification-tools)

</div>

---

## 🎯 The Problem OAR Solves

Ask a standard coding agent to *"update the card styling and add dark mode polish"*, and you routinely get:

- **Silent regressions:** Previously working layouts, routes, or states get broken along the way.
- **Token drift:** Raw `#1A1A1A` hex codes and magic `15px` spacing values scattered across components.
- **Self-grading bias:** The same agent context that wrote the bug convinces itself the code "looks great!"
- **Half-finished states:** Pressed, focused, disabled, loading, and empty states left unstyled or unreadable in dark mode.

**OAR fixes this structurally.** Before a single line of app code is touched, OAR locks down a brief and captures baseline screenshots. An isolated **Builder** makes minimal token-driven edits, a **Blind Reviewer** (with zero access to the Builder's excuses) audits the diff and screenshots against **7 strict gates**, and a final **Approver** verifies evidence completeness and original intent before anything ships to you.

---

## ✨ Key Capabilities

| Capability | How OAR Enforces It |
| :--- | :--- |
| **Subagent Context Isolation** | **Builder**, **Reviewer**, and **Approver** run in separate contexts. Reviewer sees *only* `brief.md`, `config.md`, `git diff`, and before/after screenshots—never Builder reasoning. |
| **Baseline Snapshot & Rollback** | Captures `oar/baseline/` screenshots before Cycle 1. Any regression triggers an immediate rollback & top-priority `G1-REGRESSION` reject. |
| **100% Design Token Discipline** | Built-in `oar verify-tokens` scanner rejects any raw hex, `rgb()`, `hsl()`, or `oklch()` outside allowlisted token files (`Gate 2`). |
| **Measured WCAG AA Contrast** | Built-in `oar verify-contrast` calculates exact luminance ratios (`>= 4.5:1` body text, `>= 3.0:1` large text & UI controls) across light and dark modes (`Gate 3`). |
| **Questions Only in Planning** | Clarifying questions happen *exclusively* during `/oar:plan`. Post-plan assumptions are tagged `ASSUMPTION:`, while subjective brand calls escalate cleanly. |
| **Smart Loop & 2-Strike Escalation** | Capped at **3 Build–Review cycles**. If the exact same Gate + Rule ID fails twice in a row, OAR halts early instead of burning tokens on Cycle 3. |
| **Tiered Verification** | Cycle 1 audits every screen in scope; Cycles 2–3 re-audit only modified & touched baseline screens, explicitly logging `"not re-checked"` screens. |
| **Persistent Institutional Memory** | `oar/decisions.md` records settled design tokens and Approver verdicts across runs so agents never re-decide your palette. |

---

## 📦 Installation

Install OAR using **skills.sh** or **npm** (`oar-skill`) into **Claude Code, OpenAI Codex, Gemini CLI, Cursor, Windsurf, GitHub Copilot, Cline, Roo Code, OpenCode, Goose, Amp, Zed, Kiro, Trae, Continue**, and 60+ Agent Skills-compatible IDEs.

### Option 1: Install via `skills.sh` (Select Your IDE / Agent)

#### Interactive Picker (Choose IDE & Scope in Terminal)
```bash
npx skills add heyitsyajat/oar
```

#### Direct Per-IDE Commands (`--copy` ensures real files so IDEs always detect the skill)

| IDE / Coding Agent | Project Install Command | Global Install Command |
| :--- | :--- | :--- |
| **Claude Code** | `npx skills add heyitsyajat/oar -a claude-code --copy -y` | `npx skills add heyitsyajat/oar -a claude-code -g --copy -y` |
| **OpenAI Codex** | `npx skills add heyitsyajat/oar -a codex --copy -y` | `npx skills add heyitsyajat/oar -a codex -g --copy -y` |
| **Gemini CLI** | `npx skills add heyitsyajat/oar -a gemini-cli --copy -y` | `npx skills add heyitsyajat/oar -a gemini-cli -g --copy -y` |
| **Cursor** | `npx skills add heyitsyajat/oar -a cursor --copy -y` | `npx skills add heyitsyajat/oar -a cursor -g --copy -y` |
| **Windsurf** | `npx skills add heyitsyajat/oar -a windsurf --copy -y` | `npx skills add heyitsyajat/oar -a windsurf -g --copy -y` |
| **GitHub Copilot** | `npx skills add heyitsyajat/oar -a github-copilot --copy -y` | `npx skills add heyitsyajat/oar -a github-copilot -g --copy -y` |
| **Cline** | `npx skills add heyitsyajat/oar -a cline --copy -y` | `npx skills add heyitsyajat/oar -a cline -g --copy -y` |
| **Roo Code** | `npx skills add heyitsyajat/oar -a roo --copy -y` | `npx skills add heyitsyajat/oar -a roo -g --copy -y` |
| **OpenCode** | `npx skills add heyitsyajat/oar -a opencode --copy -y` | `npx skills add heyitsyajat/oar -a opencode -g --copy -y` |
| **Goose** | `npx skills add heyitsyajat/oar -a goose --copy -y` | `npx skills add heyitsyajat/oar -a goose -g --copy -y` |
| **Amp / Zed / Warp / Replit** | `npx skills add heyitsyajat/oar -a amp zed warp replit --copy -y` | `npx skills add heyitsyajat/oar -a amp zed warp replit -g --copy -y` |
| **Kiro / Trae / Qwen / Continue** | `npx skills add heyitsyajat/oar -a kiro-cli trae qwen-code continue --copy -y` | `npx skills add heyitsyajat/oar -a kiro-cli trae qwen-code continue -g --copy -y` |
| **All Detected IDEs at Once** | `npx skills add heyitsyajat/oar --all --copy` | `npx skills add heyitsyajat/oar --all -g --copy` |

**Wire `/oar`, `/oar:plan`, `/oar:build`, `/oar:review` + `./oar/` workspace after `skills.sh` install:**
```bash
# For project-level Claude Code install:
node ./.claude/skills/oar/scripts/oar-tools.mjs setup --ide claude-code

# Or for global Claude Code install (~/.claude):
node ~/.claude/skills/oar/scripts/oar-tools.mjs setup --ide claude-code --global
```

---

### Option 2: Install via `npm` (`oar-skill`) with `--ide` Selection

```bash
# Install into Claude Code + scaffold ./oar/ workspace (default)
npx oar-skill init --ide claude-code

# Install into multiple IDEs at once (Claude Code + Codex + Gemini CLI + Cursor)
npx oar-skill install --ide claude-code,codex,gemini-cli,cursor

# Install globally across ALL supported IDEs
npm install -g oar-skill
oar install --ide all --global

# List all 21 built-in IDE targets
npx oar-skill list-ides
```

<details>
<summary><strong>Option 3: Manual Git Clone</strong></summary>

```bash
git clone https://github.com/heyitsyajat/oar.git
node ./oar/bin/oar.js install --ide claude-code --global
```
</details>

---

### 🩺 Troubleshooting: "Skill isn't showing up in Claude Code after installation"

If `/oar` or `/oar:plan` does not appear immediately in Claude Code's `/` autocomplete menu, check these 4 common causes:

1. **Symlinks skipped by Claude Code's file watcher (`#1 most common cause`):**
   - By default, `npx skills add heyitsyajat/oar -y` installs into `.agents/skills/oar` and creates a **symlink** inside `.claude/skills/oar`. Several versions of Claude Code ignore symlinked skill directories.
   - **Fix:** Always pass `--copy` (`npx skills add heyitsyajat/oar -a claude-code --copy -y`) OR run `node ./.claude/skills/oar/scripts/oar-tools.mjs setup` (which replaces symlinks with real files automatically).
2. **`/oar:plan` vs `/oar-plan` colon commands:**
   - Installing *only* a `SKILL.md` registers `/oar` (plus `/oar-plan`, `/oar-build`, `/oar-review` when all 4 skills in this repo are installed). Colon-namespaced commands (`/oar:plan`, `/oar:build`, `/oar:review`) live in `.claude/commands/oar/*.md`, which are wired automatically when you run:
     ```bash
     node ./.claude/skills/oar/scripts/oar-tools.mjs setup
     # or: npx oar-skill init
     ```
   - You can also invoke stages directly as arguments anywhere: `/oar plan <request>`, `/oar build`, `/oar review`.
3. **Reload Claude Code session:**
   - Claude Code indexes `.claude/skills/` and `.claude/commands/` at session startup. Type `/exit` and run `claude` again (or reload your VS Code / Cursor window) after installing.
4. **Installed in a parent/different folder than where `claude` was launched:**
   - Project skills only appear when `claude` is started in that exact project root. Install with `-g` (`--global`) if you want `/oar` available in every folder on your machine, or run `npx oar-skill doctor` to verify paths.

---

## 🚀 Quickstart

### 1. Initialize OAR in your project

```bash
npx oar init
```

This creates the `oar/` workspace (automatically allowlisted by Gate 1 so OAR reports never trigger out-of-scope file rejections):

```text
oar/
├── config.md            # Exact dev, test, lint, build, screenshot & token commands
├── brief.md             # Task goal, scope, protected brand rules & Definition of Done
├── decisions.md         # Persistent token registry & Approver audit trail
├── contrast-pairs.json  # Light & dark foreground/background token pairs for WCAG checks
├── baseline/            # Pre-build screenshots for zero-regression comparison
└── runs/                # Per-date cycle logs, grep scans, contrast tables & screenshots
```

### 2. Run the full pipeline in Claude Code

Open Claude Code in your repository and run:

```text
/oar Refine the dashboard Card and Button components for a cleaner minimal hierarchy in light and dark mode without changing brand blue.
```

Or drive each stage step-by-step:

```text
/oar:plan Refine the dashboard Card and Button components in light and dark mode
/oar:build
/oar:review
```

---

## 💬 How OAR Looks in Your IDE Chat

OAR enforces a **strict, scannable display format**:
- Fixed stage headers (`PLAN`, `BUILD`, `REVIEW`, `APPROVER`) with **zero decorative separator clutter**.
- Verdict or status **always on the first line**.
- Explicit `Cycle N of 3` counter on every `BUILD` and `REVIEW`.
- Concise chat summaries—verbose logs, grep reports, and full token maps live in `oar/runs/<YYYY-MM-DD>/` and are linked cleanly.

```text
PLAN
Status: Ready (2 assumptions marked)
Brief: oar/brief.md — Goal, scope, out-of-scope, references, verification, definition of done.
Config: oar/config.md confirmed.
Assumptions:
- ASSUMPTION: Dark mode uses elevation surface tokens in src/styles/tokens.css.
- ASSUMPTION: Primary brand token --color-brand-primary remains unchanged.

BUILD
Cycle 1 of 3 — Status: Submitted for review
Changed: 4 files (src/styles/tokens.css, src/components/Card.tsx, src/components/Button.tsx, src/screens/Dashboard.tsx)
Artifacts: Light & dark screenshots, grep report, and logs in oar/runs/2026-11-30/build-cycle-1.md

REVIEW
Cycle 1 of 3 — Verdict: REJECTED
- Gate 2 [G2-RAW-COLOR]: Hardcoded #1A1A1A in src/components/Card.tsx:14 — replace with semantic token.
- Gate 4 [G4-INTERACTIVE-STATES]: Button pressed state unstyled in src/components/Button.tsx:31 — define active/pressed token state.
Report: oar/runs/2026-11-30/review-cycle-1.md

BUILD
Cycle 2 of 3 — Status: Submitted for review (addressed 2 items)
Changed: 2 files (src/components/Card.tsx, src/components/Button.tsx)
Artifacts: Updated screenshots & verification logs in oar/runs/2026-11-30/build-cycle-2.md

REVIEW
Cycle 2 of 3 — Verdict: APPROVED
Gates 1 to 7: pass (Gate 5b: no reference, skipped)
Report: oar/runs/2026-11-30/review-cycle-2.md

APPROVER
Decision: SHIP
Reason: Matches brief intent; all mandatory gates passed with complete visual and automated evidence.
Files changed: src/styles/tokens.css, src/components/Card.tsx, src/components/Button.tsx, src/screens/Dashboard.tsx
Audit log: oar/decisions.md
```

---

## ⌨️ Slash Commands

| Command | Stage | Description |
| :--- | :--- | :--- |
| `/oar <prompt>` | **All (`PLAN` → `BUILD` → `REVIEW` → `APPROVER`)** | Runs the complete orchestrated pipeline end-to-end with automatic review/rebuild cycles up to 3 rounds. |
| `/oar:plan <prompt>` | **`PLAN` only** | Inspects existing theme/screens, configures `oar/config.md`, asks **all** clarifying questions, marks `ASSUMPTION:` defaults, and writes `oar/brief.md`. |
| `/oar:build` | **`BUILD` only** | Runs the isolated `oar-builder` subagent: captures baseline snapshots, makes minimal token-only changes, verifies tests/contrast/tokens, and captures light & dark screenshots. |
| `/oar:review` | **`REVIEW` (+ optional `--with-approver`)** | Runs the blind `oar-reviewer` subagent across Gates 1–7 against the diff and screenshots without Builder bias. |

---

## 🏗️ Pipeline Architecture

```mermaid
flowchart TD
    U([User Prompt]) --> P["PLAN (/oar:plan)<br/>• Inspect theme & screens<br/>• Create/confirm oar/config.md<br/>• Ask ALL clarifying questions<br/>• Lock oar/brief.md"]
    P --> B["BUILD — Cycle N of 3 (oar-builder)<br/>• Save oar/baseline/ snapshots<br/>• Smallest token-only edits<br/>• Light + Dark parity & full states<br/>• Run tests, lint, build, grep & contrast"]
    B --> R["BLIND REVIEW — Cycle N of 3 (oar-reviewer)<br/>• Context: brief + config + diff + screenshots ONLY<br/>• Zero Builder reasoning visible<br/>• Audits Gates 1–7 (5a blocking, 5b advisory)"]
    R -->|Verdict: REJECTED<br/>Same Rule ID 2x in a row OR N = 3| H(["ESCALATE TO HUMAN<br/>Brief + reports + 1-line diagnosis"])
    R -->|Verdict: REJECTED<br/>N < 3 & non-repeating| B
    R -->|Verdict: APPROVED| A["APPROVER (oar-approver)<br/>• Verify physical evidence exists<br/>• Check original brief intent<br/>• Check unresolved OPEN QUESTIONS"]
    A -->|SHIP| S(["Deliver Output + Log to oar/decisions.md"])
    A -->|RETURN TO REVIEWER<br/>No cycle increment| R
    A -->|RETURN TO BUILDER<br/>Increments cycle N+1| B
    A -->|ESCALATE TO HUMAN| H
```

### Subagent Context Firewall

| Subagent | Allowed Context | Explicitly Excluded |
| :--- | :--- | :--- |
| **`oar-builder`** | `oar/brief.md`, `oar/config.md`, `oar/decisions.md`, `oar/baseline/`, verbatim Reviewer rejection items | Unscoped app modules |
| **`oar-reviewer`** | `oar/brief.md`, `oar/config.md`, `git diff`, `oar/baseline/`, `oar/runs/<date>/screenshots/` | **Builder's chat messages, explanations, and reasoning** |
| **`oar-approver`** | `oar/brief.md`, `oar/config.md`, `review-cycle-<N>.md`, evidence manifest & artifacts | Line-by-line code bias; cannot override a Reviewer `REJECTED` |

### Loop Counter Rules

1. **One cycle = `1 BUILD` + `1 REVIEW`.** The cycle counter increments **only** when `BUILD` starts (`Cycle 1 of 3` → `Cycle 2 of 3` → `Cycle 3 of 3`).
2. **`RETURN TO REVIEWER`** re-runs `REVIEW` on the same build and **does not** increment the cycle counter.
3. **`RETURN TO BUILDER`** starts a new build cycle (`N + 1`), or escalates if Cycle 3 already ran.
4. **Same-Failure 2-Strike Escalation:** If the exact same `[Gate] [Rule ID]` fails in two consecutive cycles, OAR stops immediately and escalates with `oar/brief.md`, both review reports, and a one-line diagnosis of the misunderstanding.

---

## 🛡️ The 7 Reviewer Quality Gates

One failed mandatory gate means automatic `Verdict: REJECTED`.

| Gate | Type | What It Checks | Key Rule IDs |
| :--- | :--- | :--- | :--- |
| **Gate 1: Scope & Safety** | **Mandatory** | Zero baseline regressions (`oar/baseline/`), diff touches only in-scope files (`oar/**` allowlisted), zero logic/API/routing changes, zero unapproved deps or secrets/debug logs. | `G1-REGRESSION`, `G1-OUT-OF-SCOPE-FILE`, `G1-LOGIC-MUTATION`, `G1-UNAPPROVED-DEP`, `G1-SECRETS-DEBUG` |
| **Gate 2: Token Discipline** | **Mandatory** | Zero raw `#hex`, `rgb()`, `hsl()`, `oklch()` outside token files; no scale bypasses; no undefined tokens; every token has **light + dark** values. | `G2-RAW-COLOR`, `G2-BYPASS-SCALE`, `G2-UNDEFINED-TOKEN`, `G2-MISSING-MODE-PAIR` |
| **Gate 3: Accessibility** | **Mandatory** *(Tiered)* | Measured WCAG AA contrast (`>= 4.5:1` body text, `>= 3.0:1` large text & UI controls), never color-only meaning, `>= 44×44` touch targets. | `G3-BODY-CONTRAST`, `G3-UI-LARGE-CONTRAST`, `G3-COLOR-ONLY-MEANING`, `G3-TOUCH-TARGET` |
| **Gate 4: State Completeness** | **Mandatory** | `default`, `pressed`, `focused`, `disabled`, and `error` styled on interactive components; `loading` and `empty` styled on data views. | `G4-INTERACTIVE-STATES`, `G4-DATA-STATES`, `G4-UNSTYLED-FALLBACK` |
| **Gate 5a: Blocking Visual Rules** | **Mandatory** | Max 1 primary + 1 accent + neutral scale; consistent spacing scale (no `14px` beside `15px`); uniform radii/borders/shadows; no unrequested gradients/glows; designed dark elevation; zero clipping at min/max viewports. | `G5A-PALETTE-BLOAT`, `G5A-SPACING-DRIFT`, `G5A-COMPONENT-UNIFORMITY`, `G5A-UNREQUESTED-DECORATION`, `G5A-DARK-MODE-INVERSION`, `G5A-VIEWPORT-OVERFLOW` |
| **Gate 5b: Premium Match** | **Advisory** *(Non-blocking)* | Compares hierarchy, spacing rhythm, color weight, and accent contrast against reference images in `oar/brief.md` (or logs `"no reference, skipped"`). Passed to next cycle without causing `REJECTED` alone. | Advisory notes |
| **Gate 6: Verification Evidence** | **Mandatory** *(Tiered)* | Light & dark screenshots attached, passing test/lint/build logs per `oar/config.md`, and 0-match grep report attached. | `G6-MISSING-SCREENSHOTS`, `G6-BUILD-LINT-TEST-FAIL`, `G6-MISSING-GREP-REPORT` |
| **Gate 7: Brief Consistency** | **Mandatory** | Matches target mood, preserves protected brand elements, and has zero unapproved brief deviations. | `G7-MOOD-MISMATCH`, `G7-BRAND-VIOLATION`, `G7-UNAPPROVED-DEVIATION` |

---

## 🔧 CLI Verification Tools

`oar-skill` ships with zero-dependency CLI utilities used directly by the **Builder** and **Reviewer** subagents (and usable in your own CI pipelines):

```bash
# Scan source files for raw hex/rgb/hsl/oklch values outside allowlisted token files (Gate 2)
npx oar verify-tokens \
  --src src/components,src/screens \
  --tokens src/styles/tokens.css \
  --out oar/runs/2026-11-30/grep-cycle-1.txt

# Measure WCAG AA contrast ratios for a single pair (Gate 3)
npx oar verify-contrast --fg "#F3F4F6" --bg "#0F1115" --type body

# Measure an entire light/dark token pair manifest and save Markdown table (Gate 3)
npx oar verify-contrast \
  --manifest oar/contrast-pairs.json \
  --out oar/runs/2026-11-30/contrast-cycle-1.md

# Check workspace readiness & confirm oar/config.md has no UNCONFIGURED fields
npx oar doctor
```

---

## 🗂️ Repository Layout

```text
oar/
├── skills/oar/
│   ├── SKILL.md                       # Complete OAR workflow & skills.sh entry point
│   ├── scripts/oar-tools.mjs          # Self-contained CLI bundled inside the skill
│   ├── assets/                        # Embedded commands, subagents & templates for skills.sh
│   └── references/
│       ├── builder.md                 # Builder rules, efficiency habits & pre-flight gates
│       ├── reviewer.md                # Blind Reviewer protocol & Gates 1–7 rule IDs
│       ├── approver.md                # Approver audit checks & 4 decision outcomes
│       └── templates.md               # Standard templates for oar/ workspace files
├── commands/                          # Slash commands (/oar, /oar:plan, /oar:build, /oar:review)
├── agents/                            # Isolated subagents (oar-builder, oar-reviewer, oar-approver)
├── templates/oar/                     # Starter config, brief, decisions & contrast manifest
├── bin/oar.js                         # npm CLI (install, init, verify-tokens, verify-contrast, doctor)
├── scripts/sync-skill-assets.mjs      # Prepack asset synchronizer for npm + skills.sh parity
├── .github/workflows/                 # CI validation + automated npm provenance publishing
├── test/oar.test.js                   # Automated test suite
├── CONTRIBUTING.md                    # Contribution guide
├── SECURITY.md                        # Security policy & vulnerability reporting
└── LICENSE                            # MIT License
```

---

## 🤝 Contributing & Security

- Contributions, gate refinements, and framework presets are welcome! Please read [**CONTRIBUTING.md**](CONTRIBUTING.md) before submitting a pull request.
- For security disclosures, please follow [**SECURITY.md**](SECURITY.md).

---

## 📄 License

Released under the [**MIT License**](LICENSE) © 2026 [heyitsyajat](https://github.com/heyitsyajat).
