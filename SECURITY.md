# Security Policy

## Supported Versions

Only the latest `1.x` release line of **OAR (`oar-skill`)** actively receives security updates.

| Version | Supported |
| :--- | :--- |
| `1.0.x` | :white_check_mark: Yes |
| `< 1.0.0` | :x: No |

---

## Security Architecture of OAR

OAR executes both **Agent Skill prompts** (`.md` files loaded by Claude Code / AI coding agents) and a **zero-dependency Node.js CLI** (`bin/oar.js`). We enforce strict security invariants across both surfaces:

1. **Zero Runtime Dependencies:** `oar-skill` uses only built-in Node.js standard library modules (`node:fs`, `node:path`, `node:os`, `node:url`), eliminating transitive supply-chain risk.
2. **Gate 1 Secret & Dependency Guardrails (`G1-SECRETS-DEBUG`, `G1-UNAPPROVED-DEP`):**
   - The Reviewer subagent automatically rejects any diff that introduces API keys, credentials, `.env` secrets, debug logs, or unapproved package dependencies.
3. **Strict Context Isolation:**
   - Each stage (`Builder`, `Reviewer`, `Approver`) operates on explicit file allowlists rather than unrestricted conversational state.
4. **No Arbitrary Shell Execution in Built-in Audits:**
   - `oar verify-tokens` and `oar verify-contrast` inspect files directly in Node.js without spawning shell commands on untrusted file paths.
5. **Human-Confirmed `oar/config.md`:**
   - Project commands (`test`, `lint`, `build`, `screenshot`) are never guessed by agents; they are read from `oar/config.md` after explicit human confirmation during `/oar:plan`.

---

## Security Best Practices for Users

- **Review `oar/config.md` in Pull Requests:** Treat changes to `oar/config.md` with the same care as `.github/workflows` or `package.json` scripts, since agents execute the test/lint/build commands specified there.
- **Never Store Secrets in `oar/` Artifacts:** Ensure screenshots (`oar/baseline/`, `oar/runs/*/screenshots/`) and run logs do not capture production tokens, customer PII, or live credentials. Add `oar/runs/` to `.gitignore` if your local test environment renders sensitive data.
- **Inspect Untrusted Reference Briefs:** Prompt injection via untrusted external text pasted into `oar/brief.md` could attempt to weaken review instructions. Keep `skills/oar/` read-only in CI or team setups.

---

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Instead, report vulnerabilities privately via **GitHub Private Vulnerability Reporting**:

1. Navigate to [**Security → Advisories → Report a vulnerability**](https://github.com/heyitsyajat/oar/security/advisories/new) on the repository.
2. Include:
   - Affected version and file/command (`bin/oar.js`, `skills/oar/SKILL.md`, `agents/*`, etc.)
   - Step-by-step reproduction instructions or proof-of-concept
   - Potential impact (e.g., path traversal, prompt-boundary bypass, command injection)

### Response Timeline

- **Initial acknowledgment:** within **48 hours**
- **Triage & severity assessment:** within **5 business days**
- **Fix & coordinated disclosure:** targeted within **14 days** for high/critical issues
