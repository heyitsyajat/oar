# OAR Workspace File Templates

Use these exact schemas when initializing or running OAR inside any project (`oar/`).

---

## 1. `oar/config.md` — Per-Project Verification Config

Created during `/oar:plan` if missing, and **confirmed by the human** before building. Agents MUST read this file and never guess commands. Leave any unavailable command explicitly as `UNCONFIGURED` (which causes `verification unavailable` and prevents `SHIP` until configured).

```markdown
# OAR Verification Config

- **Project Name:** <project-name>
- **Framework & Styling:** <e.g., Next.js + Tailwind CSS variables | React Native StyleSheet | Flutter ThemeData>
- **Confirmed By Human:** <yes | pending>

## Commands
- **Install Command:** `<e.g., npm ci>`
- **Run / Dev Server Command:** `<e.g., npm run dev>`
- **Test Command:** `<e.g., npm test>`
- **Lint Command:** `<e.g., npm run lint>`
- **Build Command:** `<e.g., npm run build>`

## Design Tokens & Automated Audits
- **Token File Path(s):** `<e.g., src/styles/tokens.css, tailwind.config.ts>`
- **In-Scope Source Root(s):** `<e.g., src/components, src/app>`
- **Raw-Color Scan Command:** `npx oar verify-tokens --tokens <token-path> --src <src-path>`
- **Contrast Audit Command:** `npx oar verify-contrast --manifest oar/contrast-pairs.json`

## Visual & Viewport Verification
- **Baseline Screenshots Path:** `oar/baseline`
- **Screenshot Command / Procedure:** `<e.g., npx playwright test tests/oar-screenshots.spec.ts>`
- **Screen Routes (Light & Dark required):**
  - `/` (Home)
  - `/settings` (Settings)
- **Supported Viewports:**
  - **Smallest:** `375x812` (Mobile)
  - **Largest:** `1440x900` (Desktop)
- **Platform Minimum Touch Target:** `44x44`
```

---

## 2. `oar/brief.md` — Task Brief

Created and approved during `/oar:plan`.

```markdown
# OAR Task Brief

- **Date:** YYYY-MM-DD
- **One-Line Goal:** <concise statement of what should change and feel better>
- **Status:** <DRAFT | APPROVED>

## Scope
- **In-Scope Files / Components / Screens:**
  - `<path or screen>`
- **Out of Scope (Do NOT touch):**
  - All unrelated screens, business logic, API calls, routing, and dependencies.

## Brand & Design Constraints
- **Protected Brand Elements:** <logo hues, fonts, locked components>
- **Palette Rules:** 1 primary, max 1 accent, neutral elevation scale.
- **Target Mood & Style Reference:** <description in words + paths/URLs to reference images, or "None">
- **Modes Required:** Light and Dark (first-class parity)
- **Accessibility Targets:** WCAG AA (≥ 4.5:1 body text, ≥ 3.0:1 large text & UI controls, ≥ 44×44 pt touch targets, never color-only meaning)

## Known Problem Areas
- <existing visual bugs or fragile components noted before starting>

## Verification & Definition of Done
- **Config File:** `oar/config.md`
- **Baseline Snapshot Required:** Yes (`oar/baseline/`)
- **Reviewer Priority #1:** Zero regressions vs baseline, zero raw colors outside tokens, complete interactive states.

## Assumptions (Marked Before Build)
- `ASSUMPTION:` <explicit assumption confirmed or defaulted during planning>
```

---

## 3. `oar/decisions.md` — Persistent Decision & Audit Log

Shared across runs so agents never re-decide settled tokens or lose the approval trail.

```markdown
# OAR Decisions & Audit Log

## Settled Design Tokens & Brand Rules
| Date | Token | Light Value | Dark Value | Purpose / Usage |
| :--- | :--- | :--- | :--- | :--- |
| YYYY-MM-DD | `--color-surface-card` | `#FFFFFF` | `#16181D` | Elevated card background |

## Run Approval History
| Date | Brief Goal | Cycles Used | Reviewer Verdict | Approver Decision | Reason & Run Folder |
| :--- | :--- | :--- | :--- | :--- | :--- |
| YYYY-MM-DD | <goal> | 2 of 3 | APPROVED | SHIP | Matches brief; full evidence in `oar/runs/YYYY-MM-DD/` |
```

---

## 4. `oar/runs/YYYY-MM-DD/build-cycle-N.md` — Builder Run Report

```markdown
# OAR Build Report — Cycle <N> of 3

- **Restated Goal:** <1-line restatement of oar/brief.md>
- **Baseline Snapshot:** `oar/baseline/` (<captured | verified>)

## Files Changed
- `<path>` — <reason>

## Token Changes
| Token | Light | Dark | Notes |
| :--- | :--- | :--- | :--- |

## Verification Results
- **Raw-Color Scan:** `oar/runs/YYYY-MM-DD/grep-cycle-<N>.txt` (<0 matches>)
- **Contrast Audit:** `oar/runs/YYYY-MM-DD/contrast-cycle-<N>.md` (<all pass>)
- **Tests / Lint / Build:** <PASS | verification unavailable>
- **Screenshots (Light & Dark, Min & Max Viewports):** `oar/runs/YYYY-MM-DD/screenshots/`

## Assumptions & Open Questions
- `ASSUMPTION:` <none or list>
- `OPEN QUESTION:` <none or subjective/brand items requiring human escalation>
- `Out-of-Scope Observations:` <none or unrelated issues noticed but untouched>
```

---

## 5. `oar/runs/YYYY-MM-DD/review-cycle-N.md` — Reviewer Gate Report

```markdown
# OAR Review Report — Cycle <N> of 3

- **Verdict:** <APPROVED | REJECTED>
- **Baseline Regression Check:** <PASS | FAIL>

## Gate Checklist
| Gate | Status | Evidence / Findings |
| :--- | :--- | :--- |
| Gate 1: Scope & Safety | <PASS/FAIL> | `git diff` checked against `oar/brief.md` (`oar/` allowlisted) |
| Gate 2: Token Discipline | <PASS/FAIL> | `grep-cycle-<N>.txt` verified |
| Gate 3: Accessibility | <PASS/FAIL> | `contrast-cycle-<N>.md` measured ratios & touch targets |
| Gate 4: State Completeness | <PASS/FAIL> | Default, pressed, focused, disabled, error, loading, empty |
| Gate 5a: Blocking Visual Rules | <PASS/FAIL> | Palette restraint, spacing scale, uniformity, dark elevation, viewports |
| Gate 5b: Premium Match (Advisory) | <INFO / no reference, skipped> | Non-blocking comparison vs brief reference images |
| Gate 6: Verification Evidence | <PASS/FAIL> | Light/dark screenshots, grep, test/lint/build logs |
| Gate 7: Consistency with Brief | <PASS/FAIL> | Mood, protected brand hues, assumption audit |

## Screens Coverage (Tiered Verification)
- **Checked this cycle:** <screen list>
- **Not re-checked (unchanged since Cycle 1):** <none | screen list>

## Failed Items (Priority Order)
1. `<Gate> [<RULE-ID>]` — `<file:line or Screen>` — `<required fix>`

## Consecutive Failure Check
- **Repeated Rule IDs from Previous Cycle:** <none | ESCALATE: SAME-FAILURE TWICE (RULE-ID)>
```
