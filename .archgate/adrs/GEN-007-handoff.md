---
id: GEN-007
title: Handoff Format
domain: governance
rules: true
files:
  - "**/handoff/**/*.md"
---

# Handoff Format

## Context

Handoffs move work between lifecycle states (idea→project Inbound, project→dev Outbound). Without a fixed frontmatter shape, agents cannot reliably trace origin, direction, or requirement source. `RULE-006-handoff.md` defines the full contract; this ADR enforces its structural half at commit time.

Enforcement is intentionally dumb: frontmatter presence + `type` enum. Body clarity and traceability are owned by skills (`add-to-project`, `handoff-to-dev`) and human-with-AI review.

## Decision

### 1. Scope and severity
- Glob: `**/handoff/**/*.md` (canonical singular `handoff/`).
- Skip `AGENTS.md`, `CLAUDE.md`, `INDEX.md`, `README.md`.
- All checks are hard errors.

### 2. Frontmatter validity
- Every handoff opens with a YAML frontmatter block containing: `title`, `source`, `type`, `created`.
- `type` must be one of: `Inbound | Outbound`.

## Do's and Don'ts

### Do
- Open every handoff with valid frontmatter (`title·source·type·created`).
- Use singular `handoff/` as the directory.
- Set `type: Inbound` for idea→project, `type: Outbound` for project→dev.

### Don't
- Do not use plural `handoffs/`.
- Do not invent a `type` value outside the enum.
- Do not expect archgate to judge body prose — that is the human + AI layer.

## Consequences

### Positive
- Deterministic handoff parsing; reliable project↔dev traceability.

### Negative
- Existing ad-hoc handoffs need migration to the frontmatter shape.

### Risks
- A handoff with valid frontmatter but empty body passes the linter — mitigated by review.

## Compliance and Enforcement

- Enforced by `GEN-007-handoff.rules.ts`.
- Rule: `handoff-frontmatter`.
- Scope: `**/handoff/**/*.md`. All violations are hard errors blocking commit.

## References

- `governance/rules/RULE-006-handoff.md` — the human-readable contract.
- `governance/rules/RULE-004-project-structure.md` — project layout (`handoff/`).
