# RULE-002: File and Folder Naming Convention

This rule defines the mandatory naming conventions for all files and directories across the `ai-workspace`. These conventions guarantee consistency, ease of parsing for both human operators and AI agents, and alignment with the `archgate` architecture decision record framework.

## 1. General Principles
- **Kebab-Case Only**: All formal workspace files and directories must use lowercase alphanumeric characters with hyphens (`-`) as separators. Underscores (`_`) or camelCase are strictly forbidden in file names.
- **Prefixes Map to Categories**: All governing documents start with an identifiable category prefix.

## 2. General Documents
General documents living inside the governance or root directories must adhere strictly to the ID pattern:
`<CategoryID>-###-<slug>.md`

- **Rules**: `RULE-###-<slug>.md` (e.g. `RULE-001-git-commits.md`)
- **PRDs**: `PRD-###-<slug>.md` (e.g. `PRD-001-ai-workspace.md`)
- **ADRs (General)**: `GEN-###-<slug>.md`
- **Workflows**: `WORKFLOW-###-<slug>.md`

## 3. Projects and Ideas
Projects and Ideas represent isolated working areas within the `vault`. They use simple, uppercase prefix identifiers for their directory names:
- **Project Folders**: `P-###-<slug>` (e.g. `P-001-web-frontend`)
- **Idea Folders**: `IDEA-###-<slug>` (e.g. `IDEA-001-refactoring`)

## 4. Formal Project Documents
Formal documents that belong strictly to a project are required to trace their lineage back to that project in the filename.

Currently, this double-ID pattern applies **strictly and exclusively to PRDs**:
`P-###-PRD-###-<slug>.md`
(e.g., `P-001-PRD-001-authentication.md`)

All other documents inside a project directory (ADRs, markdown drafts, scratch files) should use descriptive, concise filenames without complex ID prefixes, relying instead on the directory structure to convey association.

## 5. Handoff
A handoff represents a snapshot payload passed between agents. These files must include a date prefix:
`YYYY-MM-DD-<slug>.md`
(e.g., `2026-06-19-agent-handoff.md`)

*Note: Any association with specific Projects or PRDs should be stated inside the handoff file's frontmatter rather than extending the filename.*

## Scope exclusions
This document strictly governs **Files and Folders**.
It does **NOT** dictate code-level naming conventions (e.g., camelCase for variables, PascalCase for classes), which will be defined in a separate convention rule.
