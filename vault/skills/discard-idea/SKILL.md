---
name: discard-idea
description: Hard-delete an idea from INBOX.md (or ARCHIVE.md) and renumber the rest. Use when the user wants to discard, delete, drop, or remove an idea.
argument-hint: "idea number or title"
---

Permanently remove an idea. Ideas are cheap and pre-project — discard is a hard delete, no archival.

## Steps

### 1. Locate the idea
Read `vault/INBOX.md` (or `vault/inbox/ARCHIVE.md` if the target is archived). Identify the idea by number or title.
Completion: one idea selected.

### 2. Confirm
Show the idea title and ask the user to confirm the hard delete. (To shelve instead of delete, point them to `archive-idea`.)
Completion: user confirmed.

### 3. Delete and renumber
Remove the idea's numbered bullet and all its sub-bullets. Renumber the remaining ideas so numbering stays contiguous.
Completion: idea gone; remaining ideas renumbered 1..N.
