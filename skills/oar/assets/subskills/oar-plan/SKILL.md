---
name: oar-plan
description: "OAR Plan stage (/oar-plan or /oar:plan). Inspects existing theme and screens, configures oar/config.md, asks all clarifying questions upfront, marks ASSUMPTION defaults, and creates oar/brief.md."
argument-hint: "<change-request>"
license: MIT
metadata:
  author: heyitsyajat
  version: "1.1.0"
---

# OAR — Plan Stage (`PLAN`)

Run **ONLY the `PLAN` stage** of the OAR workflow for:

`$ARGUMENTS`

## Instructions

1. Read the main OAR specification (`../oar/SKILL.md` and `../oar/references/templates.md` if installed alongside `oar`, or `skills/oar/SKILL.md`).
2. Inspect the project's framework, styling/token system, existing screens/components, and `oar/decisions.md` (if present). Do **not** modify application code during planning.
3. Check `oar/config.md`. If missing or incomplete, draft `oar/config.md` (install/run command, test/lint/build commands, screenshot command & light/dark routes, contrast & raw-color verification commands, token file path, baseline screenshot path) and ask the human to confirm it.
4. **Ask all clarifying questions now.** Questions are strictly restricted to planning. Ask clearly about anything unspecified among:
   - Framework and styling method
   - Existing theme/token file path and target screens/components
   - Protected brand colors, fonts, logos, or locked elements
   - Target style reference or mood description
   - Supported platforms, smallest/largest screen sizes, and dark mode requirement
   - Accessibility and minimum contrast targets (default WCAG AA: 4.5:1 body, 3:1 large/UI, 44×44 pt touch targets)
   - Known problem areas or screens that already look off
   - Verification procedure (`oar/config.md`)
   - Definition of done and top Reviewer priority
5. Create/update `oar/brief.md` and `oar/decisions.md` (if missing). Mark every assumed default explicitly with `ASSUMPTION:`.
6. Output using the exact OAR fixed display format (no decorative separators):

```text
PLAN
Status: <Waiting for answers | Ready for build>
Brief: oar/brief.md — <1-line goal, scope, out-of-scope, verification, DoD>
Config: oar/config.md (<confirmed | pending human confirmation>)
Assumptions:
- ASSUMPTION: <item or none>
Open Questions: <count and concise list, or 0>
```
