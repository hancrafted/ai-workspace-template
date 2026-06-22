---
name: add-to-project
description: Attach an idea to an existing project as an Inbound handoff. Use when the user wants to add, attach, route, or send an idea to an existing project.
argument-hint: "idea number or title + target project"
---

Route an idea into an existing project as an Inbound handoff. Handoff format is `governance/rules/RULE-006-handoff.md` (enforced by `GEN-007`).

## Steps

### 1. Locate idea and target
Read the target idea in `vault/INBOX.md`. Identify the destination project `P-###-<slug>` (ask if ambiguous). Confirm the project exists and is not archived.
Completion: idea and target project both resolved.

### 2. Write the Inbound handoff
Create a handoff file in `vault/projects/P-###-<slug>/handoffs/` with frontmatter:
```yaml
---
title: "<idea title>"
source: INBOX.md
type: Inbound
created: <today, YYYY-MM-DD>
target: P-###-<slug>
---
```
Body: the idea's `description`, `context`, and `decisions` as the ask. Terse.
Completion: handoff file exists and passes `GEN-007`.

### 3. Register and promote
If `handoffs/INDEX.md` exists, add an entry. Remove the idea from `vault/INBOX.md` and renumber.
Completion: handoff indexed (if applicable); idea gone from the inbox.

### 4. Validate
Run `archgate check`. Fix any violation. Re-run until green.
Completion: `archgate check` reports zero violations.
