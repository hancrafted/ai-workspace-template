---
title: "Project-State Lifecycle Skills"
id: PRD-006
status: ready
created: 2026-06-22
source: governance/prd/PRD-002-general-workflow.md
---

## Problem Statement

PRD-002 defines the general workflow's three states (Idea → Project → Dev) and defers "Project sub-workflow + project-state skills" to a separate PRD. The Idea-state slice shipped. The Project state has its static foundation (PRD-003: `project.md`, `tasks/`, `KANBAN.md`, growth limits, GEN-005) but **no lifecycle skills** — no way to resume a project, detect doc-vs-reality drift, repair link rot, or archive/delete a project safely. PRD-002's `update-project` also conflates two unrelated jobs (link maintenance vs dev→project feedback) under one name.

This slice delivers the Project-state lifecycle: the four non-blocked transitions, plus the governance they require. Blocked transitions stay out (`save-to-wiki` needs llm-wiki; `create-dev`/`handoff-to-dev` need `dev/AGENTS.md`).

## Solution

Four skills for the Project state, split by nature along the workspace's structure-vs-quality line:

| Skill | Nature | Form |
| --- | --- | --- |
| `continue-project` | judgment (what's next) | LLM skill |
| `audit-project` | judgment (drift) | LLM skill |
| `archive-project` | mechanical | thin skill over deterministic script |
| `delete-project` | mechanical | thin skill over deterministic script |

Deterministic checks live in archgate or scripts; only judgment lives in LLM skills. Link integrity becomes an archgate rule (not a skill). `update-project` is dissolved: its link half becomes the GEN-009 rule, its semantic half becomes `audit-project`, and its dev→project feedback half defers to the Dev slice.

No `WORKFLOW-002-project.md` sub-workflow yet — the four transitions are generic and would only duplicate the general diagram. Progressive disclosure earns its keep when domain-specific sub-flows (e.g. voice → decomposition) appear; that is the trigger to create it.

## User Stories

1. [ ] As an operator, I want `continue-project` to resume from a handoff I reference (else propose the next unblocked task), so that I pick up project work where it naturally paused.
2. [ ] As an agent, I want an optional `depends-on` task field, so that `continue-project` deterministically skips blocked tasks.
3. [ ] As an operator, I want `audit-project` to detect in-project doc-vs-reality drift and write a dated report, so that stale PRDs/AGENTS.md/project.md surface without my reading every file.
4. [ ] As an operator, I want `audit-project` to never modify protected paths (rules, archgate, skills) and to only propose changes to mutable paths for now, so that a stochastic skill cannot corrupt governance contracts.
5. [ ] As an operator, I want link integrity enforced as an archgate warning (full scan, outbound + within project), so that broken references surface at push time without bricking unrelated commits.
6. [ ] As an operator, I want `archive-project` to move a project to `_archive/`, flip its status, and rewrite inbound references, so that inactive projects leave the active path without breaking links.
7. [ ] As an operator, I want `_archive/` exempt from archgate enforcement, so that I can archive a sprawling project without first cleaning it to spec.
8. [ ] As an operator, I want `delete-project` to be a deterministic script that previews, confirms, deletes, and tombstones references as "deleted project", so that deletion is safe, testable, and distinguishable from accidental breakage.
9. [ ] As an operator, I want a vitest toolchain, so that destructive scripts have a deterministic regression guard as the script surface grows.
10. [ ] As an agent, I want `create-project`/`add-to-project` corrected to write `handoff/` (not `handoffs/`), so that handoffs land where GEN-007 validates them.

## Implementation Decisions

### `continue-project` (LLM skill, transient)

- Always reads project `AGENTS.md` + `project.md`.
- **Handoff-driven (usual):** operator references a handoff → read it, determine where that work stands, propose continuation.
- **Task-proposal (fallback, no handoff):** read `tasks/KANBAN.md`, propose the next task — highest priority, unblocked.
- Output is transient chat. Writes nothing.

### `depends-on` task field

- New optional task frontmatter: `depends-on: [YYYY-MM-DD-slug.md, ...]`. Stores **basename only** (path-independent — survives the move to `tasks/closed/`).
- Resolver globs `tasks/**/<basename>`. Task is **unblocked** when every `depends-on` target is `status: done`.
- Enforced by **GEN-005** (existing task-frontmatter owner): **existence-only** — a dangling reference is a hard error. **No cycle detection** (disproportionate machinery; promote later if it bites).

### `audit-project` (LLM skill)

- **Compares in-project docs vs in-project reality only:** PRD `Progress`/story checkboxes vs task files & KANBAN; `AGENTS.md` read-order/taxonomy vs actual files; `project.md` status plausibility. Dev-implementation drift (doc vs code) defers to the Dev slice.
- **Invocation:** optional project arg. Given → audit that project. Omitted → audit all active projects (`status != archived`), one aggregated report.
- **Output:** numbered list of proposed changes, grouped by scope (Protected vs Mutable), written to `vault/reports/drift/YYYY-MM-DD-drift-report.md`.
- **Two-tier write authority:**
  - **Protected** (`governance/rules/`, `.archgate/`, `vault/skills/`): propose-in-report only, **never** applied.
  - **Mutable** (PRDs, `vault/projects/`, other): propose-only this slice; auto-apply+commit is a **designed-in toggle, OFF by default**, flipped per-scope once trusted.
- **Enforcement of protection is script-guarded, not archgate** (archgate validates state, not authorship). All writes route through a `protected-guard` script that hard-refuses paths in a `protected-paths` manifest. The future auto-commit path passes the same guard.

### Link integrity → `RULE-008` + `GEN-009` (new pair)

- **Scope:** outbound + within-project links across `vault/projects/**/*.{md,yaml}` (markdown relative links + frontmatter cross-refs: `codebases`, `source`, `target`). Inbound dropped (most come from `dev/`; handled by the future dev→project skill). External `http(s)` URLs skipped.
- **Severity: warning.** Decisive reason: a hard error on non-local/WIP breakage manufactures pressure to `git commit --no-verify`, which violates AGENTS.md rule 8 and drops *all* enforcement. The audit skill + cron is the cleanup engine.
- **Full scan**, not delta — the signature failure (moving file A breaks a link in untouched file B) is invisible to a changed-files-only scan. Cost is trivial (filesystem stat + parse; no network, no LLM).
- Skips `vault/projects/_archive/`.

### `archive-project` (deterministic script + thin skill)

- Move `vault/projects/P-###-<slug>/` → `vault/projects/_archive/P-###-<slug>/`. Flip `project.md` `status: archived`.
- Rewrite all inbound references to the new `_archive/` path (shared `project-refs` scan). Move the `INDEX.md` entry to an "Archived" subsection (kept, not deleted).
- **No confirmation** — non-destructive, reversible by manual unarchive.
- `_archive/` is excluded from all archgate project rules (growth limits, GEN-009, frontmatter). `archive-project` validates at archive time; manual unarchive re-validates.

### `delete-project` (deterministic, testable script + thin skill)

- Script: validate project exists → preview (folder/files + references to tombstone) → require explicit confirmation → delete folder → tombstone references → remove `INDEX.md` entry.
- **Tombstone:** every inbound reference replaced in-place with literal text `deleted project` (not a live link) — signals deliberate deletion and keeps GEN-009 silent (no dangling link).
- **Stopgap guard:** refuse if `project.md` lists `codebases:` (dev cascade unimplemented).
- Committed files remain recoverable via git history; only uncommitted work is truly lost — stated in the skill.
- Shares the `project-refs` scan with `archive-project` (find refs once; archive rewrites, delete tombstones).

### Supporting

- **Scripts:** `scripts/*.ts` (TS, run via vitest/tsx). New: `archive-project`, `delete-project`, shared `project-refs`, `protected-guard`. Existing `validate-commit.js` unchanged.
- **vitest** added as dev dependency; tests cover the mechanical seams. Manual fixture verification stays mandatory (vitest guards regressions; human signs off).
- **`vault/reports/` + `vault/reports/drift/`** scaffolded with `AGENTS.md` + `CLAUDE.md` + INDEX registration. Outside `vault/projects/`, so GEN-005 caps do not apply (reports may run long).
- **`protected-paths` manifest** lists Protected globs; read by `protected-guard`.
- **Doc fixes:** PRD-002 diagram + `WORKFLOW-001-general` rename `update-project`→`audit-project` on the Project→Project arrow, note dev→project feedback as a separate future skill; `create-project`/`add-to-project` `handoffs/`→`handoff/`.

## Testing

### Automated Test Plan

- **`depends-on` existence:** task with a dangling `depends-on` basename → GEN-005 hard error; valid reference (in `tasks/` or `tasks/closed/`) → pass.
- **GEN-009 link warning:** project file with a broken outbound/within link → warning (not error); valid links → clean. A move that breaks a link in an untouched file is caught (full scan).
- **`_archive/` exemption:** an oversized/limit-violating project under `_archive/` → no GEN-005/GEN-009 violations.
- **`archive-project` script:** moves folder, flips status, rewrites inbound refs to `_archive/` path, moves INDEX entry. Fixture asserts final tree + reference contents.
- **`delete-project` script:** previews; refuses on `codebases:` present; on confirm deletes folder, tombstones refs to `deleted project`, removes INDEX entry. Fixture asserts no dangling links remain.
- **`protected-guard`:** write to a Protected path → refused; write to a Mutable path → allowed.
- **`project-refs` scan:** finds all references to a project across the workspace (markdown links + frontmatter).

### Manual Verification

- [ ] Reference a handoff, run `continue-project`; expect a continuation proposal for that handoff's work.
- [ ] Run `continue-project` with no handoff; expect the top-priority unblocked Backlog task proposed.
- [ ] Add a task with `depends-on` a not-done task; run archgate; expect no error if target exists, hard error if basename dangles.
- [ ] Run `audit-project` on a project whose PRD checkbox claims done but task is open; expect drift listed in a dated report under `vault/reports/drift/`.
- [ ] Confirm the report groups proposals Protected vs Mutable and proposes (never applies) Protected changes.
- [ ] Break an outbound link in a project; run `archgate check`; expect a warning, not a blocked commit.
- [ ] Run `archive-project`; expect the folder under `_archive/`, `status: archived`, inbound links rewritten, INDEX entry under "Archived".
- [ ] Put a limit-violating file under an `_archive/` project; run archgate; expect no violation.
- [ ] Run `delete-project` on a fixture; confirm preview + prompt, folder gone, references show `deleted project`, INDEX entry removed.
- [ ] Run `delete-project` on a project with `codebases:`; expect refusal.
- [ ] Run `npm test` (vitest); expect script seam tests green.

## Out of Scope

- **Dev cascade in `delete-project`** — OPEN, to be grilled when `dev/` is scaffolded. Stopgap: refuse on `codebases:` present.
- **dev→project feedback skill** (the other half of old `update-project`) — defers to the Dev slice; arrives with dev-implementation drift in `audit-project`.
- **`audit-project` auto-apply/commit** — designed-in toggle, ships OFF.
- **`WORKFLOW-002-project.md`** — deferred until a complex project sub-flow warrants progressive disclosure.
- **Cron wiring for `audit-project`** — harness config; skill is built cron-ready, job not wired here.
- **`depends-on` cycle detection** — existence-only for now.
- **Inbound link checking** — handled by the future dev→project skill.
- **Unarchive skill** — manual/ad-hoc.
- **`save-to-wiki`, `create-dev`, `handoff-to-dev`** — blocked (llm-wiki / `dev/AGENTS.md`).

## Progress

- [ ] `RULE-008-link-integrity` + `GEN-009-link-integrity` (+ `.rules.ts`): warning, full scan, out+within, skip `_archive/`.
- [ ] GEN-005 / RULE-004 amend: `depends-on` field (existence check); `_archive/` exemption.
- [ ] `vault/reports/` + `drift/` scaffolding + INDEX registration.
- [ ] `protected-paths` manifest + `protected-guard` script.
- [ ] `project-refs` shared scan script.
- [ ] `archive-project` script + skill.
- [ ] `delete-project` script + skill (preview/confirm/tombstone/codebases-refusal).
- [ ] `continue-project` skill.
- [ ] `audit-project` skill (in-project drift, two-tier, dated report).
- [ ] vitest toolchain + script seam tests.
- [ ] Doc fixes: PRD-002 + WORKFLOW-001 rename; `handoffs/`→`handoff/` in two idea-state skills.
- [ ] Register new skills in `vault/skills/INDEX.md`; symlink to agent runtimes.

## Further Notes

- **Confirm archgate warning-severity + changed-file APIs** during implementation (load `@cli-reference` rules-authoring before writing `GEN-009.rules.ts`). Hybrid git-diff severity was considered and rejected.
- **Architectural through-line:** deterministic ops → archgate rules or scripts (testable); judgment → LLM skills. `archive`/`delete` are thin skills over scripts; `continue`/`audit` are genuine LLM skills.
- **Vertical-slice testing needs a real project** — exercise the four skills against a project created via `create-project`.

## Grill Session Decisions Log

| # | Question | Decision | Rationale |
|---|----------|----------|-----------|
| 1 | `WORKFLOW-002-project.md` now? | **Defer** | 4 generic transitions would only duplicate the general diagram; progressive disclosure waits for complex sub-flows (voice) |
| 2 | `continue-project` reads? | **AGENTS.md + project.md always; handoff-driven, else next task** | Handoff is the natural resumption unit; mirrors `continue-dev` |
| 3 | "Unblocked" representation? | **New `depends-on` task field** | Deterministic readiness over guesswork |
| 4 | `depends-on` enforcement? | **Existence-only; no cycle detection** | Closes the real failure (dangling ref) cheaply; cycles rare/visible |
| 5 | `update-project` scope? | **Split: link rule + `audit-project`; dev-feedback deferred** | Merging unrelated jobs was the bloat |
| 6 | Link scan scope? | **Out + within only** | Inbound comes from dev; handled by future dev skill |
| 7 | Deterministic vs semantic? | **Deterministic → archgate; semantic → skill** | Maps to structure-vs-quality line |
| 8 | Link-check cost? | **Trivial; full scan** | Filesystem stat + parse, no network/LLM; delta misses move-breaks-B |
| 9 | Link rule severity? | **Warning** | Hard error drives `--no-verify`, violating rule 8 and dropping all enforcement |
| 10 | `audit-project` compares? | **In-project only** | Dev not scaffolded; doc-vs-code defers |
| 11 | Drift handling? | **Two-tier; Protected propose-only, Mutable propose-now/auto-later** | LLM cannot judge which side is truth; never auto-edit governance |
| 12 | Protected list enforcement? | **Script-guarded (manifest + write-wrapper)** | Archgate can't detect authorship; guarantee must be deterministic |
| 13 | Report location? | **`vault/reports/drift/YYYY-MM-DD-drift-report.md`** | Dated; outside GEN-005 caps |
| 14 | `audit-project` name/scope? | **`audit-project`, optional project arg** | One skill for manual spot-check + nightly sweep |
| 15 | Enforce `_archive/`? | **Exclude entirely** | Else limit-violating projects become un-archivable |
| 16 | Archive reference fixing? | **Deterministic grep+rewrite to `_archive/` path** | Knowable, mechanical, auto-safe; shares scan with delete |
| 17 | Delete reference handling? | **Tombstone to `deleted project` (plain text)** | Marks deliberate deletion; keeps GEN-009 silent |
| 18 | Delete + cascade? | **Deterministic script; cascade OPEN (defer to dev grill); refuse on `codebases:`** | Testable destructive op; cascade needs dev scaffolding first |
| 19 | Script testing? | **vitest + mandatory manual fixture run** | Script surface will grow; vitest is the long-run choice |
| 20 | Link governance packaging? | **New `RULE-008`/`GEN-009`; `depends-on`+`_archive` amend RULE-004/GEN-005** | One concern per RULE+GEN pair, per precedent |
