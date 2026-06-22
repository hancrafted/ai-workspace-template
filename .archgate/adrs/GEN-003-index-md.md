---
id: GEN-003
title: INDEX.md files rules
domain: general
rules: true
---

# INDEX.md files rules

## Context

To enforce AST-predictable agent indexing, `INDEX.md` files must follow a strict structure. This ensures that agents can predictably parse directories and locate relevant `AGENTS.md` configurations and project documentation.

`INBOX.md` is **not** an index. It is the idea inbox (a numbered idea list) governed by `GEN-008-idea`. It stays in the completeness skip list so a sibling `INDEX.md` never demands an entry for it.

## Decision

This ADR adopts the rules defined in `governance/rules/RULE-003-index.md` and adds enforcement for completeness.

### 1. File Structure
- `INDEX.md` must not contain YAML frontmatter (`---`).
- Every entry's Description must not exceed 100 characters.
- **Name field**:
  - For folders: The Name must be plain text (the slug name).
  - For files: The Name must be a Markdown link pointing to the file (e.g. `- **Name**: [index](RULE-003-index.md)`).
- **AGENTS.md reference**: If the entry represents a folder, it MUST include an `AGENTS.md` link using relative paths only. If the entry represents a file, it MUST NOT include an `AGENTS.md` reference.
- Duplicate IDs (Depth 3 headers like `### P001`) are not allowed.

### 2. Completeness Enforcement
If an `INDEX.md` file exists in a directory, it must contain an entry for each file or folder in that directory, except for the following files/folders:
- `AGENTS` (or `AGENTS.md`)
- `CLAUDE` (or `CLAUDE.md`)
- `INDEX` (or `INDEX.md`)
- `README` (or `README.md`)
- `INBOX` (or `INBOX.md`)

This completeness is parsed by the ID, which is always the first 2 hyphened sections (e.g., `P-001` or `RULE-001`). After the ID, there is always an underscore (`_`). The rule verifies that the extracted ID is documented within the `INDEX.md` file.

**Exception:** `_archive` (the frozen archive tier under `vault/projects/`) is never demanded as an entry, and `INDEX.md` files inside `vault/projects/_archive/` are not validated (RULE-004 §6).

## Consequences

### Positive
- Ensures complete visibility of all files in indexed directories.
- Prevents structural deviations that would break automated parsing by AI agents.

### Negative
- Developers must diligently add entries to `INDEX.md` whenever adding new files.

## Compliance and Enforcement

This rule is enforced by an automated rule in `GEN-003-index-md.rules.ts`. The rule checks all `INDEX.md` files, verifies the exact Markdown formatting, character limits, path styles, and validates that every file or folder in the directory has a corresponding entry.

## References
- [RULE-003-index.md](../../governance/rules/RULE-003-index.md)
