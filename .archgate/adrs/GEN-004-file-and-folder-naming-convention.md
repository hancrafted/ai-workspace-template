---
id: GEN-004
title: File and Folder Naming Convention
domain: general
rules: true
files: ["**/*.md", "**/*"]
---

# File and Folder Naming Convention

## Context

The `ai-workspace` lacked a rigorous, uniform convention for file and directory names. As a result, files contained inconsistent characters (e.g., mixing hyphens `RULE-001-` with underscores `RULE-001_`), and there was ambiguity around how to namespace documents that belonged to specific projects versus global workspace governance. Consistent and parseable filenames are critical for AI agents and the `archgate` system to reliably cross-reference and validate the workspace.

## Decision

We standardize on a kebab-case naming scheme using hyphens (`-`) universally. Underscores (`_`) and camelCase are prohibited for files and folders.

The naming conventions are strict and categorical:
- **General Governance**: `<CategoryID>-###-<slug>.md` (e.g., `RULE-002-naming-convention.md`, `PRD-001-ai-workspace.md`)
- **Archgate ADRs**: `GEN-###-<slug>.md`
- **Workflows**: `WORKFLOW-###-<slug>.md`
- **Projects**: `P-###-<slug>` (Directory)
- **Ideas**: `IDEA-###-<slug>` (Directory)
- **Project PRDs**: `P-###-PRD-###-<slug>.md`
- **Handoff**: `YYYY-MM-DD-<slug>.md`

**Exception:** `vault/projects/_archive/` is the frozen archive tier. The `_archive` wrapper itself cannot satisfy the project-folder naming rule, so the whole subtree is fully exempt from this convention (see RULE-004 §6).

## Do's and Don'ts

### Do

- Do use hyphens (`-`) for separating all words in file and folder names.
- Do enforce the `P-###-PRD-###-<slug>.md` structure strictly and exclusively for PRDs inside project folders.

### Don't

- Don't use underscores (`_`) anywhere in file or directory names.
- Don't apply the double-ID pattern (`P-###-ADR-###-<slug>.md`) to informal scratch files or standard markdown notes within projects.
- Don't use this rule to govern variable or class naming inside code files.

## Consequences

### Positive

- Instantly recognizable file categories.
- Easy machine-parsing for `archgate` rule validation.
- Clear lineage for formal project documents like PRDs.

### Negative

- Minor friction to learn and strictly apply the prefix formats.
- Some edge-case file categories may require subsequent rule updates to find their designated `<CategoryID>`.

### Risks

- Old tools or scripts expecting `_` might break if not updated.

## Compliance and Enforcement

Compliance will be strictly enforced through `archgate` checks and Git Hooks. Any commit introducing a file that violates these rules will be rejected.

## References

- [RULE-002: File and Folder Naming Convention](../governance/rules/RULE-002-file-and-folder-naming-convention.md)
