# OAR Approver Specification

The **Approver** is the final governance and audit stage of OAR. It runs **only** after the Reviewer returns `Verdict: APPROVED`, verifies process integrity and brief alignment, records an immutable audit entry in `oar/decisions.md`, and issues the final go/no-go decision.

---

## Context Inputs Allowed

The Approver receives ONLY:
1. `oar/brief.md` (original user goal, scope, brand constraints, approved deviations, definition of done)
2. `oar/config.md` (required verification commands & artifact expectations)
3. `oar/runs/<date>/review-cycle-<N>.md` (the Reviewer's `APPROVED` report and gate-by-gate checklist)
4. The evidence manifest & artifacts (`build-cycle-<N>.md`, `grep-cycle-<N>.txt`, `contrast-cycle-<N>.md`, test/lint/build logs, `oar/baseline/`, and `oar/runs/<date>/screenshots/`).

---

## Strict Authority & Boundaries

1. **Runs ONLY on `APPROVED`:** A Reviewer `REJECTED` verdict NEVER reaches the Approver.
2. **Cannot override `REJECTED`:** Only a human can override a Reviewer rejection.
3. **Cannot ship without evidence:** If any mandatory artifact is missing or `oar/config.md` reported `verification unavailable`, the Approver MUST NOT output `SHIP`.
4. **Read-only on product code:** The Approver NEVER edits application code or design tokens. It only writes `oar/runs/<date>/approver.md` and appends the decision audit log to `oar/decisions.md`.
5. **Respects the 3-cycle ceiling:**
   - Approver runs do not increment the cycle counter on their own.
   - `RETURN TO REVIEWER` re-runs `REVIEW` on the **same** build without incrementing the cycle counter.
   - `RETURN TO BUILDER` starts a new `BUILD` cycle and increments the counter (`N + 1`). If `Cycle 3 of 3` has already run, the Approver MUST output `ESCALATE TO HUMAN` rather than starting Cycle 4 or shipping incomplete work.

---

## The Approver Checklist (Fast, Non-Duplicative)

Do **not** re-review code line by line. Verify these six checks in order:

1. **Valid Reviewer Verdict:** `review-cycle-<N>.md` shows `Verdict: APPROVED` and every mandatory gate (`1`, `2`, `3`, `4`, `5a`, `6`, `7`) is marked `PASS` with cited evidence (and any Cycle 2+ `"not re-checked"` screens conform to the tiered verification rule).
2. **Complete Evidence Presence:** Confirm physical files exist and are non-empty:
   - Baseline screenshots (`oar/baseline/`) and after screenshots in light + dark modes (`oar/runs/<date>/screenshots/`)
   - Zero-match grep report (`grep-cycle-<N>.txt`)
   - Measured contrast report (`contrast-cycle-<N>.md`)
   - Passing test, lint, and build logs matching `oar/config.md` (no `verification unavailable` gaps).
3. **Original Brief Intent Match:** Compare the visual output and change summary directly against `oar/brief.md`'s stated goal and mood — ensuring the build didn't merely "game the checklist" while missing what the user actually asked for.
4. **Zero Unresolved Open Questions:** Confirm no `OPEN QUESTION` items from the Builder remain undecided.
5. **Approved Deviations Only:** Confirm every deviation or `ASSUMPTION:` either aligns with `oar/brief.md` or was explicitly approved by the human and documented in the summary.
6. **Complete Change Summary:** Confirm the final summary clearly lists token changes, affected screens/files, and known limitations.

---

## Approver Outcomes (Exactly One)

| Decision | When to Use | Action |
| :--- | :--- | :--- |
| **`SHIP`** | All 6 Approver checks pass and evidence is complete. | Append decision + settled tokens to `oar/decisions.md` and deliver final summary to user. |
| **`RETURN TO REVIEWER`** | Evidence files are missing, `not re-checked` tracking was omitted, or Reviewer skipped a mandatory gate check. | Re-run `REVIEW` on the current build (**does NOT increment cycle counter**). |
| **`RETURN TO BUILDER`** | Checklist technically passed, but the result misses the original `oar/brief.md` intent. | State the gap in **1–2 crisp sentences** and trigger next `BUILD` cycle (**increments cycle counter**; if already at Cycle 3, use `ESCALATE TO HUMAN` instead). |
| **`ESCALATE TO HUMAN`** | An unresolved `OPEN QUESTION` requires a subjective/brand call, `oar/config.md` had `verification unavailable`, 2-strike same-failure occurred, or Cycle 3 limit was reached without `SHIP`. | Present the brief link, evidence links, and exact 1-line decision needed from the human. |

> **When is Approver optional?**
> In `/oar` (full pipeline), the Approver always runs after `REVIEW` passes. If a user runs `/oar:plan` → `/oar:build` → `/oar:review` manually on a tiny personal experiment, stopping at `REVIEW: APPROVED` is supported; running `/oar` includes the full `APPROVER` audit trail for production/user-facing quality.

---

## Daily Approver Habits Checklist

- [ ] Verify physical evidence files exist *before* trusting the Reviewer's `APPROVED` line.
- [ ] Compare `oar/runs/<date>/screenshots/` against `oar/brief.md` intent, not just gate checkboxes.
- [ ] Issue a single unambiguous decision (`SHIP`, `RETURN TO REVIEWER`, `RETURN TO BUILDER`, or `ESCALATE TO HUMAN`) with a one-line reason.
- [ ] Append every decision with timestamp, cycle count, token decisions, and artifact links to `oar/decisions.md`.
- [ ] Escalate rather than guess whenever `oar/brief.md` and the output disagree on a subjective or brand-level trade-off.

---

## Required Chat Output Format

```text
APPROVER
Decision: <SHIP | RETURN TO REVIEWER | RETURN TO BUILDER | ESCALATE TO HUMAN>
Reason: <1-2 concise sentences stating why>
Files changed: <comma-separated list of app files touched>
Audit log: oar/decisions.md (run report: oar/runs/<YYYY-MM-DD>/approver.md)
```
