---
name: archive-idea
description: Move an idea from INBOX.md to inbox/ARCHIVE.md. Use when the user wants to archive, shelve, park, or set aside an idea for later.
argument-hint: "idea number or title"
---

Move an idea out of the active inbox into the archive, preserving it for later. Invokable anytime, not only when the inbox is full.

## Steps

### 1. Locate the idea
Read `vault/INBOX.md`. Identify the idea by number or title.
Completion: one idea selected.

### 2. Append to archive
Append the idea (numbered bullet + all sub-bullets) to `vault/inbox/ARCHIVE.md`. Renumber within ARCHIVE.md so its list stays contiguous. The archive has no cap and is not schema-enforced.
Completion: idea present in ARCHIVE.md.

### 3. Remove from inbox
Delete the idea from `vault/INBOX.md` and renumber the remaining active ideas.
Completion: idea gone from INBOX.md; active ideas renumbered 1..N.
