---
id: GEN-002
title: Vault Allowed File Types
domain: general
rules: true
---

# Vault Allowed File Types

## Context

To maintain a clean and structured knowledge base in the `vault` directory, we want to restrict the types of files that can be stored there. The `vault` acts as an Obsidian-compatible documentation vault, so it should primarily contain Markdown files. However, the `vault/projects` subdirectory might need to contain various other artifacts (like spreadsheets, presentations, and data files) related to specific projects.

## Decision

We enforce a strict allowlist of file extensions for the `vault` directory:
1. In the root of `vault/` and its subdirectories (except `vault/projects/`), only `.md` files are allowed.
2. In `vault/projects/` and its subdirectories, the allowed file extensions are:
   - Markdown: `.md`
   - Excel: `.xls`, `.xlsx`
   - PowerPoint: `.ppt`, `.pptx`
   - Word: `.doc`, `.docx`
   - PDF: `.pdf`
   - Text: `.txt`
   - CSV: `.csv`
   - YAML: `.yaml`, `.yml`

**Exception:** `vault/projects/_archive/` is the frozen archive tier and is fully exempt from this allowlist (see RULE-004 §6).

## Do's and Don'ts

### Do

- Use `.md` for all standard documentation within the vault.
- Keep binary assets and data files isolated to `vault/projects/`.

### Don't

- Do not upload arbitrary files (e.g., zip, images, random scripts) to `vault/` or `vault/projects/` unless explicitly allowed.
- Do not use non-standard file extensions.

## Consequences

### Positive

- Keeps the documentation vault clean, readable, and well-organized.
- Prevents bloat from unintended binary or large data files.

### Negative

- May occasionally block legitimate file types, requiring an update to this ADR.

### Risks

- Users might try to work around the limitation by renaming extensions.

## Compliance and Enforcement

This rule is enforced by an automated rule in `GEN-002-value-allowed-file-types.rules.ts`. The rule scans the `vault/` directory and flags any files with unapproved extensions based on their location.

## References

- [Archgate Documentation](https://archgate.dev/)
