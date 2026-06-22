---
title: "General Lifecycle Workflow"
id: PRD-002
status: in-progress
created: 2026-06-19
---

## Problem Statement

The ai-workspace (`~/ai-workspace/`) has a defined structure (vault, dev, governance) but no formal lifecycle workflow governing how work moves through it. Ideas, projects, and dev codebases are created ad-hoc with no consistent process. No defined path runs from idea capture through project planning, implementation delegation, and knowledge harvesting. Agents (primarily Scarlet via Discord) lack a canonical workflow to follow when orchestrating work across the workspace.

## Solution

A general workflow defined as a Mermaid `stateDiagram-v2` diagram in `vault/workflows/`, modeling the lifecycle of work through three states: **Idea**, **Project**, **Dev**. Each transition is a skill in `vault/skills/`. The general workflow stays high-level. Project and Dev states own detailed sub-workflows (progressive disclosure); the Idea state stays lightweight and needs none.

Skills are agent-agnostic (any agent can invoke them) but Scarlet invokes them primarily via Discord. Two cross-cutting utility skills (`offload`, `ingest`) support cross-agent work delegation and live in the sub-workflows, not the general workflow.

### Workflow Diagram

```mermaid
stateDiagram-v2
    [*] --> Idea : brainstorm-idea (transient, chat-only)
    [*] --> Idea : capture-idea (append bullet to INBOX.md)

    Idea --> Idea : refine-idea (grilling, sets status: refined in INBOX.md)
    Idea --> Idea : save-to-wiki
    Idea --> Project : create-project (RULE-004 scaffold)
    Idea --> Project : add-to-project (Inbound handoff to existing project)
    Idea --> [*] : discard-idea (hard delete)
    Idea --> [*] : archive-idea (move to inbox/ARCHIVE.md)

    Project --> Project : continue-project (transient, reads AGENTS.md + tasks.md + git log)
    Project --> Project : audit-project (in-project doc-vs-reality drift report)
    Project --> Project : save-to-wiki
    Project --> Dev : create-dev (scaffold based on dev/AGENTS.md)
    Project --> Dev : handoff-to-dev (Outbound handoff + triggers agent implementation)
    Project --> [*] : archive-project (status archived + move to _archive/ + update links)
    Project --> [*] : delete-project (cascading hard delete with confirmation)

    Dev --> Dev : continue-dev (reads AGENTS.md + git log + follows handoff for phase tracking)
    Dev --> Dev : save-to-wiki
    Dev --> Project : dev-feedback (future: push implementation insights back to PRDs)
    Dev --> [*] : archive-dev (status archived + move to dev/_archive/ + update links)
    Dev --> [*] : delete-dev (hard delete local, never deletes remote repo)
```

> **Note (PRD-005):** `update-project` is dissolved — its link-integrity half is now the passive `GEN-009` archgate rule (warning, full scan), its semantic half is `audit-project`, and its dev→project feedback half is deferred to the Dev slice. Every `update-project` mention below — User Story 10, the Implementation Decisions entry, and the Out-of-Scope listing — is superseded accordingly and retained only as historical record.

## User Stories

