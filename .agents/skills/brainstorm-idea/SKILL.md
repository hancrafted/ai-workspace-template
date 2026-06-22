---
name: brainstorm-idea
description: Scan active projects and the inbox, then suggest new ideas in chat. Persists nothing. Use when the user wants to brainstorm, explore, or spitball ideas.
---

Propose ideas in chat by reading existing work. Transient — writes no files.

## Steps

### 1. Gather context
Read `vault/INBOX.md` and every `vault/projects/P-*/project.md` whose frontmatter `status` is not `archived`.
Completion: you know the active projects and current ideas.

### 2. Suggest in chat
Propose a short list of new ideas, each tied to a gap or adjacency you saw. Terse.
Completion: ideas presented in chat.

### 3. Persist nothing
Do NOT write any file. If the user wants to keep one, tell them to run `capture-idea` (raw) or `refine-idea` (developed).
Completion: no file was created or modified.
