---
title: PRD Quality Contract & Governance
id: PRD-000
status: done
created: 2026-06-20
---

## Problem Statement

PRDs are the primary input to LLM implementation, yet they have no quality contract. Structure varies file to file. Prose runs verbose, burning tokens and human review time. No machine-readable readiness signal exists, so an agent can't tell a draft from an implementation-ready spec. Worst: tests are AI-written, so they can pass while reinforcing a bad outcome — and no human-runnable verification path exists. Result: inconsistent, hard-to-parse, unverifiable PRDs.

## Solution

A strict, layered PRD contract.

- **Structure** — archgate enforces a fixed section skeleton, valid frontmatter, and checklist shape. Dumb 1/0 checks, all hard errors.
- **Quality** — terse-style rubric owned by the `write-prd` skill plus human-with-AI review. Never enforced by a linter.
- **Verification** — every PRD declares both an automated test plan and a human-runnable manual checklist.
- **Authoring** — `write-prd` skill emits and incrementally updates compliant PRDs, including `wip` snapshots saved mid-grilling.

Enforcement maps to layer: archgate owns structure (binary, fast), humans own content (judgment). The frontmatter `status` gates `/goal` consumption.

## User Stories

1. [x] As a PRD author, I want a fixed required-section skeleton, so that every PRD is structurally predictable.
2. [x] As an LLM agent, I want machine-readable frontmatter with a `status` gate, so that I consume only `ready` PRDs.
3. [x] As a PRD author, I want to save an incomplete PRD as `status: wip` with empty headers, so that I capture mid-grilling progress without failing archgate.
4. [x] As a PRD author, I want unresolved decisions in `## Open Questions`, so that gaps are explicit, not hidden.
5. [x] As a reviewer, I want user stories as a numbered checklist, so that I tick off requirement coverage.
6. [x] As a reviewer, I want a manual verification checklist, so that I confirm outcomes myself instead of trusting AI-written tests.
7. [x] As an LLM agent, I want an automated test plan, so that I build the test harness from the PRD.
8. [x] As a PRD author, I want a `## Progress` milestone rollup, so that build state is visible file-local, even for global PRDs with no KANBAN.
9. [x] As archgate, I want structure-only 1/0 checks, so that enforcement stays simple, fast, and false-positive-free.
10. [ ] As a PRD author, I want terse-style guidance with before/after examples, so that PRDs stay concise and LLM-optimized.
11. [x] As a PRD author, I want `write-prd` to update an existing PRD, so that repeated snapshots converge on one file, not duplicates.
12. [x] As a maintainer, I want one canonical `prd/` directory, so that the glob catches every PRD.
13. [x] As a new author, I want migrated PRD-001…004 as exemplars, so that I copy a known-good shape.

## Implementation Decisions

### Frontmatter

| Key       | Required | Notes                                                               |
| --------- | -------- | ------------------------------------------------------------------- |
| `title`   | yes      | non-empty string                                                    |
| `id`      | yes      | `PRD-###`                                                           |
| `status`  | yes      | enum: `wip \| ready \| in-progress \| done`; `ready` = `/goal` gate |
| `created` | yes      | ISO date                                                            |
| `source`  | no       | originating idea/conversation/handoff                               |
| `project` | no       | target project/codebase                                             |

### Required sections (archgate-enforced, presence only)

- `## Problem Statement`
- `## Solution`
- `## User Stories` — numbered checklist (`1. [ ] As an X, I want Y, so that Z`)
- `## Testing`
  - `### Automated Test Plan`
  - `### Manual Verification` — checkboxes (`- [ ]`)
- `## Out of Scope`
- `## Progress` — checkboxes; deliverable/milestone rollup, coarser than KANBAN

### Optional sections

- `## Implementation Decisions`
- `## Open Questions` — expected while `wip`, removed by `ready`
- `## Further Notes`

### Enforcement model

- archgate enforces **structure only**, all hard errors, no warning tier, no `status` branching.
- `.rules.ts` checks: (a) required headings present; (b) frontmatter valid (keys present, `status` in enum); (c) lenient checklist — if User Stories or Manual Verification hold list items, items must be checkboxes; empty sections pass.
- Glob: `**/prd/**/*.md`. Canonical directory is singular `prd/`.
- Empty headers are valid — so a `wip` snapshot with a full but empty skeleton passes.

