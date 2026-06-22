# RULE-005: PRD Quality Contract

PRDs are the primary LLM input for implementation and `/goal`. This rule defines a strict, layered quality contract. Tags mark the enforcement owner: **`[enforced]`** = archgate hard error (GEN-006); **`[review]`** = human-with-AI judgment, never linted.

## 1. Targets and Scope

- Applies recursively to every markdown file under any `prd/` directory: `**/prd/**/*.md`.
- Canonical directory is singular `prd/` (global: `governance/prd/`; project: `<project>/prd/`).
- One contract governs all PRDs, global and project-level.

## 2. Frontmatter `[enforced]`

Every PRD opens with YAML frontmatter:

```yaml
---
title: "PRD Title"        # required, non-empty
id: PRD-###               # required
status: wip               # required, enum: wip | ready | in-progress | done
created: YYYY-MM-DD        # required, ISO date
source: ...               # optional — originating idea/conversation/handoff
project: ...              # optional — [P-###-<slug>](markdown url to project's AGENTS.md)
---
```

- `status` lifecycle: `wip` (mid-authoring, may be incomplete) → `ready` (contract complete; the `/goal` consumption gate) → `in-progress` (implementing) → `done`.
- `/goal` consumes only `ready` or later.

## 3. Required Sections `[enforced]`

archgate checks heading **presence** only. Empty headers pass, so a `wip` snapshot is valid.

- `## Problem Statement`
- `## Solution`
- `## User Stories`
- `## Testing`
  - `### Automated Test Plan`
  - `### Manual Verification`
- `## Out of Scope`
- `## Progress`

Optional sections (allowed, not enforced): `## Implementation Decisions`, `## Open Questions` (expected while `wip`, removed by `ready`), `## Further Notes`.

Recommended order `[review]`: Problem Statement → Solution → User Stories → Implementation Decisions → Testing → Out of Scope → Progress → Open Questions. Not enforced; aids readability.

## 4. Checklists `[enforced]` (lenient)

In `## User Stories`, `### Manual Verification`, and `## Progress`: if the section holds list items, each item must be a markdown checkbox (`- [ ]` or `1. [ ]`). Empty sections pass.

- **User Stories** — numbered checklist, one story per line: `1. [ ] As an <actor>, I want <feature>, so that <benefit>`. Phrasing + coverage are `[review]`. Coverage standard: **complete but not verbose** — one story per distinct requirement, no near-duplicates.
- **Manual Verification** — checkbox steps a human runs to confirm outcomes: `- [ ] trigger X, expect Y`. Required because AI-written tests can pass while reinforcing a bad outcome.
- **Progress** — deliverable/milestone rollup (coarser than KANBAN tasks; orthogonal to acceptance). For project PRDs may link to KANBAN; for global PRDs it is the sole file-local build tracker.

## 5. Testing Contract `[review]`

- **Automated Test Plan** — behaviors and edge cases the implementation must cover with tests.
- **Manual Verification** — how a human confirms each outcome alone. At PRD time this declares intent; literal runnable scripts/sample artifacts are produced downstream during implementation and linked back.

## 6. Writing Style `[review]`

PRDs serve an LLM first. North star: **telegraphic but unambiguous.** Shorter is better; if a sentence reads clearly with fewer words, cut them.

- Active voice. One idea per sentence.
- Cut hedges/intensifiers: *just, simply, very, really, in order to*.
- Drop articles where meaning stays unambiguous.
- Prefer short Anglo-Saxon words over Latinate.
- No marketing adjectives.
- Table or list over paragraph for structured data.
- Define each jargon term once.

Examples:

| Verbose                                                         | Terse                             |
| --------------------------------------------------------------- | --------------------------------- |
| In order to ensure that the system is able to parse the file…   | To let the system parse the file… |
| This is a very important and critical requirement that we must… | Required: …                       |
| The agent should simply just read the configuration file.       | The agent reads the config file.  |

## 7. Authoring

- Use the `write-prd` skill (built via `/write-skill`). It synthesizes the current conversation into a compliant PRD, emits the full skeleton (empty headers allowed), embeds this style rubric, and self-validates with `archgate check`.
- `write-prd` is incremental — re-running updates the existing PRD (matched by `id`) instead of creating a duplicate.
- Mid-grilling: snapshot as `status: wip`, park gaps in `## Open Questions`.
- `to-prd` is retained only for external-issue-tracker publishing; it is not the workspace PRD path.

## 8. Enforcement Summary

| Obligation                                               | Owner                 |
| -------------------------------------------------------- | --------------------- |
| Frontmatter keys + `status` enum                         | archgate `[enforced]` |
| Required section headings present                        | archgate `[enforced]` |
| Checklist sections use checkboxes (if non-empty)         | archgate `[enforced]` |
| Story phrasing, coverage, prose terseness, section order | human + AI `[review]` |
| Verification soundness, edge-case coverage               | human + AI `[review]` |

Enforced by ADR `GEN-006` (`GEN-006-prd.rules.ts`). All `[enforced]` violations are hard errors blocking commit.
