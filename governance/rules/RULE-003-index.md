# Rule: INDEX.md

**Targets:** `INDEX.md` in Root, L1, and L2 directories.
**Goal:** Enforce AST-predictable agent indexing.

## AST Structure

**1. Context Headers (`heading`)**
- **Depth 1:** `#[Folder Title] Index` (e.g., `# Project Index`, `# Root Index`).
- **Depth 2:** Exact string: `## Navigate to a entries \`AGENTS.md\` and read specific instructions`
- **Depth 2:** Container: `## 🗂️ [Folder Title] Registry`

**2. Entries (`heading` & `list`)**
Nested sequentially under the Registry H2.
- **Depth 3:** ID only (e.g., `### P001`). MUST be unique per file.
- **Unordered List:** 
  1. `- **Name**:` Either the plain text slug (e.g., `core-auth-service`) for folder entries, or a Markdown link pointing to the file (e.g., `[index](RULE-003-index.md)`) for file entries.
  2. `- **Description**: <text>` (**Constraint:** Max 100 characters).
  3. `- **AGENTS.md**: <link node>` (**Constraint:** Relative paths ONLY. REQUIRED for folders, MUST NOT exist for files).

## 🚫 Rejections (Strict Failures)
1. File contains YAML frontmatter (`---`).
2. A `Description` exceeds 100 characters.
3. An `AGENTS.md` link uses an absolute path.
4. Duplicate Depth 3 IDs exist.