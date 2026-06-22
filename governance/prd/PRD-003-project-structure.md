---
title: "Project Structure & Growth Limits"
id: PRD-003
status: done
created: 2026-06-19
---

## Problem Statement

`vault/projects/` lacks structural governance. With no caps on file size, directory depth, or child count, project directories grow unbounded. The legacy Hermes v1.0 system proved this: one `insights.md` reached 647 lines / 50KB, burning tokens on every agent read and blocking human review. The old single `tasks.md` model adds no per-task traceability and does not scale.

Need a file-system architecture built on progressive disclosure — one that cannot bloat because growth is forced to be structured.

## Solution

Three coordinated artifacts define and enforce project structure:

1. **`vault/projects/AGENTS.md`** — agent guide for creating, modifying, decomposing project content.
2. **`governance/rules/RULE-004-project-structure.md`** — global rule listing all structural constraints.
3. **`.archgate/adrs/GEN-005-project-structure.md` + `.rules.ts`** — automated enforcement; all violations are hard errors.

### Growth Limits

| Constraint                    | Limit    | Scope                                                                                            |
| ----------------------------- | -------- | ------------------------------------------------------------------------------------------------ |
| Lines per markdown file       | 200      | Recursive under `P-###-*` and `IDEA-###-*`                                                       |
| Characters per markdown file  | 20,000   | Recursive under `P-###-*` and `IDEA-###-*`                                                       |
| Direct children per directory | 10       | Recursive (excludes `AGENTS.md`, `CLAUDE.md`, `INDEX.md`; excludes `tasks/` and `tasks/closed/`) |
| Max nesting depth             | 3 levels | From project root                                                                                |

### Task System

One file per task, with a central `KANBAN.md` orchestration file:

```
P-###-<slug>/
├── project.md          ← frontmatter: title, status, priority, codebases
├── AGENTS.md           ← project-level agent instructions
├── CLAUDE.md           ← redirect pointer (GEN-001)
├── tasks/
│   ├── INDEX.md        ← GEN-003 directory index
│   ├── KANBAN.md       ← orchestration view (Backlog / Active / Done)
│   ├── YYYY-MM-DD-<slug>.md  ← individual task files
│   └── closed/         ← completed task files moved here
├── prd/                ← (optional) project PRDs
└── handoff/            ← (optional) handoff documents
```

## User Stories

1. [x] As an operator, I want every project to start with a minimal mandatory structure (`project.md`, `AGENTS.md`, `CLAUDE.md`), so that projects are navigable from day one.
2. [x] As an agent, I want `project.md` frontmatter to follow a validated schema (`title`, `status`, `priority`, `created`, optional `codebases`), so that I can parse project metadata deterministically.
3. [x] As an operator, I want a hard cap on file size (200 lines OR 20,000 chars, whichever hits first) enforced recursively, so that no file becomes a token-burning blob like the legacy 647-line `insights.md`.
4. [x] As an operator, I want a hard cap of 10 direct children per directory (governance files excluded), so that directory sprawl is structurally impossible.
5. [x] As an operator, I want a 3-level nesting depth limit, so that agents cannot create deeply nested narrow trees.
6. [x] As an agent, I want each task to be its own file with structured frontmatter (`title`, `status`, `created`, optional `priority`, optional `source`), so that tasks are individually trackable and machine-parseable.
7. [x] As an operator, I want a `KANBAN.md` with Backlog/Active/Done sections to orchestrate tasks, so that the board is visible without parsing every task file.
8. [x] As an agent, I want completed tasks moved to `tasks/closed/`, so that the active task directory stays clean.
9. [x] As an agent, I want `tasks/` and `tasks/closed/` exempt from the 10-child cap, so that task accumulation doesn't hit artificial limits.
10. [x] As an operator, I want all structural violations to be hard errors in archgate, so that bloat is blocked at commit time rather than discovered later.
11. [x] As an agent, I want decomposition guidance with concrete examples (workshop project, engineering project) without mandated folder names, so that I can adapt structure to each project's domain.
12. [x] As an operator, I want the same growth limits applied to `IDEA-###-*` folders, so that ideas get the same structural hygiene as projects.

