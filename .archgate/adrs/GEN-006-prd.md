---
id: GEN-006
title: PRD Quality Contract
domain: governance
rules: true
---

# PRD Quality Contract

## Context

PRDs are the primary LLM input for implementation goals. Inconsistent structure causes parse failures, ambiguous scope, and wasted tokens. AI-written tests can pass while reinforcing a bad outcome, so a human-runnable verification path is required. `RULE-005-prd.md` defines the full contract; this ADR enforces its **structural** half at commit time.

Enforcement is split by layer: archgate enforces structure (binary, fast, false-positive-free); content/prose quality is owned by the `write-prd` skill plus human-with-AI review. archgate never judges prose.

## Decision

### 1. Scope and severity
- Glob: `**/prd/**/*.md` (canonical singular `prd/`).
- All checks are hard errors. No warning tier. No status-gated branching.
- Empty headers are valid — a `status: wip` snapshot passes as long as the skeleton and frontmatter exist.

### 2. Frontmatter validity
- Every PRD must open with a YAML frontmatter block containing: `title`, `id`, `status`, `created`.
- `status` must be one of: `wip | ready | in-progress | done`.

### 3. Required section headings
- `## Problem Statement`, `## Solution`, `## User Stories`, `## Testing` (with `### Automated Test Plan` + `### Manual Verification`), `## Out of Scope`, `## Progress`.
- `## Implementation Decisions`, `## Open Questions`, `## Further Notes` are optional and not enforced.

### 4. Lenient checklist shape
- In `## User Stories`, `### Manual Verification`, and `## Progress`: if the section holds list items, every list item must be a markdown checkbox (`- [ ]` or `1. [ ]`).
- Empty sections pass.

## Do's and Don'ts

### Do
- Open every PRD with valid frontmatter (`title·id·status·created`, `status` in enum).
- Emit the full required skeleton, even when sections are empty (use `write-prd`).
- Write checklist sections as markdown checkboxes.
- Follow RULE-005 style guidance (terse, telegraphic) — owned by skill + review.

### Don't
- Do not invent a custom `status` value outside the enum.
- Do not write User Stories / Manual Verification / Progress as plain bullets or tables.
- Do not expect archgate to judge prose — that is the human + AI layer.
- Do not gate enforcement on status; the structural floor always applies.

## Consequences

### Positive
- Deterministic PRD parsing by any LLM agent.
- Every PRD ships a human-runnable verification path.
- Mid-grilling `wip` snapshots commit cleanly (empty skeleton passes).

### Negative
- Legacy PRDs need migration to the skeleton + frontmatter.

### Risks
- A perpetual `wip` status can dodge the content bar — mitigated because `/goal` consumes only `ready`+, so a never-promoted PRD is simply never built.

## Compliance and Enforcement

- Enforced by `GEN-006-prd.rules.ts`.
- Rules: `prd-frontmatter`, `prd-required-sections`, `prd-checklist-format`.
- Scope: `**/prd/**/*.md`. All violations are hard errors blocking commit.

## References

- `governance/rules/RULE-005-prd.md` — the human-readable contract.
- `governance/rules/RULE-004-project-structure.md` — project layout (`prd/`).
- `.claude/skills/write-prd/` — authoring skill that emits compliant PRDs.
