# Contributing to OAR

Thank you for helping improve **OAR (Plan · Build · Review · Approve)**! Every contribution—whether refining a Reviewer gate, sharpening subagent isolation, or expanding the CLI verification tools—helps developers ship UI changes without regressions.

---

## Core Design Philosophy

Before proposing changes to the skill prompts or CLI, please keep OAR's non-negotiable principles in mind:

1. **Zero Regressions First:** Protecting already-working UI and behavior (via `oar/baseline/` snapshots and the Builder rollback rule) always takes priority over adding new rules.
2. **Blind Review Separation:** The Reviewer (`agents/oar-reviewer.md`) must never see the Builder's reasoning or excuses—only `oar/brief.md`, `oar/config.md`, `git diff`, screenshots, and verification artifacts.
3. **Deterministic, Actionable Verdicts:** Every mandatory Reviewer rule must have a stable Rule ID (e.g., `G2-RAW-COLOR`, `G4-INTERACTIVE-STATES`) and require `file:line` or `Screen` citations. Subjective feedback belongs strictly in advisory `Gate 5b` or human escalation.
4. **Short Chat Output, Deep File Artifacts:** Keep IDE chat blocks concise with fixed headers (`PLAN`, `BUILD`, `REVIEW`, `APPROVER`) and no decorative separator noise; store detailed logs in `oar/runs/<date>/`.
5. **Zero External Runtime Dependencies:** Keep `bin/oar.js` fast, portable, and dependency-free on Node.js `>= 18`.

---

## Repository Structure

```text
oar/
├── skills/oar/
│   ├── SKILL.md                       # Primary OAR skill specification (skills.sh discovery)
│   ├── scripts/oar-tools.mjs          # Self-contained helper script bundled inside the skill
│   ├── assets/                        # Synced commands, subagents & templates (via npm run sync:assets)
│   └── references/
│       ├── builder.md                 # Builder principles, habits & pre-flight gates
│       ├── reviewer.md                # Blind Reviewer protocol & Gates 1–7 rule IDs
│       ├── approver.md                # Approver checklist, 4 outcomes & audit rules
│       └── templates.md               # Schemas for oar/config.md, brief.md, decisions.md
├── commands/
│   ├── oar.md                         # /oar (full Plan → Build → Review → Approve run)
│   └── oar/
│       ├── plan.md                    # /oar:plan
│       ├── build.md                   # /oar:build
│       └── review.md                  # /oar:review
├── agents/
│   ├── oar-builder.md                 # Isolated Builder subagent
│   ├── oar-reviewer.md                # Isolated blind Reviewer subagent
│   └── oar-approver.md                # Isolated Approver subagent
├── templates/oar/                     # Starter files copied by `oar init`
├── bin/oar.js                         # Zero-dependency CLI (install, init, verify-tokens, verify-contrast, doctor)
└── test/oar.test.js                   # Node.js built-in test suite
```

---

## Local Development Quickstart

### Prerequisites

- **Node.js** `>= 18.0.0`
- **Git**

### Setup & Run Tests

```bash
# 1. Clone your fork
git clone https://github.com/<your-username>/oar.git
cd oar

# 2. Run the automated test suite
npm test

# 3. Verify package tarball contents
npm run pack:check

# 4. Test the CLI locally in a temporary directory
node ./bin/oar.js help
```

---

## Making Changes

1. **Synchronize Skill & Subagent Definitions:**
   - When updating gate rules, loop control, or display formats, ensure `skills/oar/SKILL.md`, `skills/oar/references/*.md`, `commands/**`, and `agents/**` stay completely aligned.
2. **Add or Update Rule IDs Carefully:**
   - Follow the naming convention `G<GateNumber>-<SHORT-SLUG>` (or `G5A-...` for Gate 5a blocking rules).
   - Document whether a new check is **blocking** (mandatory) or **advisory** (`Gate 5b`).
3. **Write Tests for CLI Changes:**
   - Any update to `bin/oar.js` (`verify-tokens`, `verify-contrast`, `init`, `install`, `doctor`) must include corresponding unit/integration tests in `test/oar.test.js`.

---

## Pull Request Checklist

- [ ] `npm test` passes with zero failures.
- [ ] `npm run pack:check` succeeds and includes any newly added skill/template files.
- [ ] Prompt changes preserve fixed stage headers (`PLAN`, `BUILD`, `REVIEW`, `APPROVER`) and blind subagent boundaries.
- [ ] Documentation (`README.md` and `skills/oar/references/*.md`) reflects any new flags, commands, or Rule IDs.

---

## License

By contributing to OAR, you agree that your contributions will be licensed under the [MIT License](LICENSE).
