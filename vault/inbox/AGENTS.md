# Agent Guide: Idea Inbox

Governs the **Idea** state of the general lifecycle workflow. Ideas are pre-project thoughts — cheap, disposable, lightweight. No per-idea files, no idea folders.

## Files

- `../INBOX.md` — active ideas (numbered list, ≤20). Lives at vault root.
- `ARCHIVE.md` — archived ideas (no cap, lenient).

## Idea Schema (RULE-007, enforced by GEN-008)

One idea = one numbered bullet + typed `key: value` sub-bullets:

```markdown
1. Idea title
   - status: raw            # raw | refined
   - description: optional one-liner
   - tags: foo, bar
   - context: (refined only) why it matters
   - decisions: (refined only) key grill outcomes
```

- `status` required, `raw | refined`.
- Refined ideas must have non-empty `context` + `decisions`.
- Max 20 active ideas; at the cap, discard or archive.

## Idea-state Skills (`vault/skills/`)

- `capture-idea` — append a raw idea.
- `brainstorm-idea` — scan projects + inbox, suggest in chat, persist nothing.
- `refine-idea` — grill an idea, fill `context`+`decisions`, flip `refined`.
- `discard-idea` — hard-delete a bullet, renumber.
- `archive-idea` — move a bullet to `ARCHIVE.md`.
- `create-project` — promote a refined idea to a new `P-###-<slug>` project (RULE-004).
- `add-to-project` — attach an idea to an existing project as an Inbound handoff.

## Discovery Chain

Skill → this `AGENTS.md` → `vault/workflows/WORKFLOW-001-general.md`. The Idea state is lightweight and has no sub-workflow file; this guide is its detail.
