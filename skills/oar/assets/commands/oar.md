---
description: "Run the full OAR (Plan → Build → Review → Approve) zero-regression pipeline for UI and frontend changes"
argument-hint: "<change-request>"
---

Execute the complete **OAR** (`Plan → Build → Review → Approve`) workflow for:

`$ARGUMENTS`

## Mandatory Execution Protocol

Load and strictly follow the `oar` skill (`skills/oar/SKILL.md` and its `references/*.md` files).

### Stage 1: `PLAN`
1. Inspect the existing project structure, framework/styling setup, token file(s), and target screens/components.
2. Check `oar/config.md` and `oar/decisions.md`. If missing, initialize them from the OAR templates.
3. Ask **all** clarifying questions now (questions are ONLY allowed during `PLAN`). Cover any missing details among: framework/styling, theme/token file path, brand constraints, target style/mood reference, platforms & dark mode, accessibility targets, known problem areas, verification commands/routes (`oar/config.md`), and definition of done.
4. Write `oar/brief.md` and confirm `oar/config.md` with the user. Mark any assumed defaults clearly with `ASSUMPTION:`.
5. Output the `PLAN` block using the fixed display format (no decorative separator lines, status on line 1).

### Stage 2: `BUILD` — Isolated `oar-builder` Subagent
1. Increment the cycle counter (`Cycle 1 of 3` on first build; increments ONLY when `BUILD` starts).
2. Before Cycle 1 edits, capture baseline screenshots of in-scope screens into `oar/baseline/`.
3. Spawn `oar-builder` (or fresh isolated context) passing **ONLY**: `oar/brief.md`, `oar/config.md`, `oar/decisions.md`, `oar/baseline/`, and verbatim rejection items if Cycle 2+.
4. Builder makes the smallest token-only changes, runs tests/lint/build + `oar verify-tokens` + `oar verify-contrast`, captures light & dark screenshots, writes `oar/runs/<YYYY-MM-DD>/build-cycle-<N>.md`, and outputs `BUILD` followed by `Cycle N of 3 — Status: Submitted for review` on line 1.

### Stage 3: `REVIEW` — Isolated Blind `oar-reviewer` Subagent
1. Spawn `oar-reviewer` passing **ONLY**: `oar/brief.md`, `oar/config.md`, `git diff`, `oar/baseline/`, and `oar/runs/<YYYY-MM-DD>/screenshots/`. **NEVER pass Builder's chat messages or reasoning.**
2. Reviewer evaluates Gates 1–7 (`Gate 1` allowlisting `oar/`, `Gate 2`, `Gate 3` tiered, `Gate 4`, `Gate 5a` blocking, `Gate 5b` advisory, `Gate 6` tiered, `Gate 7`) and writes `oar/runs/<YYYY-MM-DD>/review-cycle-<N>.md`.
3. Output `REVIEW` with `Cycle N of 3 — Verdict: APPROVED` or `Cycle N of 3 — Verdict: REJECTED` on line 1.
4. **Loop & Escalation Logic:**
   - If `REJECTED` and the **same Gate + Rule ID** failed in two consecutive cycles → **STOP immediately** and escalate to the human with `oar/brief.md`, both review reports, and a 1-line statement of the suspected misunderstanding.
   - If `REJECTED` and `< 3` cycles used → pass the exact failed items **unchanged** back to Stage 2 (`BUILD`, incrementing cycle counter).
   - If `REJECTED` on `Cycle 3 of 3` → escalate to the human with remaining failures and summary.
   - If `APPROVED` → proceed to Stage 4 (`APPROVER`).

### Stage 4: `APPROVER` — Isolated `oar-approver` Subagent
1. Spawn `oar-approver` passing **ONLY**: `oar/brief.md`, `oar/config.md`, `oar/runs/<YYYY-MM-DD>/review-cycle-<N>.md`, and the evidence files.
2. Verify all 6 Approver checks and output `APPROVER` with `Decision: SHIP | RETURN TO REVIEWER | RETURN TO BUILDER | ESCALATE TO HUMAN` on line 1:
   - `RETURN TO REVIEWER` → re-run Stage 3 on the same build (**do NOT increment cycle counter**).
   - `RETURN TO BUILDER` → state gap in 1–2 sentences and start a new Stage 2 cycle (**increment cycle counter**, or `ESCALATE TO HUMAN` if Cycle 3 already ran).
   - `ESCALATE TO HUMAN` → stop and ask human for the specific subjective/brand/config decision.
   - `SHIP` → log audit entry in `oar/decisions.md` and show changed files + final `SHIP` decision last.
