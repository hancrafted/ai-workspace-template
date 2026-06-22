# RULE-006: Handoff Format

Handoffs move work between states: idea→project (Inbound), project→dev (Outbound), but also as session handoff to new or different AI Model with fresh context. One format governs all. Enforced by ADR `GEN-007`.

## 1. Targets and Scope

- Applies to every markdown file under any `handoff/` directory: `**/handoff/**/*.md`.
- Excludes `AGENTS.md`, `CLAUDE.md`, `INDEX.md`, `README.md`.

## 2. Frontmatter `[enforced]`

Every handoff opens with YAML frontmatter:

```yaml
---
title: "Handoff Title"     # required, non-empty
source: ...                # required — origin (idea bullet, PRD id, conversation)
type: Inbound              # required, enum: Inbound | Outbound | Session
created: YYYY-MM-DD        # required, ISO date
target: ...                # optional — destination (project id, dev codebase)
prd: ...                   # optional — [PRD-###](url) requirement source
project: ...               # required if project, optional for others — [P-###-<slub>](url to project's AGENTS.md)
---
```

- `type: Inbound` — work arriving at a project (e.g. `add-to-project` from an idea).
- `type: Outbound` — work leaving a project for a dev codebase (e.g. `handoff-to-dev`).

## 3. Body `[review]`

- State the ask, context, and acceptance signal. Terse, telegraphic (RULE-005 §6 style).
- Outbound handoffs reference the PRD (if any) as the requirement source.

## 4. Traceability `[review]`

- `handoff-to-dev` writes the file in the project's `handoff/` and links project↔dev via frontmatter both ways.
- `add-to-project` writes an Inbound handoff with `source` set to the originating idea.

## 5. Enforcement Summary

| Obligation                       | Owner                           |
| -------------------------------- | ------------------------------- |
| Frontmatter keys + `type` enum   | archgate `[enforced]` (GEN-007) |
| Body clarity, traceability links | human + AI `[review]`           |

Enforced by ADR `GEN-007` (`GEN-007-handoff.rules.ts`). All `[enforced]` violations are hard errors.