## Implementation Decisions

### Mandatory vs. Optional Files

- **Mandatory per project**: `project.md`, `AGENTS.md`, `CLAUDE.md` (GEN-001 already enforces the AGENTS.md + CLAUDE.md pair).
- **Optional**: `tasks/`, `prd/`, `handoff/`, and any project-specific folders agents create as needed.

### project.md Frontmatter Schema

```yaml
---
title: "Project Title"           # required, non-empty string
id: "P-###"                      # required, non-empty string
status: active                   # required, enum: active | paused | maintenance | archived
priority: normal                 # required, enum: high🔺 | normal | low🔻
created: 2026-06-19              # required, ISO date (YYYY-MM-DD)
codebases:                       # optional, array of paths starting with dev/
  - dev/my-codebase/AGENTS.md
---
```

- `next-task` is NOT a field — `tasks/KANBAN.md` is the sole source for "what's next."
- `codebases` entries must start with `dev/` to enforce the vault↔dev cross-reference pattern from PRD-001.

### Task File Shape

Task files use the `YYYY-MM-DD-<slug>.md` naming convention (matches RULE-002 handoff pattern). Archgate ADR GEN-004 update required to enforce this.

```yaml
---
title: "Implement auth flow"     # required, non-empty string
status: backlog                  # required, enum: backlog | active | done
created: 2026-06-19              # required, ISO date (YYYY-MM-DD)
priority: high                   # optional, enum: critical | high | normal | low
source: prd/P-001-PRD-001-auth.md  # optional, link to originating PRD/handoff
---
```

Body holds task description, acceptance criteria, notes. No prescribed body structure — agents adapt.

### KANBAN.md Format

```markdown
# [Project Name] Kanban

## 📋 Backlog
- 🔺[Task title](YYYY-MM-DD-slug.md)
- 🔻[Task title](YYYY-MM-DD-slug.md)

## 🔨 Active
- [Task title](YYYY-MM-DD-slug.md)

## ✅ Done
- [Task title](closed/YYYY-MM-DD-slug.md)
```

- Task entries are markdown links to the task file.
- Tasks within a column sort by priority descending; the emoji prefix marks priority (🔺 high, 🔻 low).
- Moving a task between columns means moving the link and updating the task file's `status` frontmatter.
- Done task files move to `tasks/closed/` and the link path updates.
- No archgate cross-validation between KANBAN.md and task frontmatter (future nightly cron).

### tasks/ Exemptions

- `tasks/` and `tasks/closed/` are exempt from the 10-child cap.
- The 200-line / 20,000-char per-file cap still applies to all task files.
- `tasks/INDEX.md` follows standard GEN-003 format.

### Project-Level AGENTS.md Template

Each project's `AGENTS.md` holds:
1. A one-line project description.
2. A read order (which files to read, in what sequence).
3. Hard rules specific to that project.
4. **Decomposition Rules**: a soft domain taxonomy and granularity preference (set via interview during the `create-project` workflow) to guide the decomposition skill.
5. Nothing else — the AGENTS.md is a doorway, not a content file.

Already capped at 2,500 characters by GEN-001.

### Decomposition Guidance

When a file exceeds 200 lines or 20K chars, agents extract content into a descriptive subdirectory. Husky pre-commit triggers this automatically. Agents should not prematurely optimize.

- **Ingestion**: Raw, unstructured notes (e.g. voice sessions) go to `RAW_INPUT.md`, a pure inbox.
- **Routing**: `INDEX.md` is the primary router, holding progressive-disclosure semantic summaries of all child files.
- **Processing**: the decomposition skill routes content from `RAW_INPUT.md` into existing child files via the `INDEX.md` map, guided by the taxonomy in `AGENTS.md`.

Folder names are NOT prescribed — agents pick names matching the domain or brainstorm with the user:

