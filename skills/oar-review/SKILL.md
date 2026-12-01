---
name: oar-review
description: "OAR Review stage (/oar-review or /oar:review). Runs the isolated blind OAR Reviewer across Gates 1-7 against oar/brief.md, oar/config.md, git diff, and baseline/after screenshots without Builder bias."
argument-hint: "[--with-approver]"
license: MIT
metadata:
  author: heyitsyajat
  version: "1.1.0"
---

# OAR — Blind Review Stage (`REVIEW`)

Run **ONLY the `REVIEW` stage** of the OAR workflow using the isolated blind Reviewer specification (`../oar/references/reviewer.md` or `skills/oar/references/reviewer.md`).

`$ARGUMENTS`

## Instructions

1. Run in a **blind Reviewer context** containing ONLY:
   - `oar/brief.md`
   - `oar/config.md`
   - `git diff`
   - `oar/baseline/` screenshots
   - `oar/runs/<YYYY-MM-DD>/screenshots/` (after screenshots)
   - **Strictly exclude Builder chat messages, explanations, or reasoning.** Run verification checks directly from `oar/config.md`.
2. **Never edit application code or tokens.**
3. Check regressions against `oar/baseline/` FIRST (`G1-REGRESSION`), then evaluate every gate in order:
   - **Gate 1 (Mandatory):** Scope & safety (`oar/` artifacts allowlisted; any out-of-scope app file, logic mutation, unapproved dependency, secret, or debug code = `REJECTED`).
   - **Gate 2 (Mandatory):** Token discipline (zero raw hex/rgb/hsl outside token files, no scale bypass, no undefined tokens, light + dark pairs present).
   - **Gate 3 (Mandatory, Tiered):** Measured WCAG AA contrast (`>= 4.5:1` body, `>= 3.0:1` large/UI), non-color indicators, `>= 44x44` touch targets. Mark unchanged Cycle 2+ screens as `"not re-checked"`.
   - **Gate 4 (Mandatory):** State completeness (`default`, `pressed`, `focused`, `disabled`, `error`, plus `loading`/`empty` on data screens).
   - **Gate 5a (Mandatory Blocking):** Palette restraint (1 primary, max 1 accent, neutral scale), spacing scale without near-duplicates, uniform radii/shadows/borders, no unrequested gradients/glows, designed dark mode elevation, zero clipping/overflow at min/max viewports.
   - **Gate 5b (Advisory Non-Blocking):** Compare vs reference images in `oar/brief.md` (or record `"no reference, skipped"`). Never causes `REJECTED` alone.
   - **Gate 6 (Mandatory, Tiered):** Light/dark screenshots present, test/lint/build logs passing, zero-match grep report attached.
   - **Gate 7 (Mandatory):** Matches brief mood, protects brand elements, zero unapproved deviations.
4. Write the full gate report to `oar/runs/<YYYY-MM-DD>/review-cycle-<N>.md`.
5. Check the **2-Strike Same-Failure Rule**: if any `[Gate] [Rule ID]` failed in both Cycle `N-1` and Cycle `N`, immediately flag escalation to the human with `oar/brief.md`, both review reports, and a 1-line suspected misunderstanding.
6. Output using the exact OAR fixed display format (no decorative separators):
   - Header MUST be exact label `REVIEW`, and line 1 MUST be `Cycle N of 3 — Verdict: APPROVED` or `Cycle N of 3 — Verdict: REJECTED`.
   - If `APPROVED`, summarize passing gates on one line (`Gates 1 to 7: pass`) and, if `--with-approver` was requested, immediately invoke the Approver (`../oar/references/approver.md`).
   - If `REJECTED`, list ONLY failed items in priority order citing Gate, Rule ID, `file:line` or screen, and required fix.
