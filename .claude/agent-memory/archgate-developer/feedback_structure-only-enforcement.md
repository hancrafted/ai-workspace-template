---
name: feedback-structure-only-enforcement
description: Archgate rules must enforce structure only (binary 1/0); content/prose quality is human+AI, never linted.
metadata:
  type: feedback
---

When writing archgate `.rules.ts` checks, keep them **dumb and structural** — presence, naming, frontmatter schema, format/shape, all binary (1/0), all hard errors.

**Why:** prose/content quality (terseness, "no fluff", paragraph bans) can't be judged deterministically; linting it produces false positives and fights good writing. The user explicitly rejected a prose-ban rule. Quality belongs to authoring skills + human-with-AI review.

**How to apply:** split each contract into `[enforced]` (archgate structural) vs `[review]` (human) obligations and tag them in the RULE doc. Empty/placeholder content should pass structural checks (e.g. a `wip` PRD with empty headers is valid). Codified in `governance/rules/AGENTS.md §4` (Enforcement Scope Principle). See [[feedback-terse-llm-writing]].