- **Workshop project**: `locked-sections/`, `exercises/`, `slide-decks/`
- **Engineering project**: `research/`, `specs/`, `architecture/`

### Scope of Growth Limits

- Apply to `P-###-*` and `IDEA-###-*` directory patterns under `vault/projects/`.
- Files directly in `vault/projects/` (AGENTS.md, INDEX.md) keep their existing rules (GEN-001, GEN-003).
- Governance files (AGENTS.md, CLAUDE.md, INDEX.md) don't count toward the 10-child cap but still face their own size constraints.

## Testing

### Automated Test Plan

- **File line cap**: a markdown file with 201 lines under a test project — expect hard error.
- **Char cap**: a markdown file under 200 lines but over 20,000 characters — expect hard error.
- **Children cap**: a project directory with 11 non-governance files — expect hard error. Then add an AGENTS.md (12 total) — expect pass (governance files excluded).
- **tasks/ exemption**: a `tasks/` directory with 15 task files — expect pass (exempt from child cap).
- **Depth cap**: a 4-level nested directory under a project — expect hard error.
- **Frontmatter validation**: a `project.md` with `status: invalid` — expect hard error. Cover all enum fields.
- **Task frontmatter validation**: a task file with `status: pending` — expect hard error.
- **IDEA folder coverage**: repeat key tests against an `IDEA-###-*` directory — expect same enforcement.

### Manual Verification

- [ ] Create a 201-line markdown file under a fixture project; run archgate; confirm hard error.
- [ ] Create a markdown file under 200 lines but over 20,000 chars; run archgate; confirm hard error.
- [ ] Create a project dir with 11 non-governance files; run archgate; confirm hard error. Add an AGENTS.md (12 total); rerun; confirm pass.
- [ ] Create a `tasks/` dir with 15 task files; run archgate; confirm pass.
- [ ] Create a 4-level nested dir under a project; run archgate; confirm hard error.
- [ ] Create a `project.md` with `status: invalid`; run archgate; confirm hard error. Repeat per enum field.
- [ ] Create a task file with `status: pending`; run archgate; confirm hard error.
- [ ] Repeat the line/char/children/depth tests under an `IDEA-###-*` dir; confirm identical enforcement.

## Out of Scope

