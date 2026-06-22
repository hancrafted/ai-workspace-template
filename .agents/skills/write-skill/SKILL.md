---
name: write-skill
description: Create a new custom skill based on matt pocock's writing-great-skills, save it in vault/skills, and symlink it to agent folders.
argument-hint: "Name of the new skill to create"
disable-model-invocation: true
user-invocable: false
requires: 
  - writing-great-skills
---

Create a new custom skill folder under `vault/skills/` and symlink it directly to the agent runtimes.

## Steps

### 1. Draft the Skill
- Follow the guidelines in `writing-great-skills` to draft the new skill.
- Save the skill file to `/Users/han/ai-workspace/vault/skills/<skill-name>/SKILL.md`.

### 2. Symlink to Agent Subdirectories
Create relative symbolic links to the newly created folder from both agent runtimes:
```bash
ln -s "../../vault/skills/<skill-name>" "/Users/han/ai-workspace/.agents/skills/<skill-name>"
ln -s "../../vault/skills/<skill-name>" "/Users/han/ai-workspace/.claude/skills/<skill-name>"
```

### 3. Verify
Verify that the symlinks resolve correctly by listing the target directories:
```bash
ls -la "/Users/han/ai-workspace/.agents/skills/<skill-name>"
ls -la "/Users/han/ai-workspace/.claude/skills/<skill-name>"
```

