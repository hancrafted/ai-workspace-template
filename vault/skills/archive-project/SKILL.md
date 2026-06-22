---
name: archive-project
description: Archive a project — move it to _archive/, flip status, rewrite inbound references. Use when the user wants to archive, shelve, or retire a project.
argument-hint: "project id or folder (P-###-slug)"
---

Archive an inactive project. Mechanical and deterministic — `scripts/archive-project.ts` does the work; this skill runs it and reports. Non-destructive and reversible by manual unarchive. No confirmation needed.

## Steps

### 1. Identify the project
Resolve the target to a `P-###-<slug>` folder (the user may give the id `P-###` or the full name). If ambiguous, ask.
Completion: one active project selected.

### 2. Run the archive script
From the workspace root run:
```bash
npx tsx scripts/archive-project.ts <P-###-slug>
```
It moves the folder to `vault/projects/_archive/`, flips `project.md` status to `archived`, rewrites inbound references to the `_archive/` path, and moves the INDEX entry to the Archived section. References inside Protected paths (`governance/rules/`, `.archgate/`, `vault/skills/`) are reported, not modified — fix those by hand if the summary lists any.
Completion: script exits 0; summary reviewed.

### 3. Validate and commit
Run `archgate check` (the archived tree is exempt; the inbound rewrites must stay clean). Commit per RULE-001.
Completion: `archgate check` green.
