---
name: continue-project
description: Resume a project from a handoff, or propose the next unblocked task. Use when the user wants to continue, resume, or pick up project work.
argument-hint: "project id or folder; optional handoff reference"
---

Resume project work where it paused. Judgment skill — reads context and proposes a continuation; writes nothing. Output is transient chat.

## Steps

### 1. Load project context
Always read the project's `AGENTS.md` and `project.md`. Confirm the project is active (not archived).
Completion: project orientation loaded.

### 2a. Handoff-driven (usual)
If the user references a handoff — or one is the obvious resumption point — read it from the project's `handoff/`. Work out where that work stands against the current task and file state. Propose the concrete next action.
Completion: continuation proposed for the referenced handoff.

### 2b. Task-proposal (fallback, no handoff)
If no handoff is referenced, read `tasks/KANBAN.md` and the Backlog task files. Propose the next task: highest priority **and unblocked** — every `depends-on` basename resolves to a task with `status: done` (RULE-004). Skip blocked tasks.
Completion: top-priority unblocked task proposed.

### 3. Present
State the proposal in chat: what to do next and why. Modify nothing — the operator decides.
Completion: proposal delivered; nothing written.
