---
name: oar
description: "OAR (Plan, Build, Review, Approve) zero-regression multi-agent quality pipeline for UI, styling, and frontend changes. Use when planning, building, reviewing, or approving UI updates with isolated Builder, Reviewer, and Approver stages, design-token discipline, WCAG AA contrast checks, and visual baseline diffing."
argument-hint: "[plan | build | review | <change-request>]"
license: MIT
metadata:
  author: heyitsyajat
  version: "1.1.0"
---

# OAR — Plan · Build · Review · Approve

OAR prevents coding agents from breaking working UI, leaking raw color values, violating accessibility, or expanding scope during visual and frontend updates. Every change passes through an isolated pipeline with strict context boundaries, automated checks, baseline snapshot comparison, and mandatory quality gates before reaching the user.

## Commands & Subcommand Routing

OAR works across **Claude Code**, **Codex**, **Gemini CLI**, **Cursor**, **Windsurf**, **GitHub Copilot**, **Cline**, **Roo Code**, **OpenCode**, **Goose**, **Amp**, **Zed**, and any Agent Skills-compatible IDE.

- When invoked via **dedicated slash commands** (`/oar`, `/oar:plan`, `/oar:build`, `/oar:review`) OR via **direct skill invocation** (`/oar plan ...`, `/oar build`, `/oar review`, `$oar plan ...`):
  - If the first word of `$ARGUMENTS` is `plan` (or command is `/oar:plan`) → run **ONLY Stage 1 (`PLAN`)**.
  - If the first word of `$ARGUMENTS` is `build` (or command is `/oar:build`) → run **ONLY Stage 2 (`BUILD`)**.
  - If the first word of `$ARGUMENTS` is `review` (or command is `/oar:review`) → run **ONLY Stage 3 (`REVIEW`)** (plus `APPROVER` if `--with-approver` is passed).
  - Otherwise (`/oar <request>`) → run the **full end-to-end pipeline** (`PLAN` → `BUILD` → `REVIEW` → `APPROVER`).

| Command | Alternative (Skills-Only Mode) | Stage(s) | Purpose |
| :--- | :--- | :--- | :--- |
| `/oar <request>` | `/oar <request>` or `$oar <request>` | `PLAN` → `BUILD` → `REVIEW` → `APPROVER` | Full end-to-end pipeline. Creates/confirms brief & config, builds, reviews in an isolated loop, and runs final approval. |
| `/oar:plan <request>` | `/oar plan <request>` | `PLAN` | Inspects existing theme/screens, creates or verifies `oar/config.md`, asks all clarifying questions, captures baseline plan, and writes `oar/brief.md`. |
| `/oar:build` | `/oar build` | `BUILD` | Runs the **Builder** subagent against the approved `oar/brief.md`, `oar/config.md`, `oar/decisions.md`, and baseline screenshots. |
| `/oar:review` | `/oar review` | `REVIEW` | Runs the **Reviewer** subagent in a blind context (no Builder reasoning) against all 7 mandatory/advisory gates. |

---

## Architecture & Subagent Separation

Each role MUST run as a separate subagent with its own isolated context. If the host environment cannot spawn subagents, start each stage from a clean, restricted context containing **only** the listed inputs:

1. **Planner (`/oar:plan`)**
   - Inspects the codebase, theme/token files, and screens.
   - Creates `oar/config.md` if missing (confirmed by the human) and `oar/decisions.md` if missing.
   - Asks **all** clarifying questions upfront. Once the human approves the brief, no later stage asks routine questions.
2. **Builder (`oar-builder`)**
   - **Inputs allowed:** `oar/brief.md`, `oar/config.md`, `oar/decisions.md`, baseline screenshots (`oar/baseline/`), and verbatim Reviewer/Approver rejection items on Cycle 2+.
   - **Role:** Captures baseline screenshots before editing, makes the smallest token-driven change that satisfies the brief, runs verification commands, captures after screenshots in light & dark mode, logs `ASSUMPTION` items and token decisions, and writes `oar/runs/<date>/build-cycle-<N>.md`.
