---
title: "AI Workspace Structure & Governance Baseline"
id: PRD-001
status: in-progress
created: 2026-06-19
---

## Problem Statement

The ai-workspace needs a foundational governance and architectural baseline to scale agentic operations. The standalone Hermes v1.0 structure outgrew its design: project state split across PM docs and code, non-version-controlled skills, ad-hoc workflows, and missing governance config (e.g. `AGENTS.md`). We need a unified, structurally validated baseline that isolates workflows and guides AI agents efficiently.

## Solution

Restructure the workspace under `~/ai-workspace/` with a governance baseline split into two zones:

- **`~/ai-workspace/vault/`** — Obsidian vault holding project docs, the LLM wiki, skills (nested git repo), workflow definitions, and two-level index files for progressive-disclosure navigation.
- **`~/ai-workspace/dev/`** — Isolated directory for active codebases, excluded from Obsidian indexing. Each codebase is a local git repo with optional remote.

Vault projects reference dev codebases via frontmatter, replacing the old `dev-registry.yaml`. Handoffs live in `handoff/` directories; `source` and `type` frontmatter give bidirectional traceability.

Skills become a standalone public GitHub repo inside `vault/skills/`, deployed to the runtime via `npx skills add`.

Workflows are Mermaid `stateDiagram-v2` diagrams in `vault/workflows/`, readable by humans and LLMs. A generic frontmatter resolver assembles context deterministically across the workspace.

## User Stories

1. [x] As an operator, I want project docs, wiki entries, skills, and workflow definitions browsable from one Obsidian vault, so that I have one entry point for the AI workspace.
2. [x] As an operator, I want active codebases isolated from the vault in a separate `dev/` directory, so that dependency installs and build artifacts do not affect Obsidian indexing or performance.
3. [ ] As a developer, I want a project's `project.md` frontmatter to list related codebases, and dev codebases to reference back to project handoffs, so that I can navigate N:M relationships deterministically.
4. [ ] As a developer, I want custom skills managed in a dedicated public GitHub repo (`vault/skills/`), so that they are version-controlled, shareable, and serve as a portfolio.
5. [ ] As an operator, I want to deploy skills to the Hermes runtime with `npx skills add`, so that the install path is identical for my local environment and external consumers.
6. [ ] As an operator, I want workflow definitions as Mermaid `stateDiagram-v2` diagrams in markdown, so that they render natively in Obsidian and GitHub and are understood by LLMs without custom tooling.
7. [ ] As a Hermes agent, I want a generic frontmatter resolver that recursively parses `must-read` references from any markdown file's frontmatter, so that skills assemble context deterministically.
8. [ ] As a Hermes agent, I want a project-specific wrapper around the resolver that locates a project's `AGENTS.md` by Project ID, so that I load project context in one call.
9. [x] As an operator, I want a root `INDEX.md` and per-section `INDEX.md` files (projects, skills, wiki), so that I browse the workspace hierarchically without relying on Obsidian search alone.
10. [ ] As an operator, I want the vault to be a private GitHub repo (skills subdirectory excluded via `.gitignore`), so that project docs and wiki version separately from the public skills repo.
11. [x] As a developer, I want every dev codebase to have local git initialized, with an optional remote, so that all code is version-controlled whether or not it's pushed upstream.

## Implementation Decisions

- **Root path:** `~/ai-workspace/`. Short, fast to type on mobile.
- **Vault boundary:** `~/ai-workspace/vault/` is the Obsidian vault. Markdown-only. Private GitHub repo. `vault/skills/` excluded from vault git via `.gitignore` (skills has its own public repo).
- **Dev boundary:** `~/ai-workspace/dev/` holds active codebases. Each is a local git repo (remote optional). Excluded from Obsidian indexing.
- **Folder structure:**
  ```
  ~/ai-workspace/
  ├── vault/                          ← Obsidian vault (private GitHub repo)
  │   ├── INDEX.md                    ← Root index (progressive disclosure L1)
  │   ├── projects/
  │   │   ├── INDEX.md                ← Projects index (progressive disclosure L2)
  │   │   └── P00X/
  │   │       ├── project.md          ← Frontmatter links to dev codebases
  │   │       ├── tasks.md
  │   │       ├── AGENTS.md           ← Project-level instructions (links to workflows)
  │   │       ├── CLAUDE.md           ← Required redirect to AGENTS.md
  │   │       ├── prd/
  │   │       └── handoff/            ← Handoffs to dev (with source/type frontmatter)
  │   ├── wiki/                       ← LLM-wiki
  │   ├── skills/                     ← Public GitHub repo (.gitignored from vault)
  │   └── workflows/
  │       └── <workflow-name>.md      ← Mermaid stateDiagram-v2
  └── dev/                            ← Codebases (excluded from Obsidian)
      └── <codebase-name>/            ← Each has local git, optional remote
          ├── AGENTS.md               ← Frontmatter links to project handoffs
          └── ...
  ```
