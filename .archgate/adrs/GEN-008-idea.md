---
id: GEN-008
title: Idea Inbox
domain: governance
rules: true
files:
  - "vault/INBOX.md"
---

# Idea Inbox

## Context

Ideas are cheap, pre-project thoughts. The lifecycle workflow (PRD-002) keeps them lightweight: one numbered list in `vault/INBOX.md`, no per-idea files or folders. Idea-state skills (`capture-idea`, `refine-idea`, `discard-idea`, `archive-idea`, `create-project`, `add-to-project`) read and write this list, so its structure must be AST-predictable. `RULE-007-idea.md` defines the contract; this ADR enforces its structural half.

`INBOX.md` was formerly a vault directory registry; that role moved to `vault/INDEX.md` (RULE-003), and the INBOX clause was removed from GEN-003. This ADR is now the sole owner of `INBOX.md` semantics.

Enforcement is intentionally dumb: status enum, refined-field presence, and the ≤20 cap. Title and tag quality are owned by skills + human-with-AI review.

## Decision

### 1. Scope and severity
- Glob: `vault/INBOX.md` (active ideas).
- `vault/inbox/ARCHIVE.md` is a graveyard — not schema-enforced, no cap.
- All checks are hard errors.

### 2. Entry schema
- One idea = one numbered top-level bullet + typed `key: value` sub-bullets.
- `status` is required and must be `raw` or `refined`.
- When `status: refined`, both `context` and `decisions` sub-bullets must be present and non-empty.

### 3. Capacity
- `INBOX.md` holds at most 20 active ideas.

## Do's and Don'ts

### Do
- Give every idea a `status` of `raw` or `refined`.
- Add `context` + `decisions` when promoting an idea to `refined`.
- Keep `INBOX.md` at or below 20 ideas; discard or archive to make room.

### Don't
- Do not create per-idea files or idea folders.
- Do not mark an idea `refined` without `context` and `decisions`.
- Do not exceed 20 active ideas.

## Consequences

### Positive
- Deterministic idea parsing by any agent; one cheap file to scan.
- Hard cap keeps the inbox scannable.

### Negative
- Verbose refined ideas must stay terse to keep one file readable.

### Risks
- A refined idea with empty `context`/`decisions` values could pass a naive check — mitigated by requiring non-empty values.

## Compliance and Enforcement

- Enforced by `GEN-008-idea.rules.ts`.
- Rules: `idea-entry-schema`, `idea-inbox-cap`.
- Scope: `vault/INBOX.md`. All violations are hard errors blocking commit.

## References

- `governance/rules/RULE-007-idea.md` — the human-readable contract.
- `governance/prd/PRD-002-general-workflow.md` — the lifecycle workflow.
- `.archgate/adrs/GEN-003-index-md.md` — INDEX.md rules (INBOX clause removed).