3. **Reviewer (`oar-reviewer`)**
   - **Inputs allowed:** `oar/brief.md`, `oar/config.md`, `git diff`, after screenshots (`oar/runs/<date>/screenshots/`), and baseline screenshots (`oar/baseline/`).
   - **Strictly forbidden:** The Reviewer MUST NOT receive the Builder's chat messages, explanations, or reasoning. It judges the diff and rendered output only, never edits code, runs/verifies all gate checks independently, and returns `APPROVED` or `REJECTED` across Gates 1–7 (`5a` blocking, `5b` advisory).
4. **Approver (`oar-approver`)**
   - **Inputs allowed:** `oar/brief.md`, the Reviewer's report (`oar/runs/<date>/review-cycle-<N>.md`), and the evidence list/files.
   - **Trigger:** Runs **only** after Reviewer returns `APPROVED`. A `REJECTED` verdict never reaches the Approver.
   - **Role:** Verifies process integrity, evidence completeness, alignment with original brief intent, and open questions. Outputs `SHIP`, `RETURN TO REVIEWER`, `RETURN TO BUILDER`, or `ESCALATE TO HUMAN`, and logs the decision to `oar/decisions.md`.

---

## Fixed Display Format (Strict Rule)

Every stage output in chat MUST follow these exact rules:

1. **Fixed stage headers:** Every stage header uses **exactly** one of these four labels on its own line: `PLAN`, `BUILD`, `REVIEW`, `APPROVER`. Do **not** print decorative ASCII separator lines (such as `----` or `====`).
2. **First-line verdict/status (+ Cycle counter):** The very first line after the header MUST state the status/verdict, and for `BUILD` and `REVIEW` MUST show `Cycle N of 3` (e.g., `Cycle 1 of 3 — Status: Submitted for review`, `Cycle 1 of 3 — Verdict: REJECTED`, `Cycle 2 of 3 — Verdict: APPROVED`, `Decision: SHIP`).
3. **Concise body:** Keep chat blocks short and scannable:
   - Passing gates use a single summary line: `Gates 1 to 7: pass` (with any `Gate 5b` advisory notes listed concisely).
   - Failed gates list **only** failed items in priority order: `[Gate] [Rule ID] — [file:line or screen] — [required fix]`. No praise or filler commentary.
   - Full grep outputs, contrast tables, test/lint/build logs, and complete token maps MUST be saved to `oar/runs/<date>/` and linked from chat rather than pasted inline.
4. **Clear assumptions:** Mark any assumed default in `PLAN` and `BUILD` explicitly with `ASSUMPTION:`.
5. **Final summary last:** At the end of a completed run, display the changed files list and the Approver decision last so the outcome is immediately visible.

### Canonical Chat Output Example

```text
PLAN
Status: Ready (2 assumptions marked)
Brief: oar/brief.md — Goal, scope, out-of-scope, references, verification, definition of done.
Config: oar/config.md confirmed.
Assumptions:
- ASSUMPTION: Dark mode uses existing surface elevation tokens in src/styles/tokens.ts.
- ASSUMPTION: Brand primary hue (#2563EB -> token color.brand.primary) remains unchanged.

BUILD
Cycle 1 of 3 — Status: Submitted for review
Changed: 4 files (src/styles/tokens.ts, src/components/Card.tsx, src/components/Button.tsx, src/screens/Home.tsx)
Artifacts: Light & dark screenshots, grep report, and test logs in oar/runs/2026-11-30/build-cycle-1.md

REVIEW
Cycle 1 of 3 — Verdict: REJECTED
- Gate 2 [G2-RAW-COLOR]: Hardcoded #1A1A1A in src/components/Card.tsx:14 — replace with semantic surface/text token.
- Gate 4 [G4-INTERACTIVE-STATES]: Button pressed state unstyled in src/components/Button.tsx:31 — define pressed state styling via tokens.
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
Reason: Matches brief intent; all 7 Reviewer gates passed with complete visual and automated evidence.
Files changed: src/styles/tokens.ts, src/components/Card.tsx, src/components/Button.tsx, src/screens/Home.tsx
Audit log: oar/decisions.md
```

