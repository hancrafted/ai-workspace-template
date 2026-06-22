# Agent Guide: Projects and Ideas

This guide governs the creation, structure, and lifecycle of projects and ideas in the `vault/projects/` directory.

## 1. Directory Structure
All projects must start with this structure:
- `project.md`: Frontmatter metadata (`id`, `title`, `status`, `priority`, `created`, optional `codebases` array linking to `dev/<name>/AGENTS.md`).
- `AGENTS.md`: Doorway containing project description, read order, and project-specific rules.
- `CLAUDE.md`: Redirect pointer to `AGENTS.md` (GEN-001).

Format for `project.md` frontmatter:
```yaml
---
title: "Project Title"
id: "P-###"
status: active # active | paused | maintenance | archived
priority: normal # high🔺 | normal | low🔻
created: YYYY-MM-DD
codebases:
  - [dev project name](Link to AGENTS.md of dev project)
---
```

## 2. Growth Limits (Recursive)

> Do not prematurely decompose, npm run verify will inform you on violations.

- **Line Count**: Markdown files must not exceed 200 lines.
- **Char Count**: Markdown files must not exceed 20,000 characters.
- **Direct Children**: Directories must not exceed 10 direct children (excluding `INDEX.md`, `AGENTS.md`, `CLAUDE.md`, and any files/folders under `tasks/` or `tasks/closed/`).
- **Depth Limit**: Directories must not nest deeper than 3 levels from the project root.

## 3. Tasks System
Tasks live inside the `tasks/` subdirectory:
- `tasks/INDEX.md`: GEN-003 directory index.
- `tasks/KANBAN.md`: Board containing `📋 Backlog`, `🔨 Active`, and `✅ Done` lists of task links, sorted descending by priority emoji prefixes (`🔺` for high, `🔻` for low).
- `tasks/YYYY-MM-DD-<slug>.md`: Individual task files. Move completed tasks to `tasks/closed/`.

Format for task file frontmatter:
```yaml
---
title: "Task Description"
status: backlog # backlog | active | done
created: YYYY-MM-DD
priority: high # critical | high | normal | low
source: path/to/originating-prd
---
```

## 4. Decomposition
When files/folders exceed growth limits, decompose them. Do not prematurely optimize; brainstorm actively with the human operator.
Folder names should match the domain (e.g. `research/`, `slide-decks/`).
