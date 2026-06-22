# Rules Directory Agent Guide

Meta-rules and procedures for reading, modifying, and enforcing global rules and ADRs in the `ai-workspace`.

Read the [INDEX.md](INDEX.md) for an overview of all rules and when they apply.

## 1. Guideline Priority & Application

Ground rules defined in `governance/rules/` apply to all directories in the workspace and are enforced by Archgate and Husky per commit.

## 2. Naming Conventions

All files under `governance/rules/` and `.archgate/adrs/` must adhere strictly to [RULE-002](RULE-002-file-and-folder-naming-convention.md):

## 3. Modification and Creation Lifecycle

To add, edit, or remove any global rule, agents must execute the following atomic steps:

### A. Propose & Approve Plan
- Define the proposed rule or change in a PRD or ADR first, and obtain explicit user approval in Planning Mode.

### B. Rule Automation (Optional)
If a rule is automated, a companion TypeScript file named `GEN-###-<slug>.rules.ts` must be created or updated under `.archgate/adrs/`.
- The companion file must export a default `RuleSet` satisfying `RuleSet` type interface.
- Never write ad-hoc scripts outside `.archgate/adrs/` for structural checks.

### C. Update Index
- Add an entry for the new rule in [governance/rules/INDEX.md](INDEX.md) following [RULE-003](RULE-003-index.md).

### D. Pair the RULE with an ADR
A structural rule is a **trio**: the human `RULE-###-<slug>.md` here, a paired archgate ADR `GEN-###-<slug>.md` in `.archgate/adrs/`, and (if automated) its `GEN-###-<slug>.rules.ts`. RULE and GEN numbers are independent and routinely differ (`RULE-004`↔`GEN-005`, `RULE-007`↔`GEN-008`) — link the two by cross-reference in each doc's References, never assume matching numbers. The GEN ADR `id` and `<slug>` must match its `.rules.ts` basename.

## 4. Enforcement Scope Principle

Archgate `.rules.ts` checks must be **structural and deterministic** — presence, naming, frontmatter schema, format/shape (binary 1/0). Never encode prose or content-quality judgments (terseness, "no fluff", narrative/paragraph bans) as rules; those belong to authoring skills plus human-with-AI review. In each RULE, tag every obligation `[enforced]` (archgate) or `[review]` (human).
