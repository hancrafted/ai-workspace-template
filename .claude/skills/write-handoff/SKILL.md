---
name: write-handoff
description: Compact the current conversation into a handoff document formatted per RULE-006.
argument-hint: "What will the next session be used for?"
disable-model-invocation: true
---

Write a handoff document summarising the current conversation so a fresh agent can continue the work.

## 1. Determine Location
- If there is a project in context, save the handoff document to the project's `handoff/` directory.
- If there is no project in context, save it to `/Users/han/ai-workspace/vault/tmp/`.

## 2. Apply Format
Follow the strict format defined in `/Users/han/ai-workspace/governance/rules/RULE-006-handoff.md`. 
Ensure the document opens with the required YAML frontmatter (`title`, `source`, `type`, `created`, etc.). For instance, if this is merely a session handoff to another AI model, use `type: Session`.

## 3. Write Body
- State the ask, context, and acceptance signal. Keep it terse and telegraphic.
- Include a "suggested skills" section in the document to guide the next agent.
- Do not duplicate content already captured in other artifacts (PRDs, plans, ADRs, issues, commits, diffs). Reference them by path or URL instead.
- Redact any sensitive information (API keys, passwords, PII).
- If the user passed arguments, treat them as a description of what the next session will focus on and tailor the document accordingly.