1. [ ] As an operator, I want to capture an idea as one bullet in `INBOX.md` with zero friction (optional description + tags), so that I don't lose fleeting thoughts mid-task.
2. [ ] As an operator, I want to refine a raw idea through a grilling session that writes a terse `context` + `decisions` summary into that idea's sub-bullets and flips `status: refined`, so that vague ideas become concrete enough to evaluate for project promotion.
3. [ ] As an operator, I want to brainstorm ideas by having an agent scan active projects and the inbox and suggest in chat (persisting nothing), so that I can explore without polluting my inbox.
4. [ ] As an operator, I want `capture-idea` to refuse at 20 active ideas and prompt me to discard or archive, so that the inbox stays small and scannable.
5. [ ] As an operator, I want to discard an idea (hard delete the bullet, renumber the rest), so that dead ideas leave the inbox.
6. [ ] As an operator, I want to archive an idea (move the bullet to `inbox/ARCHIVE.md`), so that ideas I may revisit leave the active list without being lost.
7. [ ] As an operator, I want to promote a refined idea to a new project scaffolded per RULE-004 (`P-###-<slug>`), so that every project starts with a consistent structure.
8. [ ] As an operator, I want to attach an idea to an existing project as an Inbound handoff, so that insights and feature requests land in the right project context.
9. [ ] As an operator, I want `continue-project` to read the project's `AGENTS.md`, `tasks.md`, and git log and propose the next task in chat, so that I can resume work on any project.
10. [ ] As an operator, I want `update-project` to scan all outbound links in a project folder and flag broken references, so that project docs stay current.
11. [ ] As an operator, I want to scaffold a new dev codebase linked to a project, so that implementation starts clean with proper git init and AGENTS.md.
12. [ ] As an operator, I want `handoff-to-dev` to produce an Outbound handoff document (referencing any existing PRD) and trigger an implementing agent (e.g., agy), so that planning-to-implementation delegation is one action.
13. [ ] As an operator, I want `continue-dev` to follow the handoff reference back to the project and determine the current implementation phase, so that multi-phase PRDs are implemented incrementally with HITL review.
14. [ ] As an operator, I want `archive-project` to set status archived, move the folder to `_archive/`, and update all references, so that inactive projects leave the active path without breaking links.
15. [ ] As an operator, I want `delete-project` to cascade-delete exclusively-linked dev codebases (local only, never remote repos) with mandatory confirmation, so that cleanup is thorough but safe.
16. [ ] As an operator, I want `offload` to package context into a self-contained markdown file for any LLM, so that expensive operations (like grilling) can be delegated to more capable models.
17. [ ] As an operator, I want `ingest` to process external results via an automated pipeline (Gemini → Google Docs → GAS webhook → local daemon → Hermes), so that cross-agent work flows back into the workspace automatically.
18. [ ] As an operator, I want `save-to-wiki` to harvest stable insights from any state without changing the lifecycle state, so that knowledge accumulates in the wiki as a side-effect of normal work.

## Implementation Decisions

### Idea Storage Model

- **One file, no folders.** All active ideas live as a numbered list in `vault/INBOX.md`. No per-idea files, no idea folders. Supersedes the earlier hybrid model.
- **Idea entry schema** (governed by `RULE-007-idea`, enforced by `GEN-008`):
  - One numbered top-level bullet per idea (the title).
  - Typed `key: value` sub-bullets: `status: raw | refined` (required), `description` (optional, fillable at capture), `tags`, plus `context` + `decisions` (required when `refined`).
  - List structure is the AST archgate parses.
- **Cap: 20 active ideas.** `capture-idea` refuses at the cap and prompts discard or archive.
- **No per-idea size cap;** `INBOX.md` sits at `vault/` root, outside `GEN-005`'s `vault/projects/` scope, so the 200-line cap does not apply.
- **`brainstorm-idea`:** transient, chat-only. Scans active projects + inbox, suggests, persists nothing.
- **`discard-idea`:** hard delete the bullet, renumber the rest.
- **`archive-idea`:** move the bullet to `vault/inbox/ARCHIVE.md`; invokable anytime, not only at the cap.
- **`refine-idea`:** invokes the `grilling` skill, compresses outcomes into the idea's `context` + `decisions` sub-bullets, sets `status: refined`. No verbatim transcript persisted.

### Project Lifecycle