- **Cross-referencing vault↔dev:** Frontmatter links only. Outbound links are standard. The old `dev-registry.yaml` is dropped. Bidirectional traceability runs between project `handoff/` docs and dev `AGENTS.md` frontmatter.
- **Workflow format:** Mermaid `stateDiagram-v2` in markdown under `vault/workflows/`. Human-readable, Obsidian-renderable, LLM-parseable.
- **Skills deployment:** `vault/skills/` is the single source of truth (public GitHub repo). `~/.hermes/skills/` is the ephemeral runtime target. `npx skills add` overwrites `~/.hermes/skills/` with the latest skills-repo state.
- **Frontmatter resolver:** Generic tool that takes a markdown path, reads its frontmatter, follows `must-read` references recursively, and returns aggregated content.
- **Progressive disclosure:** Two-level index. Root `INDEX.md` links to sections. Each section (`projects/`, `skills/`, `wiki/`) has its own `INDEX.md`.

## Testing

### Automated Test Plan

Tests validate external behavior and structural correctness, not implementation internals.

- **Boundary isolation:** Run `npm install` of a large dependency inside `~/ai-workspace/dev/test-project/`. Verify zero file-watch events, indexing activity, or memory spikes in the Obsidian process monitoring `~/ai-workspace/vault/`.
- **Frontmatter resolver:** Create a test markdown file with nested `must-read` references (3 levels deep, including a circular reference). Run the resolver. Verify it returns all referenced content in order, handles the cycle gracefully, and does not hang or crash.
- **Skills deployment:** Run `npx skills add` from a clean state. Verify `~/.hermes/skills/` is fully overwritten with the latest git state. Verify Hermes loads the deployed skills.
- **Workflow readability:** Feed a Mermaid `stateDiagram-v2` workflow to an LLM. Verify it identifies states and transitions and refuses to hallucinate invalid paths.

### Manual Verification

- [ ] In `dev/test-project/`, run `npm install` of a large package. Watch Obsidian (open the vault) and confirm no reindex, no file-watch spike, no memory jump.
- [ ] Hand-build a 3-level `must-read` chain with one cycle, run the resolver, and read the output to confirm full content in order and no hang on the cycle.
- [ ] From a clean `~/.hermes/skills/`, run `npx skills add`, then list the directory and confirm it matches the skills repo; load a skill in Hermes to confirm it works.
- [ ] Paste a `stateDiagram-v2` workflow into an LLM chat and ask for the states and transitions; confirm the answer matches the diagram and invents no paths.

## Out of Scope

- Modifications to the Hermes agent binary or internal memory/summarization logic.
- The `~/.hermes/` directory structure (config, auth, cron, cache) — unchanged aside from deployed skills.
- Discord server configs, webhooks, or gateway integrations.
- Background cron scheduling engines.
- A runtime execution engine for workflows (workflows are documentation, not executable state machines).

## Progress

### 1. Root and Directory AGENTS.md Files
- [x] **[Root AGENTS.md](../../AGENTS.md)**: Repo-level rules detailing the workspace layout, boundaries, and global conventions.
- [x] **[governance/AGENTS.md](../AGENTS.md)**: Rules for writing PRDs, managing rules, and naming/organization.
- [x] **[governance/rules/AGENTS.md](../rules/AGENTS.md)**: Meta-rules for modifying global guidelines.
- [ ] **[vault/AGENTS.md](../../vault/AGENTS.md)**: Strict markdown-only guidelines and Obsidian compatibility conventions.
- [ ] **[vault/projects/AGENTS.md](../../vault/projects/AGENTS.md)**: Structural requirements for projects (`project.md`, `tasks.md`, etc.).
- [ ] **[vault/wiki/AGENTS.md](../../vault/wiki/AGENTS.md)**: Reference wiki patterns, naming, and link format conventions.
- [ ] **[vault/skills/AGENTS.md](../../vault/skills/AGENTS.md)**: Coding conventions for authoring high-quality skills.
- [ ] **[dev/AGENTS.md](../../dev/AGENTS.md)**: Work-isolation instructions, prohibiting committing codebase dependencies/build artifacts.

### 2. Global Rules & Conventions
- [ ] `governance/rules/markdown-conventions.md`: Frontmatter structure, header styling, indexing requirements.
- [ ] `governance/rules/naming-conventions.md`: File naming, casing, standard ID prefix mapping (e.g. `P00X`, `PRD-00X`).
- [x] `governance/rules/RULE-001-git-commits.md`: Commit standards, hook validations, atomic scopes.

### 3. Progressive Disclosure Indexes
- [x] `vault/INDEX.md`
- [x] `vault/projects/INDEX.md`
- [ ] `vault/wiki/INDEX.md`
- [ ] `dev/INDEX.md`

### 4. Automated Compliance (Archgate)
- [x] **ADR-001**: Ensure `CLAUDE.md` exists and contains the correct link wherever `AGENTS.md` is present.
- [ ] **ADR-003**: Require `INDEX.md` in all vault subfolders.
- [ ] **ADR-004**: Markdown-only validation under `vault/`.

## Further Notes

- **`npx skills add` scope:** Needs its own mini-spec. Key decisions: pulling from GitHub directly, branch/tag targeting, full-overwrite logic.
- **Frontmatter resolver scope:** The recursive `must-read` parser needs its own mini-spec.
- **Obsidian plugins:** Consider the Dataview plugin for dynamic queries across project metadata (future enhancement).
</content>
</invoke>
