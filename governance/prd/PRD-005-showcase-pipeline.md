---
title: "Showcase Pipeline"
id: PRD-005
status: ready
created: 2026-06-22
---

## Problem Statement

The AI Workspace acts as a private second brain holding sensitive data (wiki, projects). Its underlying framework must be published as a public showcase repository. Manual extraction is tedious and carries high risk of leaking private data into public files or commit history.

## Solution

An automated GitHub Action pipeline running on the private repository. Triggered by a release tag, it copies explicitly whitelisted framework files, injects sanitized stub files from `.showcase-stubs/` to replace private data, generates a changelog from private commit messages filtered by allowed scopes, and opens a Pull Request on the public showcase repository with a single flat commit.

## User Stories

1. [ ] As an AI Workspace user, I want to trigger a public release by creating a git tag in the private repository, so the publishing process automates.
2. [ ] As an AI Workspace user, I want the pipeline to copy only files listed in a `.showcaseinclude` whitelist, preventing newly created private folders from leaking.
3. [ ] As an AI Workspace user, I want the pipeline to overwrite specific private files with sanitized versions from `.showcase-stubs/`, providing a complete structural showcase without exposing private data.
4. [ ] As an AI Workspace user, I want the pipeline to merge private commit messages into one release commit, keeping public repo history clean.
5. [ ] As an AI Workspace user, I want the pipeline to filter commit messages by conventional commit scopes, preventing sensitive commit messages from leaking.
6. [ ] As an AI Workspace user, I want the pipeline to open a Pull Request on the public repository, allowing manual verification before files go live.

## Implementation Decisions

- **Trigger**: GitHub Action triggered on tag push (e.g., `v*`).
- **Data Filtering**: Explicit whitelist via `.showcaseinclude` file.
  - Excludes `.obsidian` entirely.
  - Whitelists vault framework files: `vault/*/AGENTS.md`, `vault/*/CLAUDE.md`, `vault/skills/**`.
  - Whitelists root framework: `.agents/`, `.archgate/`, `.claude/`, `.husky/`, `governance/`, `scripts/`, and root configuration files.
- **Stub Injection**: A `.showcase-stubs/` directory overlays copied files.
  - Injects `INDEX.md` stubs for private vault folders.
  - Injects `INBOX.md` stub with onboarding ideas.
  - Injects `.keep` stub in `dev/`.
- **Git History**: Flat history (single commit per release).
- **Commit Message Generation**: Programmatic extraction of private commit messages between releases, filtered by scope.
- **Delivery**: Pipeline opens a Pull Request on public repository's `main` branch for final safety check.

## Testing

### Automated Test Plan

- Verify action triggers on tag creation.
- Verify copy mechanism strictly respects `.showcaseinclude`.
- Verify `.showcase-stubs/` correctly overwrites whitelisted real files.
- Verify changelog generator includes allowed scopes and strips excluded scopes.
- Verify generated commit message handles multi-line commits smoothly.
- Verify pipeline successfully opens Pull Request against target repository using Personal Access Token.

### Manual Verification

- [ ] Create a dummy private file, tag a release, verify it does not appear in generated PR.
- [ ] Create a dummy commit with a blacklisted scope, tag a release, verify message does not appear in generated PR.
- [ ] Review generated Pull Request on public repository to confirm only one flat commit was created.
- [ ] Verify `dev/` contains only `.keep` and `vault/INBOX.md` contains onboarding content in generated PR.

## Out of Scope

- Direct push to public repository's `main` branch.
- Bidirectional syncing.
- Submodule-based synchronization.

## Progress

- [ ] Define `.showcaseinclude` file.
- [ ] Create `.showcase-stubs/` directory with `INBOX.md`, `INDEX.md`, and `.keep` stubs.
- [ ] Write script to extract and filter commit messages.
- [ ] Create `.github/workflows/publish-showcase.yml` GitHub Action.
- [ ] Provision target public template repository.