---

## Loop Control & Escalation Rules

- **Single Loop Counter:**
  - `1 cycle` = `1 BUILD` stage followed by `1 REVIEW` stage.
  - The cycle counter increments **only** when a `BUILD` starts (`Cycle 1 of 3`, `Cycle 2 of 3`, `Cycle 3 of 3`).
  - Maximum of **3 cycles**.
  - `RETURN TO REVIEWER` from the Approver re-runs `REVIEW` on the **same** build and does **not** increment the cycle counter.
  - `RETURN TO BUILDER` from the Approver starts a new cycle and increments the counter (unless Cycle 3 was already completed, in which case escalate to the human).
  - The Approver's own execution does not have a separate counter, but respects the 3-cycle ceiling: if Cycle 3 fails to reach `SHIP`, escalate to the human instead of shipping.
- **Verbatim Feedback Handoff:**
  - Every `REVIEW` rejection list is passed to the Builder **unchanged** so nothing is lost or reinterpreted.
  - The Builder must resolve **every** listed item; partially fixed items count as unfixed.
- **Same-Failure Early Escalation (2-Strike Rule):**
  - If the **exact same Gate and Rule ID** fail in **two consecutive cycles** (e.g., `G2-RAW-COLOR` fails in Cycle 1 and again in Cycle 2), **STOP immediately** and escalate to the human with:
    1. Link to `oar/brief.md`
    2. Links to both review reports (`review-cycle-1.md`, `review-cycle-2.md`)
    3. A one-line statement of the suspected misunderstanding.
  - Do **not** wait for Cycle 3 when the same rule ID fails twice in a row.

---

## Questions Policy (Planning Only)

- **Questions are asked ONLY during `/oar:plan`** (or the `PLAN` phase of `/oar`).
- During planning, inspect the project first, then ask as many clear, structured questions as needed to eliminate ambiguity before finalizing `oar/brief.md` and `oar/config.md`. Check for:
  1. Framework & styling method (e.g., Tailwind, CSS variables, React Native `StyleSheet`, Flutter `ThemeData`, Styled Components, XML themes).
  2. Location of existing theme/token file(s) and target screens/components.
  3. Brand constraints: protected logo colors, brand hues, typography, or untouchable elements.
  4. Target style reference / mood description (e.g., "minimal, dark elevation, muted gold accents") or reference images.
  5. Supported platforms, viewport breakpoints (smallest & largest), and whether both light & dark modes are required.
  6. Accessibility requirements and minimum contrast targets (default: WCAG AA — 4.5:1 body text, 3:1 large text & UI controls, 44×44 pt touch targets).
  7. Known problem areas or fragile screens that already look off.
  8. Verification setup (`oar/config.md`): dev server command, test/lint/build commands, screenshot procedure & routes, contrast script/tool.
  9. Definition of done and top Reviewer priority.
- **After the brief is approved:**
  - The Builder proceeds without asking questions, documenting minor implementation choices as `ASSUMPTION:` in the build summary (which the Reviewer checks against `oar/brief.md`).
  - If a **subjective, hard-to-reverse, or brand-identity decision** arises that `oar/brief.md` did not settle, the Builder **must NOT guess** — it records an `OPEN QUESTION` in the summary, and the Approver outputs `ESCALATE TO HUMAN`.

---

## Per-Project Verification Config (`oar/config.md`)

Every project using OAR requires `oar/config.md`. Created during `/oar:plan` if missing and confirmed by the human. Must specify:

1. **Install & Run Command** (e.g., `npm install` / `npm run dev`, simulator command).
2. **Test, Lint, and Build Commands** (e.g., `npm test`, `npm run lint`, `npm run build`).
3. **Screenshot Command / Procedure** and the explicit list of **screen routes** to capture in both **light** and **dark** modes, at smallest and largest supported viewports.
4. **Contrast Tool / Script** (e.g., `npx oar verify-contrast`) and the **path to the design token file(s)** + raw-color check command (e.g., `npx oar verify-tokens`).
5. **Baseline Screenshots Folder Path** (default: `oar/baseline/`).

