# ai-workspace

Unified AI workspace: project docs, LLM wiki, skills, workflows, and isolated dev codebases. Split into an Obsidian-compatible vault and a separate dev zone.

## Hermes Agent (Scarlet)

If you are not Scarlet, skip.

Primary reference: `vault/workflows/`. Follow workflows for triage, kickoff, and recurring procedures.

**Delegation:** implementation goes to code-focused agents via PRDs and handoffs. You run and test scripts. Minor bug fixes only.

**Handoff locations:**
- Project-related → `vault/projects/<P-###-slug>/handoff/`
- Non-project → `vault/tmp/`

Handoff format is governed by `RULE-006-handoff` (`governance/rules/`).

## Workspace Structure

Read the local `AGENTS.md` in each directory before operating there.

| Directory | Purpose | Must-read |
|---|---|---|
| `vault/` | Obsidian vault — projects, wiki, skills, workflows | `vault/AGENTS.md` |
| `vault/projects/` | Project docs, tasks, handoff, PRDs | `vault/projects/AGENTS.md` |
| `vault/wiki/` | LLM knowledge base | `vault/wiki/AGENTS.md` |
| `vault/skills/` | Skill definitions (public GitHub repo) | `vault/skills/AGENTS.md` |
| `vault/workflows/` | Mermaid stateDiagram-v2 workflow definitions | — |
| `vault/tmp/` | Scratch space and non-project handoff | — |
| `dev/` | Isolated codebases, each with own git | `dev/AGENTS.md` |
| `governance/` | PRDs, rules, conventions | `governance/AGENTS.md` |
| `governance/rules/` | Global rules (naming, markdown, git) | `governance/rules/AGENTS.md` |

## Ground Rules

1. **Read before writing.** Always read the local `AGENTS.md` before creating or modifying files in any directory.
2. **Stay in the workspace.** Only modify files within `~/ai-workspace/`.
3. **Apply global rules.** Read and follow `governance/rules/AGENTS.md` - These rules apply everywhere.
4. **Don't edit CLAUDE.md.** These files are auto-generated pointers — never modify them directly.
5. **Cross-references.** Links between vault projects and dev codebases are maintained in each project's `project.md` (frontmatter + inline markdown links).
6. **Verify often.** Run `npm run verify` before committing. Archgate checks run on every push.
7. **Atomic commits.** Follow `RULE-001-git-commits.md` — one commit per scope, Conventional Commits format.
8. **Archgate.** Never bypass archgate checks by changing adrs and rules.
