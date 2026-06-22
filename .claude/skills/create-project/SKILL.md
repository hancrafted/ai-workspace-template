---
name: create-project
description: Promote an idea to a new project scaffolded per RULE-004. Use when the user wants to turn an idea into a project, start a new project, or scaffold a project.
argument-hint: "idea number or title"
---

Scaffold a new `P-###-<slug>` project from an idea. The structure contract is `governance/rules/RULE-004-project-structure.md` — read it; do not restate it here. Also read `vault/projects/AGENTS.md`.

## Steps

### 1. Locate the idea and assign an ID
Read the target idea in `vault/INBOX.md`. Scan `vault/projects/` for the highest `P-###`; the new ID is the next number. Derive a kebab `<slug>` from the idea title.
Completion: `P-###-<slug>` chosen, not colliding with an existing folder.

### 2. Scaffold per RULE-004
Create `vault/projects/P-###-<slug>/` with everything RULE-004 mandates: `project.md` (valid frontmatter — `title`, `id`, `status: active`, `priority`, `created` today), `AGENTS.md`, `CLAUDE.md` (redirect), and `tasks/` (with `INDEX.md` + `KANBAN.md`). Create `prd/` and `handoffs/` as needed.
Seed `project.md` body and `AGENTS.md` from the idea's title, `description`, `context`, and `decisions`.
Completion: folder exists and satisfies RULE-004.

### 3. Register and promote
Add a folder entry for the project in `vault/projects/INDEX.md` (GEN-003 format). Remove the promoted idea from `vault/INBOX.md` and renumber.
Completion: project indexed; idea gone from the inbox.

### 4. Validate
Run `archgate check`. Fix any violation in the new project. Re-run until green.
Completion: `archgate check` reports zero violations.
