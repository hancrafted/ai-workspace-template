# RULE-008: Link Integrity

Project docs reference each other and the wider workspace by relative path. When a file moves or is renamed, those references rot silently. This rule keeps outbound and within-project references resolvable. Enforced by ADR `GEN-009`.

## 1. Targets and Scope `[enforced]`

- Applies to every `.md` and `.yaml` file under `vault/projects/`.
- Checks **outbound** (references leaving the project) and **within-project** references.
- **Full scan**, not a changed-files delta: moving file A breaks a link in untouched file B, which a delta scan never sees. Cost is a filesystem stat + parse — no network, no LLM.
- Excludes `vault/projects/_archive/` entirely (archived projects are frozen, see RULE-004 §6).
- **Inbound** references (mostly from `dev/`) are out of scope — they belong to the future dev→project feedback skill.

## 2. What Is Checked `[enforced]`

| Reference kind | Resolution base | Example |
| :--- | :--- | :--- |
| Markdown inline link `[text](path)` / image `![alt](src)` | the containing file's directory | `[PRD](../prd/PRD-001.md)` |
| Frontmatter `codebases` | repo root, project root, or file dir | `dev/api/AGENTS.md` |
| Frontmatter `source` / `target` / `project` | repo root, project root, or file dir | `prd/P-001-PRD-001.md` |

A reference is **valid** when its target resolves to an existing file or directory under any allowed base. Markdown body links resolve strictly against the containing file's directory (standard markdown semantics).

### Skipped (never flagged)

- External URLs: `http(s)://`, `mailto:`, `tel:`.
- Pure anchors (`#section`) and query-only fragments.
- Links inside fenced code blocks (```` ``` ````) — these are examples, not live links.
- Targets containing whitespace or `<…>` placeholders (template prose, not paths).
- Bare frontmatter identifiers with no `/` — a PRD id, a project id, `INBOX.md` — are logical references (RULE-006), not paths.

## 3. Severity `[enforced]`

- **Warning, not error.** A broken reference logs a warning and the check still passes (exit 0).
- Rationale: a hard error on non-local or work-in-progress breakage manufactures pressure to `git commit --no-verify`, which violates AGENTS.md rule 8 and drops *all* enforcement. The `audit-project` skill plus its cron sweep is the cleanup engine; this rule is the surfacing signal.

## 4. Repair `[review]`

- Broken references are repaired by hand or surfaced by `audit-project` for proposed fixes.
- `archive-project` rewrites references to the `_archive/` path; `delete-project` tombstones them to the literal text `deleted project` (neither leaves a dangling link).

## 5. Enforcement Summary

| Obligation | Owner |
| --- | --- |
| Outbound + within-project links resolve (full scan) | archgate `[enforced]` (GEN-009) |
| `_archive/` and external URLs skipped | archgate `[enforced]` (GEN-009) |
| Repairing flagged links; deciding intent | human + AI `[review]` |

Enforced by ADR `GEN-009` (`GEN-009-link-integrity.rules.ts`). All `[enforced]` findings are **warnings** — surfaced, non-blocking.