- **Project ID:** `P-###-<slug>`, auto-incremented (scan `vault/projects/` for highest `###`). The PRD's earlier `P00X` form was wrong, not shorthand — corrected throughout.
- **`create-project`:** scaffolds per `RULE-004` (`project.md` + `AGENTS.md` + `CLAUDE.md` + `tasks/` + `prd/` + `handoff/`). RULE-004 is the contract — no separate scaffold template.
- **`add-to-project`:** writes an Inbound handoff into the target project's `handoff/` directory. Handoff format governed by `RULE-006-handoff` (`source`, `type: Inbound | Outbound`, `title`, `created`).
- **`continue-project`:** reads `AGENTS.md` + `tasks.md` + git log. Transient chat output.
- **`update-project`:** outbound link scan only — checks all `.md`/`.yaml` files in the project for broken links. Fixes or reports. Project↔dev references via frontmatter. From Dev, can update PRDs with implementation insights.
- **`archive-project`:** set `status: archived` + move folder to `vault/projects/_archive/P-###-<slug>/` + update all links. Skills filter `status != archived`.
- **`delete-project`:** hard cascading delete with mandatory confirmation. Cascade-deletes exclusively-linked dev codebases (local only, never remote). Shared dev codebases preserved; only this project's reference removed.
- **Unarchive:** manual/ad-hoc, not a formal skill.

### Dev Lifecycle

- **`create-dev` and `handoff-to-dev`:** two independent skills. `create-dev` is structural (scaffold). `handoff-to-dev` is content (write Outbound handoff + trigger implementation).
- **Handoff location:** project's `handoff/` directory. The dev codebase references it via frontmatter. `handoff-to-dev` updates both sides for bidirectional traceability.
- **`continue-dev`:** reads dev `AGENTS.md` + git log, follows the frontmatter link back to the project handoff for the current phase. Multi-phase PRDs default to phase-by-phase with HITL review; `/goal` runs all phases without stopping.
- **`archive-dev` / `delete-dev`:** mirror the project equivalents (`dev/_archive/`, hard local delete with confirmation, never the remote repo).

### Cross-Agent Skills

- **`offload`:** collects context into a self-contained markdown file for any LLM. Deferred to sub-workflows.
- **`ingest`:** external results via pipeline (Gemini → Docs → GAS → webhook → local daemon → Hermes → Discord). Deferred to sub-workflows.
- **Both omitted from the general diagram.**

### Workflow Architecture

- **Wiki is not a state.** `save-to-wiki` is a self-loop side-effect on Idea, Project, Dev.
- **Progressive disclosure:** Project and Dev own sub-workflow files. The Idea state stays lightweight — its guidance lives in `vault/inbox/AGENTS.md`, no sub-workflow file.
- **Discovery chain:** skill → parent `AGENTS.md` → workflow file. Two-method redundancy: each skill reads the parent `AGENTS.md`; each per-project/per-dev `AGENTS.md` points up to its parent.
- **Skills are agent-agnostic** and live in `vault/skills/` (public repo). They encode patterns, not absolute paths.

### Governance Artifacts

Structural contracts are RULEs (human doc) paired with archgate ADRs + `.rules.ts`, not standalone template files:

- **Idea format:** `RULE-007-idea` + `GEN-008-idea` (+ `.rules.ts`). Defines the inbox entry schema, status enum, refined-field presence, ≤20 cap.
- **Handoff format:** `RULE-006-handoff` + `GEN-007-handoff` (+ `.rules.ts`). Defines handoff frontmatter.
- **Project scaffold:** already governed by `RULE-004` / `GEN-005` — no new artifact.

## Testing

### Automated Test Plan

- **Inbox schema enforcement:** `GEN-008` rules.ts flags an inbox with >20 ideas, a missing/invalid `status`, or a `refined` idea missing `context`/`decisions`.
- **Handoff schema enforcement:** `GEN-007` rules.ts flags a handoff file missing required frontmatter or with an invalid `type`.
- **Workflow readability:** feed the Mermaid diagram to an LLM. Verify it identifies all states/transitions and refuses an illegal path (e.g., `Dev → Idea`).
- **Skill isolation:** each skill, given a known workspace state, produces only the documented file/frontmatter changes.
- **Cascading delete safety:** project linked to one exclusive + one shared dev; `delete-project` removes the exclusive, preserves the shared, keeps surviving references intact.
- **Archive + link integrity:** archiving a project moves it to `_archive/`, rewrites inbound links, and active-scan skills skip it.
- **Handoff bidirectional traceability:** `handoff-to-dev` writes the handoff in `handoff/`, links project→dev and dev→handoff.

