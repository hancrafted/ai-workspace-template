---
id: GEN-005
title: Project Structure and Growth Limits
domain: general
rules: true
files: ["vault/projects/**/*"]
---

# Project Structure and Growth Limits

## Context

Without structured limits, project directories and markdown files inside the workspace grow unboundedly (e.g. the Hermes v1.0 `insights.md` bloat to 647 lines / 50KB). Large, monolithic files consume excessive tokens on every agent read and are difficult for humans to review. Additionally, the lack of a standardized task structure makes task lifecycle tracking inconsistent and hard to parse. 

We need a progressive disclosure architecture that limits file size and folder width, forcing structural decomposition, alongside a standardized task system using individual task files and a central Kanban file.

## Decision

We establish strict limits on file sizes and directory layout inside project folders (`P-###-*` directories). Ideas are not folders — they are bullets in `vault/INBOX.md`, governed by `GEN-008-idea`, and are out of scope here:

1. **Growth Limits**:
   - Max 200 lines per markdown file.
   - Max 20,000 characters per markdown file.
   - Max 10 direct children per directory (excluding `AGENTS.md`, `CLAUDE.md`, `INDEX.md`, and any files/folders within `tasks/` or `tasks/closed/`).
   - Max 3 nesting levels from the project folder root.

2. **Project Scaffolding**:
   - Every project folder must contain `project.md`, `AGENTS.md`, and `CLAUDE.md`.
   - `project.md` must have valid metadata matching the defined YAML schema.

3. **Tasks System**:
   - Decentralized tasks (one file per task) named `YYYY-MM-DD-<slug>.md` located inside `tasks/` (exempt from child count cap).
   - Task orchestration via `tasks/KANBAN.md` with three columns: Backlog, Active, Done.
   - Completed tasks moved to `tasks/closed/` (exempt from child count cap).
   - Optional `depends-on` task field: a list of **task basenames** (path-independent, survives the move to `tasks/closed/`). Enforced **existence-only** — a basename resolving to no task in `tasks/` or `tasks/closed/` is a hard error. No cycle detection.

4. **Archived Projects**:
   - Projects under `vault/projects/_archive/` are **frozen and fully exempt** from these limits and from GEN-009 link integrity, so a limit-violating project remains archivable. `archive-project` validates at archive time.

## Do's and Don'ts

### Do

- Do decompose files and folders immediately once they approach the line, character, or child caps.
- Do keep `project.md` metadata updated with valid fields, statuses, priorities, and relative codebase links.
- Do sort tasks in `KANBAN.md` columns by priority in descending order using emoji prefixes (`🔺` and `🔻`).

### Don't

- Don't bypass limits by creating deeply nested, arbitrary directory structures (capped at 3 levels).
- Don't skip creating `project.md`, `AGENTS.md`, or `CLAUDE.md` in any project folder.
- Don't use non-relative paths in `codebases` lists; they must start with `dev/` and point to `AGENTS.md` of the dev codebase.

## Consequences

### Positive

- Token consumption is kept low because agent reads are restricted to small, targeted files.
- Human readability and code reviews are greatly simplified.
- Tasks are easily queryable and parseable.

### Negative

- Agents must perform minor extra work to decompose and orchestrate directories.
- Minor overhead to manage task file moves and Kanban state.

## Compliance and Enforcement

Compliance will be strictly enforced at commit-time using `archgate` rules configured in `GEN-005-project-structure.rules.ts`. Violations are hard errors that reject commits.

## References

- [RULE-004: Project Structure and Growth Limits](../../governance/rules/RULE-004-project-structure.md)