> **Strict rule:** Agents read `oar/config.md` and NEVER guess verification commands. If a required command is missing or unconfigured, the stage reports `verification unavailable` and the Approver MUST NOT output `SHIP`.

---

## Workspace Artifacts & Shared State (`oar/`)

All OAR artifacts live inside `oar/` (exempt from Gate 1's app-scope diff restriction):

```text
oar/
├── config.md                        # Per-project verification & token paths (human-confirmed)
├── brief.md                         # Current task brief, scope, references, DoD, assumptions
├── decisions.md                     # Persistent token choices, brand rules & Approver audit trail
├── baseline/                        # Pre-build screenshots (light & dark) for regression diffing
└── runs/
    └── YYYY-MM-DD/
        ├── build-cycle-1.md         # Builder changelog, token map, test/lint/build logs
        ├── grep-cycle-1.txt         # Zero-hardcoded-color verification report
        ├── contrast-cycle-1.md      # Measured WCAG contrast ratios for light & dark pairs
        ├── review-cycle-1.md        # Full Reviewer gate-by-gate checklist & evidence
        ├── approver.md              # Final Approver audit record
        └── screenshots/             # After screenshots (light & dark, min & max viewports)
```

---

## Universal Habits (All Agents)

1. **Never claim success without evidence.** Every pass requires saved logs, measured ratios, or screenshots.
2. **Never expand scope.** Unrelated bugs or style quirks noticed along the way are noted under `Out-of-Scope Observations`, never edited.
3. **Rollback rule (Zero Regressions First).** If a build breaks anything that previously worked, the Builder MUST restore working behavior before making any new change. Regression against `oar/baseline/` and existing tests is the first thing checked.
4. **Baseline snapshot.** Before Cycle 1 edits begin, save baseline screenshots of target screens in `oar/baseline/`. Reviewer compares `baseline/` vs `after` screenshots directly.
5. **Persistent decision log.** Read `oar/decisions.md` before starting and append approved token choices and `APPROVER` verdicts so future runs never re-litigate settled design tokens.
6. **Leave the workspace clean.** Zero debug logs, temporary scratch files outside `oar/`, or commented-out code blocks.

---

## Detailed Role Specifications & Bundled Scripts

Load and follow the role-specific reference documents for full checklists and rule IDs:

- **Builder Specification:** [`references/builder.md`](references/builder.md) — Core working principles, efficiency principles, rollback habit, token mapping workflow, and pre-handoff quality gates.
- **Reviewer Specification:** [`references/reviewer.md`](references/reviewer.md) — Blind review protocol, Gates 1–7 (`Gate 5a` blocking & `Gate 5b` advisory), tiered verification rules, exact rule IDs, and rejection format.
- **Approver Specification:** [`references/approver.md`](references/approver.md) — Post-approval audit checklist, 4 outcomes (`SHIP`, `RETURN TO REVIEWER`, `RETURN TO BUILDER`, `ESCALATE TO HUMAN`), and strict authority boundaries.
- **Templates & Config Schemas:** [`references/templates.md`](references/templates.md) — Standard schemas for `oar/config.md`, `oar/brief.md`, `oar/decisions.md`, and run reports.
- **Bundled Zero-Dependency Script (`skills.sh` & `npm` ready):** [`scripts/oar-tools.mjs`](scripts/oar-tools.mjs) — Works even without global npm installation:
  - Scaffold `oar/` + wire `/oar*` commands & subagents: `node <skill-dir>/scripts/oar-tools.mjs setup`
  - Gate 2 raw-color scan: `node <skill-dir>/scripts/oar-tools.mjs verify-tokens --src src --tokens <token-file>`
  - Gate 3 WCAG AA contrast check: `node <skill-dir>/scripts/oar-tools.mjs verify-contrast --manifest oar/contrast-pairs.json`
