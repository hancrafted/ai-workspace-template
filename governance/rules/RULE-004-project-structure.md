# RULE-004: Project Structure and Growth Limits

This rule defines the mandatory structural layout, growth constraints, and task management model for all project folders.

## 1. Targets & Scope
This rule applies recursively to:
- All project folders matching `vault/projects/P-###-*`

## 2. Growth Limits
To prevent token-burning file bloat and unreviewable directory sprawl, the following physical limits are strictly enforced:

| Dimension               | Limit             | Details / Scope                                                                                                                        |
| :---------------------- | :---------------- | :------------------------------------------------------------------------------------------------------------------------------------- |
| **Lines per file**      | 200 lines         | Cap applies to all markdown files recursively.                                                                                         |
| **Characters per file** | 20,000 characters | Cap applies to all markdown files recursively.                                                                                         |
| **Direct children**     | 10 items          | Cap per directory recursively. Excludes `AGENTS.md`, `CLAUDE.md`, `INDEX.md`, and files/subfolders within `tasks/` or `tasks/closed/`. |
| **Nesting depth**       | 3 levels          | Maximum folder levels from the project root (e.g., `P-001/L1/L2/L3` is allowed, `P-001/L1/L2/L3/L4` is blocked).                       |

## 3. Project Scaffolding
Every project or idea directory must contain the following core files at its root:
1. **`project.md`**: Frontmatter metadata file.
2. **`AGENTS.md`**: High-level orientation containing project description, read order, and project-specific instructions (limited to 2,500 chars by GEN-001).
3. **`CLAUDE.md`**: Redirect pointer to `AGENTS.md` (required by GEN-001).

### `project.md` Frontmatter Schema
The `project.md` file must start with valid YAML frontmatter using these fields:
```yaml
---
title: "Project Title"           # required, non-empty string
id: "P-###"                      # required, non-empty string matching project/idea ID
status: active                   # required, enum: active | paused | maintenance | archived
priority: normal                 # required, enum: high🔺 | normal | low🔻
created: YYYY-MM-DD              # required, ISO date format
codebases:                       # optional, list of relative paths to codebase agent files
  - dev/my-codebase/AGENTS.md
---
```

## 4. Task Management System
Task tracking is decentralized, with one file per task located inside a `tasks/` subdirectory.

### Directory Layout
```
P-###-<slug>/
├── project.md
├── AGENTS.md
├── CLAUDE.md
└── tasks/
    ├── INDEX.md        ← GEN-003 compliant directory index
    ├── KANBAN.md       ← Orchestration board
    ├── YYYY-MM-DD-<slug>.md  ← Individual task files
    └── closed/         ← Completed task files
└── prd/                ← Product requirement documents generated via the write-prd skill
└── handoff/            ← Handoffs generated via the to-handoff skill
```

### Task File Schema
Task files must be named `YYYY-MM-DD-<slug>.md` (e.g. `2026-06-19-implement-auth.md`) and must contain the following frontmatter:
```yaml
---
title: "Task Description"        # required, non-empty string
status: backlog                  # required, enum: backlog | active | done
created: YYYY-MM-DD              # required, ISO date format
priority: normal                 # optional, enum: critical | high | normal | low
source: prd/P-001-PRD-001.md     # optional, path to originating requirement
depends-on:                      # optional, list of task basenames this task waits on
  - 2026-06-19-implement-auth.md
---
```

### `depends-on` (optional)

- Lists the tasks that must complete before this one is workable. **Stores basenames only** (`YYYY-MM-DD-<slug>.md`) — never paths, so a reference survives the file's move into `tasks/closed/`.
- A task is **unblocked** when every `depends-on` target has `status: done`. `continue-project` uses this to skip blocked tasks deterministically.
- Enforced by GEN-005 as **existence-only**: a basename that resolves to no task in `tasks/` or `tasks/closed/` is a hard error. **No cycle detection** (disproportionate; promote later if it bites).

### `KANBAN.md` Board
The `KANBAN.md` file acts as the project board:
- Must contain exactly three sections: `## 📋 Backlog`, `## 🔨 Active`, and `## ✅ Done`.
- Tasks under each section must be listed as relative markdown links.
- Tasks within a column must be sorted in descending priority order. High priority is prefixed with `🔺`, and low priority with `🔻` (e.g., ` - 🔺[Title](file.md)`).
- When a task is marked `done`, its file must be physically moved to `tasks/closed/` and its `KANBAN.md` link updated.

### Exemptions
- The `tasks/` and `tasks/closed/` subdirectories are completely exempt from the 10-child cap, allowing tasks to accumulate naturally.
- The 200-line and 20,000-character caps still apply to all individual task files.

## 5. Progressive Decomposition
If any file or directory exceeds these limits, the agent must immediately decompose it by extracting sections into a new sub-folder.
- Brainstorm folder naming actively with the human operator to match the project's domain.
- Do not prematurely optimize directory structure; only split when limits are approached.

## 6. Archived Projects (`_archive/`)
Archived projects live under `vault/projects/_archive/P-###-<slug>/` and are **frozen and fully exempt** from workspace enforcement.
- The entire `vault/projects/_archive/` subtree is exempt from: growth limits & task schema (GEN-005), link integrity (GEN-009), file/folder naming (GEN-004), allowed file types (GEN-002), and INDEX completeness (GEN-003 — `_archive` is never demanded as an entry).
- Rationale: a sprawling, limit-violating project must be archivable without first cleaning it to spec; otherwise it can never leave the active path. The `_archive` wrapper folder itself cannot satisfy the `P-###` naming rule, so the tier must be exempt by design.
- `archive-project` validates the project at archive time; a manual unarchive re-validates on the way back in.
