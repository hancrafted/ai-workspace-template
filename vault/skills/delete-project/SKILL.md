---
name: delete-project
description: Permanently delete a project — preview, confirm, remove, tombstone references. Use when the user wants to delete, remove, or discard a project.
argument-hint: "project id or folder (P-###-slug)"
---

Delete a project for good. Mechanical and deterministic — `scripts/delete-project.ts` previews, requires explicit confirmation, deletes, and tombstones inbound references to the literal text `deleted project`. Refuses if the project lists `codebases:` (the dev cascade is not built yet). Committed files stay recoverable via git history; only uncommitted work is truly lost.

## Steps

### 1. Identify the project
Resolve to a `P-###-<slug>` folder. If ambiguous, ask.
Completion: one project selected.

### 2. Run the delete script
From the workspace root run:
```bash
npx tsx scripts/delete-project.ts <P-###-slug>
```
It prints the folder, file count, and references to tombstone, then asks you to type the project name to confirm. On confirmation it deletes the folder, tombstones Mutable references to `deleted project`, and removes the INDEX entry. Protected-path references are reported, not modified. If it refuses on `codebases:`, detach the dev codebases first — or archive instead.
Completion: script exits 0; summary reviewed.

### 3. Validate and commit
Run `archgate check` — no dangling links should remain (tombstones keep GEN-009 silent). Commit per RULE-001.
Completion: `archgate check` green.
