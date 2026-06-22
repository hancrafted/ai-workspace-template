---
id: GEN-009
title: Link Integrity
domain: general
rules: true
files: ["vault/projects/**/*.md", "vault/projects/**/*.yaml"]
---

# Link Integrity

## Context

Project docs reference each other and the wider workspace by relative path (markdown links and frontmatter cross-refs like `codebases`, `source`, `target`, `project`). When a file moves or is renamed, those references rot silently. The signature failure is non-local: moving file A breaks a link in an untouched file B. A changed-files delta scan never sees B, so the breakage ships.

This is a deterministic, mechanical check — a path either resolves on disk or it does not — so it belongs in archgate, not an LLM skill (the workspace determinism boundary: deterministic → rule/script; judgment → skill).

## Decision

Enforce reference resolvability across `vault/projects/` as an archgate rule:

1. **Full scan.** Enumerate every `.md`/`.yaml` file under `vault/projects/` on every run, independent of git diff. Cost is a filesystem stat + parse; no network, no LLM.
2. **Scope: outbound + within-project.** Markdown inline links/images, plus frontmatter `codebases`/`source`/`target`/`project`. Inbound references (mostly from `dev/`) are out of scope — owned by the future dev→project feedback skill.
3. **Severity: warning.** A broken reference is reported as a warning; the check still passes. A hard error would manufacture `git commit --no-verify` pressure, violating AGENTS.md rule 8 and dropping all enforcement.
4. **Skip:** `vault/projects/_archive/`, external URLs (`http(s)`, `mailto`, `tel`), pure anchors, fenced code blocks, and whitespace/`<…>` placeholders.
5. **Resolution.** Markdown body links resolve against the containing file's directory. Frontmatter path refs resolve against any of: file dir, project root, or repo root (valid if any resolves) — this absorbs both repo-root-relative `codebases` and project-relative `source` without false positives. Only frontmatter values that **look like paths** (contain `/`) are checked; bare identifiers (a PRD id, a project id, `INBOX.md`) are logical references per RULE-006, not paths, and are skipped.

## Do's and Don'ts

### Do

- Do keep relative links pointing at files/dirs that exist; fix or remove rot when the warning surfaces.
- Do let `archive-project`/`delete-project` rewrite or tombstone references mechanically — never hand-edit en masse.
- Do treat the warning as the surfacing signal and `audit-project` as the cleanup engine.

### Don't

- Don't escalate this to an error severity — it would drive `--no-verify` and defeat the whole enforcement layer.
- Don't add inbound-link checking here (it lives with the future dev→project skill).
- Don't scan `_archive/` — archived projects are frozen and exempt.

## Consequences

### Positive

- Broken references surface at push time across the whole project tree, including non-local move-breaks-B failures.
- Non-blocking, so unrelated commits and WIP are never bricked by a stale link elsewhere.

### Negative

- A full scan re-parses all project files each run (cheap, but not free).
- Warnings can accumulate unattended; the `audit-project` cron sweep is the mitigation.

## Compliance and Enforcement

Enforced by `GEN-009-link-integrity.rules.ts`. Findings are **warnings** (exit 0) — surfaced in `archgate check` output but non-blocking.

## References

- [RULE-008: Link Integrity](../../governance/rules/RULE-008-link-integrity.md)