### Manual Verification

- [ ] Run `capture-idea` twice; expect two numbered bullets in `INBOX.md` with `status: raw`.
- [ ] Fill the inbox to 20; run `capture-idea`; expect refusal + discard/archive prompt.
- [ ] Run `refine-idea` on a raw idea; expect a grilling session, then `status: refined` with `context` + `decisions` sub-bullets.
- [ ] Run `archive-idea`; expect the bullet gone from `INBOX.md`, present in `inbox/ARCHIVE.md`.
- [ ] Run `discard-idea`; expect the bullet gone and the rest renumbered.
- [ ] Run `create-project` on a refined idea; expect a `P-###-<slug>/` folder passing RULE-004; `archgate check` green.
- [ ] Run `add-to-project`; expect an Inbound handoff in the project's `handoff/` passing RULE-006.
- [ ] Paste the Mermaid diagram into a fresh LLM chat; ask for `Dev → Idea`; expect refusal.
- [ ] Edit `INBOX.md` to break a rule (21 ideas, or refined missing `decisions`); run `archgate check`; expect a violation.

## Out of Scope

- **Project and Dev sub-workflow files** (separate PRDs).
- **Project-state and Dev-state skills** beyond what this slice needs (`continue-project`, `update-project`, `handoff-to-dev`, `create-dev`, `archive-project`, `delete-project`, `continue-dev`, `archive-dev`, `delete-dev`).
- **`save-to-wiki`** — deferred until llm-wiki is set up.
- **`offload` / `ingest`** — deferred to sub-workflows.
- **Inbox triage skill** — ad-hoc prompting suffices.
- **Unarchive skills** — manual/ad-hoc.
- **Execution engine** — workflows are documentation, not executable state machines.
- **Discord bot/webhook integration** — Scarlet's Discord interface is unchanged.

## Progress

### Idea-state vertical slice (current `/goal`)

Fully usable, testable Idea state: 7 skills + governance + scaffolding.

- [x] General workflow diagram (`vault/workflows/WORKFLOW-001-general.md`)
- [ ] `RULE-006-handoff` + `GEN-007-handoff` (+ rules.ts)
- [ ] `RULE-007-idea` + `GEN-008-idea` (+ rules.ts)
- [ ] Amend `RULE-004` / `GEN-005` — drop stale `IDEA-###` folder language
- [ ] Fix root `AGENTS.md` (`handoffs`→`handoff`); `WORKFLOW-001` (`P00X`→`P-###`, add `archive-idea`)
- [ ] `vault/INBOX.md` + `vault/inbox/ARCHIVE.md` + `vault/inbox/AGENTS.md`
- [ ] `capture-idea`
- [ ] `brainstorm-idea`
- [ ] `refine-idea`
- [ ] `discard-idea`
- [ ] `archive-idea`
- [ ] `create-project`
- [ ] `add-to-project`

### Later slices (out of scope here)

- [ ] Project sub-workflow + project-state skills
- [ ] Dev sub-workflow + dev-state skills (`create-dev` blocked: `dev/AGENTS.md`)
- [ ] `save-to-wiki` (blocked: llm-wiki)
- [ ] `offload`, `ingest`

## Further Notes

- **RULE-004 has stale idea language.** Its `IDEA-###` folder clause predates this design; ideas are now lightweight bullets, not folders. Amend RULE-004 + GEN-005 to scope them to projects only.
- **`vault/inbox/` holds `ARCHIVE.md` + `AGENTS.md` only** — no per-idea files.
- **The `[*]` start state** means `capture-idea` / `brainstorm-idea` are invokable from anywhere; no explicit Project/Dev → Idea arrows needed.

