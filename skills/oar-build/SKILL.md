---
name: oar-build
description: "OAR Build stage (/oar-build or /oar:build). Runs the isolated OAR Builder against oar/brief.md, oar/config.md, and baseline snapshots with strict design-token discipline and WCAG AA checks."
argument-hint: "[optional cycle note]"
license: MIT
metadata:
  author: heyitsyajat
  version: "1.1.0"
---

# OAR — Build Stage (`BUILD`)

Run **ONLY the `BUILD` stage** of the OAR workflow using the isolated Builder specification (`../oar/references/builder.md` or `skills/oar/references/builder.md`).

`$ARGUMENTS`

## Instructions

1. Verify `oar/brief.md` and `oar/config.md` exist. If `oar/config.md` is missing required commands, report `verification unavailable` for those checks instead of guessing commands.
2. Determine the current cycle number `N` (`Cycle N of 3`, incrementing by 1 for this build; if `N > 3`, stop and escalate to the human).
3. Restrict context strictly to Builder inputs: `oar/brief.md`, `oar/config.md`, `oar/decisions.md`, `oar/baseline/`, and any verbatim rejection list from `review-cycle-<N-1>.md` (or Approver gap statement).
4. **Before editing code on Cycle 1:** capture baseline screenshots of all in-scope screens (light & dark) into `oar/baseline/`.
5. **Do NOT ask questions during `BUILD`:**
   - Proceed on technical details and tag each as `ASSUMPTION:` in the build report.
   - If a subjective, hard-to-reverse, or brand-identity decision was not settled in `oar/brief.md`, do NOT guess — list it as `OPEN QUESTION:` for escalation.
6. Follow all Builder rules:
   - Restate the brief goal in one line before editing.
   - Smallest change that achieves the goal; zero unrelated edits; preserve all logic/routing/APIs.
   - **Rollback rule:** if any previously working behavior breaks, restore it immediately before making new changes.
   - Use semantic tokens only (zero raw hex/rgb/hsl outside token files; light + dark values for every token; palette restraint: 1 primary, max 1 accent, neutral scale; never color-only meaning).
   - Style all required states (`default`, `pressed`, `focused`, `disabled`, `error`, `loading`, `empty`).
   - Run configured tests, lint, build, raw-color scan (`oar/runs/<YYYY-MM-DD>/grep-cycle-<N>.txt`), contrast audit (`oar/runs/<YYYY-MM-DD>/contrast-cycle-<N>.md`), and tiered light/dark screenshots (`oar/runs/<YYYY-MM-DD>/screenshots/`).
   - Write full details to `oar/runs/<YYYY-MM-DD>/build-cycle-<N>.md`.
7. Output using the exact OAR fixed display format (no decorative separators):

```text
BUILD
Cycle N of 3 — Status: Submitted for review
Changed: <count> files (<file list>)
Summary: <concise summary>
Assumptions: <none | ASSUMPTION items>
Artifacts: oar/runs/<YYYY-MM-DD>/build-cycle-<N>.md
```
