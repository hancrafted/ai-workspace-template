# Governance Directory Agent Guide

Rules, PRDs and conventions for managing the entire workspace. Any work that fundementally changes how this workspace behaves m

## 1. Directory Structure

- `governance/prd/`: Global Product Requirement Documents (PRDs).
- `governance/rules/`: Global rule definitions. Managed according to `governance/rules/AGENTS.md`.

## 3. Managing Rules

Global rules define constraints validated by Archgate or hooks.

### Filename Format
- Must follow `RULE-002`: `RULE-###-<slug>.md` (e.g., `RULE-001-git-commits.md`).
- Must live strictly under `governance/rules/`.