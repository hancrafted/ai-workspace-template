# Workflows Directory Agent Guide

Mermaid `stateDiagram-v2` definitions of workspace lifecycle procedures.

## Purpose

Workflows document how work moves through the workspace. They are documentation,
not an execution engine. Agents read them to find the right skill for a
transition and to respect state constraints.

## Files

- `WORKFLOW-001-general.md` — top-level lifecycle: **Idea → Project → Dev**.
  Start here. High-level by design; each state owns a sub-workflow.

## Conventions

- Filename: `WORKFLOW-###-<slug>.md` (GEN-004 / RULE-002). Auto-increment `###`.
- Each transition names a skill in `vault/skills/`.
- Progressive disclosure: keep the general diagram scannable; push transition
  detail into per-state sub-workflows (`WORKFLOW-###-<state>.md`).
- Discovery chain: skill → parent `AGENTS.md` → workflow file.

Source: governance/prd/PRD-002-general-workflow.md
