# RULE-007: Idea Inbox

Ideas are pre-project thoughts. They live as a numbered list in one file, `vault/INBOX.md` — no per-idea files, no idea folders. Enforced by ADR `GEN-008`.

## 1. Targets and Scope

- Active ideas: `vault/INBOX.md`.
- Archived ideas: `vault/inbox/ARCHIVE.md` (graveyard; schema lenient, no cap).
- Ideas are exempt from the project scaffold (RULE-004) — they are bullets, not folders.

## 2. Entry Schema `[enforced]`

One idea = one numbered top-level bullet (the title) + typed `key: value` sub-bullets:

```markdown
1. Short idea title
   - status: raw
   - description: optional one-liner, fillable at capture
   - tags: foo, bar
2. Another idea
   - status: refined
   - description: ...
   - tags: x
   - context: why it matters, terse
   - decisions: key grill outcomes, terse
```

- `status` — required, enum: `raw | refined`.
- `description` — optional, fillable at capture.
- `tags` — optional, comma-separated.
- `context` + `decisions` — required when `status: refined` (written by `refine-idea`).
- No per-idea line cap. `INBOX.md` sits at `vault/` root, outside GEN-005's `vault/projects/` scope, so the 200-line file cap does not apply.

## 3. Capacity `[enforced]`

- **Max 20 active ideas** in `INBOX.md`. `capture-idea` refuses at the cap and prompts discard or archive.

## 4. Lifecycle `[review]`

- `capture-idea` appends a `raw` idea. `refine-idea` runs grilling, fills `context`+`decisions`, flips `refined`.
- `discard-idea` hard-deletes a bullet and renumbers. `archive-idea` moves a bullet to `ARCHIVE.md`.
- `create-project` / `add-to-project` promote an idea out of the inbox.

## 5. Enforcement Summary

| Obligation                            | Owner                           |
| ------------------------------------- | ------------------------------- |
| `status` enum, refined-field presence | archgate `[enforced]` (GEN-008) |
| ≤ 20 active ideas                     | archgate `[enforced]` (GEN-008) |
| Title clarity, tag hygiene            | human + AI `[review]`           |

Enforced by ADR `GEN-008` (`GEN-008-idea.rules.ts`). All `[enforced]` violations are hard errors.
