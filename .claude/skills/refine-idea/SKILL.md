---
name: refine-idea
description: Refine a raw idea through a grilling session, then write context and decisions into it and mark it refined in INBOX.md. Use when the user wants to refine, develop, flesh out, or grill an idea.
argument-hint: "idea number or title"
requires:
  - grilling
---

Grill a raw idea, then compress the outcome into its inbox entry. Schema governed by `governance/rules/RULE-007-idea.md` (enforced by `GEN-008`).

## Steps

### 1. Locate the idea
Read `vault/INBOX.md`. Identify the target idea by number or title.
Completion: one idea selected.

### 2. Grill it
Invoke the `grilling` skill on that idea. Walk the design tree one question at a time.
Completion: shared understanding reached; key decisions known.

### 3. Write back, terse
Update the idea's sub-bullets in place:
- Set `status: refined`.
- Add `context:` — why it matters, one line.
- Add `decisions:` — key grill outcomes, one line, semicolon-separated.
Do NOT paste the transcript. Keep it compressed — the inbox is one shared file.
Completion: idea has `status: refined` with non-empty `context` and `decisions` (passes `GEN-008`).

### 4. Confirm
Echo the refined idea number and its `decisions` line.
Completion: user sees the result.
