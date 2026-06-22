---
name: audit-project
description: Detect in-project doc-vs-reality drift and write a dated drift report. Use when the user wants to audit a project, check for stale docs, or detect drift.
argument-hint: "optional project id or folder (omit to audit all active projects)"
---

Detect drift between a project's docs and its own reality, and write a dated report. Judgment skill. It **proposes** changes — it never edits Protected paths, and (this slice) never auto-applies anything.

## Steps

### 1. Scope
If a project arg is given, audit that project. If omitted, audit every active project (`status != archived`) and produce one aggregated report.
Completion: target set resolved.

### 2. Detect in-project drift
Compare in-project docs vs in-project reality only (doc-vs-code drift is out of scope until the Dev slice):
- PRD `Progress` / story checkboxes vs the actual task files and `KANBAN.md`.
- `AGENTS.md` read-order / taxonomy vs the files that actually exist.
- `project.md` `status` plausibility vs activity.
Completion: concrete drift findings collected.

### 3. Write the dated report
Write `vault/reports/drift/YYYY-MM-DD-drift-report.md` (today's date; append-only — never overwrite a prior report). List numbered proposed changes, grouped by write authority:
- **Protected** (`governance/rules/`, `.archgate/`, `vault/skills/`): propose only — **never** applied by this skill.
- **Mutable** (PRDs, `vault/projects/`, other): propose only this slice. Auto-apply is a designed-in per-scope toggle that ships **OFF**.
Each proposal states: the file, the drift (doc claim vs observed reality), and the suggested change.
Completion: dated report written under `vault/reports/drift/`.

### 4. Guardrail
Any path you write (now the report; later, if a toggle is enabled, a Mutable fix) MUST pass through `scripts/protected-guard.ts` (`assertWritable`) — a Protected path hard-refuses. Never hand-edit a governance contract from this skill.
Completion: only the report was written; no Protected path touched.