- KANBAN.md ↔ task frontmatter consistency validation (future nightly cron).
- Automated task creation/promotion skills (`create-task`, `close-task`) — belong in workflow skill definitions.
- Task dependency tracking or Gantt-style scheduling.
- Project scaffold template (governance artifact, tracked in PRD-002 TODO #9).
- `vault/ideas/` directory structure (not yet created; rules apply when it is).

## Progress

- [x] RULE-004 project-structure rule authored.
- [x] GEN-005 ADR + `.rules.ts` enforcement implemented (all hard errors).
- [x] `vault/projects/AGENTS.md` agent guide written.
- [x] Growth limits (line, char, children, depth) enforced.
- [x] `project.md` frontmatter schema defined and validated.
- [x] Task file shape + `KANBAN.md` format defined.
- [x] `tasks/` and `tasks/closed/` exemptions wired into the children cap.
- [x] Decomposition guidance documented with domain examples.
- [x] `IDEA-###-*` coverage included in scope.
- [ ] GEN-004 update to enforce `YYYY-MM-DD-<slug>.md` task naming.

## Further Notes

- **Migration path**: imported Hermes v1.0 projects need manual decomposition to fit the new limits. No automated migration tool planned.
- **KANBAN.md not validated by GEN-003**: a separate orchestration file with its own format, not a directory index. It need not follow the `## 🗂️ Registry` structure.
- **Nightly cron for drift correction**: a future enhancement could scan task `status` frontmatter and reconcile with KANBAN.md placement. Not part of this PRD.

## Grill Session Decisions Log

| #   | Question                              | Decision                                                                 | Rationale                                                                          |
| --- | ------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| 1   | What files are mandatory per project? | `project.md`, `AGENTS.md`, `CLAUDE.md` — everything else optional        | Keeps project creation lightweight; GEN-001 already enforces AGENTS+CLAUDE pair    |
| 2   | project.md frontmatter schema?        | `title`, `status`, `priority`, `created`, optional `codebases`           | Essential metadata for agent parsing; codebases enables vault↔dev cross-references |
| 3   | Priority mechanism?                   | Named tiers: critical, high, normal, low                                 | Human-readable, agent-parseable, no ambiguous numbers                              |
| 4   | `next-task` field?                    | Removed — KANBAN.md is sole source                                       | Task board makes dedicated field redundant                                         |
| 5   | Per-file line cap?                    | 200 lines                                                                | Tight enough to catch bloat early (P004 insights.md was 647 lines)                 |
| 6   | Per-file char cap?                    | 20,000 characters, whichever hits first with line cap                    | Lines can be very long; need both dimensions                                       |
| 7   | Cap scope?                            | Recursive under project directories                                      | Prevents dodging by dumping content one level deeper                               |
| 8   | Children cap per directory?           | 10 (excluding governance files)                                          | Tighter than 15, forces more intentional organization                              |
| 9   | Children cap scope?                   | Recursive at every directory level                                       | Same anti-dodging logic as file cap                                                |
| 10  | Max nesting depth?                    | 3 levels from project root                                               | 10×10×10 = theoretical 1000 items; mirrors category→topic→detail mental model      |
| 11  | Governance files count toward cap?    | No — AGENTS.md, CLAUDE.md, INDEX.md excluded from children count         | They're mandatory boilerplate, not project content                                 |
| 12  | Archgate scan scope?                  | `P-###-*` and `IDEA-###-*` patterns only                                 | Files at vault/projects/ level have their own rules                                |
| 13  | Archgate severity?                    | All hard errors                                                          | No mercy — structural bloat is blocked at commit time                              |
| 14  | Task model?                           | One file per task in `tasks/` subdirectory                               | Individual traceability; prevents single-file bloat                                |
| 15  | Task orchestration?                   | Separate `KANBAN.md` file, not INDEX.md                                  | Keeps INDEX.md pure GEN-003; KANBAN is a different concern                         |
| 16  | GEN-003 compatibility?                | KANBAN.md is separate from INDEX.md                                      | Clean separation of concerns                                                       |
| 17  | Task file shape?                      | Structured frontmatter: title, status, created, optional priority/source | Machine-parseable, traceable back to PRDs/handoff                                  |
| 18  | Task naming?                          | `YYYY-MM-DD-<slug>.md`                                                   | Matches RULE-002 handoff pattern; natural chronological order                      |
| 19  | Done task handling?                   | Move to `tasks/closed/`, update KANBAN.md links                          | Frees active directory; progressive disclosure for completed work                  |
| 20  | tasks/ child cap?                     | Exempt — both tasks/ and tasks/closed/                                   | Task accumulation is by design; per-file cap is the right constraint               |
| 21  | KANBAN↔frontmatter consistency?       | No archgate validation; future nightly cron                              | Too complex for commit-time; treat frontmatter as source of truth                  |
| 22  | Decomposition guidance?               | Examples without mandated names — workshop + engineering projects        | Agent adapts folder structure to project domain                                    |
| 23  | Raw Input ingestion?                  | Dedicated `RAW_INPUT.md` inbox                                           | Separates fast unstructured dumping from the structured `INDEX.md`                 |
| 24  | Decomposition Routing?                | `INDEX.md` with semantic summaries                                       | Progressive disclosure: Agent reads index, picks the exact file it needs           |
| 25  | Multi-file decomposition threshold?   | Calculate char count of all flagged files                                | If < 50k, batch synthesize in memory. If >= 50k, process sequentially via INDEX.md |
| 26  | Decomposition initial guidance?       | Taxonomy/granularity interview via `create-project` saved to `AGENTS.md` | Provides the agent autonomous routing boundaries without rigid folder mandates     |
