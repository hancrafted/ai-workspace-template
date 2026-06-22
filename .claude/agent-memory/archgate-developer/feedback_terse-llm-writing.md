---
name: feedback-terse-llm-writing
description: User wants terse, telegraphic, no-fluff prose in any document meant primarily for LLMs.
metadata:
  type: feedback
---

For docs whose primary consumer is an LLM (PRDs, skills, handoffs, ADRs), write **telegraphic but unambiguous**: shorter is better.

**Why:** these docs are implementation input and get human-reviewed; fluff wastes tokens and review time. If a sentence reads clearly with fewer words, cut them.

**How to apply:** active voice; one idea per sentence; cut hedges/intensifiers (*just, simply, very, really, in order to*); drop articles where meaning stays unambiguous; prefer short Anglo-Saxon words; table/list over paragraph for structured data; no marketing adjectives. Codified for PRDs in `governance/rules/RULE-005-prd.md §6`, but the preference is general — apply it to anything LLM-facing.
