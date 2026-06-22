---
name: capture-idea
description: Append a new raw idea to vault/INBOX.md. Use when the user wants to capture, jot, note, or save an idea or thought without developing it.
argument-hint: "the idea, one line"
---

Append a raw idea to the inbox. Schema and cap are governed by `governance/rules/RULE-007-idea.md` (enforced by `GEN-008`).

## Steps

### 1. Check capacity
Read `vault/INBOX.md`. Count top-level numbered bullets.
- If 20 ideas already, STOP. Tell the user the inbox is full and to run `discard-idea` or `archive-idea` first.
Completion: fewer than 20 ideas, or aborted with the full-inbox message.

### 2. Append the idea
Add the next numbered bullet with sub-bullets:
```markdown
N. <idea title>
   - status: raw
   - description: <one-liner, only if the user gave detail>
   - tags: <comma-separated, only if obvious or given>
```
Omit `description`/`tags` if there is nothing real to put there. Never invent content.
Completion: one new numbered bullet exists with `status: raw`.

### 3. Confirm
Echo the new idea's number and title. Do not summarize the whole inbox.
Completion: user sees the captured idea number.
