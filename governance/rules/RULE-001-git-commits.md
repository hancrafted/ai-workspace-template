# RULE-001: Git Commits

Workspace git only — dev sub-repos excluded.

## Scope

One commit = one scope. Never mix. Commit dependencies first.

**Scopes:** 
- `root` (repo-root files only)
- `vault` (vault-root files only)
- `wiki`
- `workflows`
- `projects` (projects-root files only)
- `projects/P00X` (per project)
- `skills` (skills-root files only)
- `skills/<name>` (per skill)
- `governance` (governance-root files only)
- `rules`
- `prd`
- `tmp`
- each dot-dir (`.archgate`, `.agents`, etc.).

Unlisted top-level dirs default to own scope.

## Message

[Conventional Commits](https://conventionalcommits.org/en/v1.0.0/) + [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) body.

Types: `feat` `fix` `docs` `chore` `refactor` `ci` — use `!` for breaking changes.

```
type(scope): subject

### Added|Changed|Deprecated|Removed|Fixed|Security
- description

Source: path/to/prd-or-handoff
```

Trailers (`Source:`, `Handoff:`, `Story:`) required when a source exists.
