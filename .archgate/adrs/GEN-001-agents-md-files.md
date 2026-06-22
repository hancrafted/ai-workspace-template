---
id: GEN-001
title: AGENTS.md files rules
domain: general
rules: true
---

# AGENTS.md files rules

## Context

AI agent configurations and details are documented in `AGENTS.md` files. To ensure that interactive AI coding agents (such as Claude or custom subagents) are automatically directed to read these configurations when they start in a directory, a `CLAUDE.md` file must exist alongside `AGENTS.md` to point to it. Furthermore, to keep instructions concise, `AGENTS.md` files should be kept short.

## Decision

### 1. AGENTS.md Size Limit
- Every `AGENTS.md` file must be less than 2500 characters in length to ensure concisely scoped agent instructions.

### 2. CLAUDE.md Pointer
- Every folder in the project that contains an `AGENTS.md` file must also contain a `CLAUDE.md` file. 
- The `CLAUDE.md` file must contain exactly one line of text:
  ```markdown
  READ [AGENTS.md](./AGENTS.md)
  ```

## Do's and Don'ts

### Do

- Keep your `AGENTS.md` file under 2500 characters.
- Create a `CLAUDE.md` file whenever you create or add an `AGENTS.md` file to a folder.
- Keep the `CLAUDE.md` content exactly as `READ [AGENTS.md](./AGENTS.md)` to ensure consistent agent onboarding.

### Don't

- Do not create verbose `AGENTS.md` files exceeding 2500 characters.
- Do not leave an `AGENTS.md` file without its corresponding `CLAUDE.md` file.
- Do not put other instructions or content in the `CLAUDE.md` file if it is solely redirecting to `AGENTS.md`.

## Consequences

### Positive

- Concise `AGENTS.md` files reduce agent context overload and improve instruction adherence.
- Subagents and AI models checking `CLAUDE.md` will immediately follow the link and consume the contextual instructions in `AGENTS.md`.
- Uniformity in directory-level agent configuration setup.

### Negative

- Small overhead of maintaining dual files (`AGENTS.md` and `CLAUDE.md`) in agent-governed directories.
- Developers must distill agent instructions to fit within the character limit.

### Risks

- Missing or incorrectly formatted `CLAUDE.md` files could lead to agents missing folder-specific context.

## Compliance and Enforcement

This rule is enforced by an automated rule in `GEN-001-agents-md-files.rules.ts`. The rule checks all directories containing `AGENTS.md`, validates the length of the file, and checks the presence and exact content of `CLAUDE.md`.

## References

- [Archgate Documentation](https://archgate.dev/)