### Style contract (skill + review, not archgate)

Operational rules plus before/after examples, in RULE-005 (`[review]` tag) and embedded in `write-prd`. North star: **telegraphic but unambiguous.**

- Active voice. One idea per sentence.
- Cut hedges/intensifiers: *just, simply, very, really, in order to*.
- Drop articles where meaning stays unambiguous.
- Prefer short Anglo-Saxon words over Latinate.
- No marketing adjectives.
- Table or list over paragraph for structured data.
- Define each jargon term once.

### `write-prd` skill

- Built via `/write-skill`, following its conventions (default home `.claude/skills/`, beside `to-prd`).
- Pure synthesizer — no interview; grilling owns interviewing.
- Snapshots the conversation at any time, including mid-grilling; emits the full skeleton as headers, fills what is known.
- Incremental — re-running updates the existing PRD (by `id`) instead of creating a duplicate.
- Self-validates with `archgate check` after writing.
- `to-prd` retained for external-issue-tracker publishing only; out of the workspace PRD path.

### Governance wiring

- New `governance/rules/RULE-005-prd.md` — human contract; pairs with expanded `GEN-006` ADR (RULE↔GEN split, as RULE-004↔GEN-005).
- Register RULE-005 in `governance/rules/INDEX.md` (RULE-003 format).
- Fix RULE-004 layout: `prds/` → `prd/`.

## Testing

### Automated Test Plan

archgate rule tests via fixtures under a mock `prd/` directory:

- Missing required heading (e.g. no `## Testing`) → hard error naming the file.
- Missing `### Manual Verification` subheading → hard error.
- Invalid frontmatter `status` (e.g. `status: foo`) → hard error.
- Missing required frontmatter key → hard error.
- User story written as plain bullet (`- ...`) → hard error (lenient checklist).
- `wip` PRD with full but empty skeleton → pass.
- Fully compliant PRD → pass.

### Manual Verification

- [x] Run `archgate check` on a PRD missing `## Testing` → expect hard error naming the file.
- [x] Create a `wip` PRD with empty headers → `archgate check` passes.
- [x] Write a user story as `- bullet` (no checkbox) → expect error; convert to `1. [ ]` → passes.
- [x] Set `status: foo` → expect frontmatter enum error.
- [x] Run `/write-prd` mid-conversation → produces full skeleton, valid frontmatter, passes archgate.
- [x] Re-run `/write-prd` on the same PRD → updates in place, no duplicate file.
- [x] After migration, run `archgate check` on `governance/prd/` → all four legacy PRDs green.

## Out of Scope

- Prose-quality enforcement in archgate (human + AI only).
- Edge-case → verification mapping as a hard rule (skill/review only).
- `handoff` / `handoffs` directory-naming cleanup (separate work).
- External-tracker publishing — `to-prd` keeps that role.
- KANBAN ↔ PRD `status` cross-validation (possible future cron).
- Status-gated enforcement — rejected; archgate stays dumb 1/0.
- Size cap on governance PRDs (RULE-004's 200-line limit does not reach `governance/prd/`).

## Progress

- [x] `governance/rules/RULE-005-prd.md` authored
- [x] `GEN-006` ADR expanded to full contract
- [x] `GEN-006-prd.rules.ts` implements checks (a)(b)(c)
- [x] `write-prd` skill created via `/write-skill`
- [x] `governance/rules/INDEX.md` registers RULE-005
- [x] RULE-004 `prds/` → `prd/` fixed
- [x] PRD-001…004 migrated to full compliance
- [x] Repo green at commit — contract dogfooded

## Open Questions

- [ ] Finalize the before/after style examples — how many, which verbose patterns to target.
- [ ] `write-prd` "find existing PRD" mechanism — match by `id`, or scan directory and prompt? (resolve during `/write-skill` authoring)
- [ ] Should `governance/prd/` get a size cap like RULE-004's 200-line limit, or stay uncapped?
