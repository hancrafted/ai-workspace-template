---
name: write-prd
description: Synthesize the current conversation into a governance-compliant PRD file (RULE-005). Use when the user wants to write, save, or snapshot a PRD — including mid-grilling progress dumps. Updates a matching existing PRD in place.
disable-model-invocation: true
---

Turn the current conversation into a PRD that satisfies the **contract** in `governance/rules/RULE-005-prd.md` (enforced by archgate `GEN-006`). Do NOT interview — grilling owns that. Synthesize only what is already known.

A PRD is a living, checkable **contract**: an LLM implements from it, a human verifies against it. `write-prd` writes files under `prd/`.

## Steps

### 1. Read the contract
Read `governance/rules/RULE-005-prd.md` — required skeleton, frontmatter schema, checklist rules, style rubric. It is the single source of truth; this skill does not restate it.
Completion: you can name the required sections and the `status` enum.

### 2. Locate the target
Pick the directory: workspace-wide → `governance/prd/`; project-scoped → `<project>/prd/`.
Scan it for an existing PRD whose frontmatter `id` or topic matches this work.
- Match → UPDATE in place: preserve `id` and `created`, fill/extend sections, resolve items in `## Open Questions`.
- No match → CREATE for the next free PRD ID.
    - if <project>/prd/ then `P-[use project_id]PRD-###-<slug>.md`  
    - else `PRD-###-<slug>.md`
Completion: one target path, and create-vs-update decided.

### 3. Emit the full skeleton
Write every required header, even when empty — empty headers are valid (see Skeleton below). Stamp frontmatter `title`, `id`, `created` (today), `status`:
- Incomplete / mid-grilling → `status: wip`; park every unresolved decision under `## Open Questions`.
- Complete and ready for `/goal` → `status: ready`; remove `## Open Questions`.
Completion: file on disk with full skeleton + valid frontmatter.

### 4. Fill from the conversation only
Synthesize discussed content into sections. User Stories as a numbered checklist (`1. [ ] As an <actor>, I want <feature>, so that <benefit>`), complete but not verbose — one story per distinct requirement. Manual Verification and Progress as checkboxes. Manual Verification states how a human confirms each outcome alone. Leave a section empty rather than invent content; real gaps go to Open Questions.
Completion: no section holds invented requirements.

### 5. Apply the style rubric
Rewrite to RULE-005 §6: telegraphic but unambiguous. Active voice, one idea per sentence, cut hedges (*just, simply, very, in order to*), drop articles where unambiguous, table/list over paragraph.
Completion: no sentence survives that reads clearly with fewer words.

### 6. Self-validate
Run `archgate check`. Fix every structural violation it reports for this PRD. Re-run until green.
Completion: `archgate check` reports zero violations for the PRD.

## Skeleton

<prd-template>
```markdown
---
title: "PRD Title"
id: PRD-###
status: wip
created: YYYY-MM-DD
---

## Problem Statement

## Solution

## User Stories

## Implementation Decisions

## Testing

### Automated Test Plan

### Manual Verification

## Out of Scope

## Progress

## Open Questions
```
</prd-template>

`## Implementation Decisions`, `## Open Questions`, and `## Further Notes` are optional — keep them only when they carry content (Open Questions while `wip`).