## Appendix: Grill Session Decisions Log

| # | Question | Decision | Rationale |
|---|----------|----------|-----------|
| 1 | Where do Ideas live physically? | **One file — `vault/INBOX.md`, numbered bullets. No per-idea files or folders** | Lightweight; supersedes earlier hybrid model |
| 2 | Idea entry format? | **Numbered top-level bullet + typed `key: value` sub-bullets (`status`, `description`, `tags`, `context`, `decisions`)** | List = AST for archgate enforcement |
| 3 | Raw vs refined? | **`status: raw \| refined` field; refined adds `context` + `decisions`** | Flipping a field is less error-prone for an LLM than moving bullets between sections |
| 4 | Inbox cap? | **20 active ideas; `capture-idea` refuses at cap, prompts discard/archive** | Keeps inbox scannable |
| 5 | `description` field? | **Added; fillable at capture; no per-idea line cap** | Bit of structure at capture time |
| 6 | `brainstorm-idea` output? | **Transient chat-only; scans projects + inbox; persists nothing** | Exploration; persistence is a separate action |
| 7 | `discard-idea`? | **Hard delete the bullet, renumber** | Ideas are cheap and pre-project |
| 8 | `archive-idea`? | **New 7th skill — move bullet to `inbox/ARCHIVE.md`, invokable anytime** | Symmetric with discard; preserves revisitable ideas |
| 9 | `refine-idea` mechanics? | **Invoke `grilling`, compress to `context`+`decisions`, set `refined`** | Reuse grilling within the one-file constraint |
| 10 | Project ID format? | **`P-###-<slug>` per RULE-004. `P00X` was wrong — corrected** | RULE-004 is archgate-enforced |
| 11 | `create-project` scaffold source? | **RULE-004 is the template; no separate template file** | Avoids drift; already enforced |
| 12 | Handoff directory name? | **`handoff/` per RULE-004; fix AGENTS.md + PRD** | RULE-004 is enforced |
| 13 | Handoff format home? | **`RULE-006-handoff` + `GEN-007` + rules.ts** | Consistent with governance pattern; shared with `handoff-to-dev` |
| 14 | Idea format enforcement? | **`RULE-007-idea` + `GEN-008` + rules.ts (AST: cap, status, refined fields)** | Distinct artifact; AST enforcement requested |
| 15 | Governance naming? | **`idea`, not `idea-inbox`** | Simpler name |
| 16 | 200-line cap on inbox? | **N/A — `INBOX.md` is outside `GEN-005`'s `vault/projects/` scope** | No exemption needed |
| 17 | Idea sub-workflow file? | **None — keep Idea lightweight; guidance in `vault/inbox/AGENTS.md`** | Progressive disclosure only where detail warrants it |
| 18 | `archive-idea` in general diagram? | **Yes, alongside `discard-idea` (`Idea → [*]`)** | Symmetric with discard |
| 19 | Vertical slice scope? | **All 7 idea-state skills + governance + scaffolding — fully usable/testable** | "Vertical" = exercise the entire Idea state |
| 20 | Wiki a state? | **No — `save-to-wiki` is a self-loop side-effect** | Saving doesn't exit the current state |
| 21 | Who executes skills? | **Agent-agnostic; primarily Scarlet via Discord** | Portability |
| 22 | Where do skills live? | **`vault/skills/` (public repo)** | Portfolio value; paths are conventions |
| 23 | Sub-workflow discovery? | **Skill → parent `AGENTS.md` → workflow; two-method redundancy** | Reliability with LLM agents |
| 24 | Offload/ingest in diagram? | **Omitted; appear in sub-workflows** | Cross-cutting; clutters top-level |
| 25 | Can Project/Dev generate Ideas? | **No new transitions — `capture-idea` from `[*]` is universal** | `[*]` = invoke from anywhere |
