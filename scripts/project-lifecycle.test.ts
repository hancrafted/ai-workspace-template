import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { promises as fs } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { archiveProject, deleteProject, parseProjectMeta, setStatusArchived } from "./project-lifecycle";

let root: string;

async function write(rel: string, content: string) {
  const abs = path.join(root, rel);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, content);
}
async function read(rel: string) {
  return fs.readFile(path.join(root, rel), "utf8");
}
async function exists(rel: string) {
  try {
    await fs.access(path.join(root, rel));
    return true;
  } catch {
    return false;
  }
}

// Scaffold a project P-001-foo plus inbound refs (mutable + protected) and a projects INDEX.
async function scaffold(opts: { codebases?: boolean } = {}) {
  const fm = [
    "---",
    'title: "Foo"',
    'id: "P-001"',
    "status: active",
    "priority: normal",
    "created: 2026-06-01",
    ...(opts.codebases ? ["codebases:", "  - dev/foo-api/AGENTS.md"] : []),
    "---",
    "",
    "# Foo",
  ].join("\n");
  await write("vault/projects/P-001-foo/project.md", fm);
  await write("vault/projects/P-001-foo/AGENTS.md", "# Foo\n");
  await write("vault/projects/P-001-foo/CLAUDE.md", "READ [AGENTS.md](./AGENTS.md)\n");
  await write(
    "vault/projects/INDEX.md",
    [
      "# Projects Index",
      "",
      "## 🗂️ Projects Registry",
      "",
      "### P-001-foo",
      "- **Name**: P-001-foo",
      "- **Description**: Foo project.",
      "- **AGENTS.md**: [AGENTS.md](./P-001-foo/AGENTS.md)",
      "",
      "### P-002-bar",
      "- **Name**: P-002-bar",
      "- **Description**: Bar project.",
      "- **AGENTS.md**: [AGENTS.md](./P-002-bar/AGENTS.md)",
      "",
    ].join("\n"),
  );
  // mutable inbound reference
  await write("vault/wiki/notes.md", "Background: see vault/projects/P-001-foo/AGENTS.md for context.\n");
  // protected inbound reference
  await write("vault/skills/demo/SKILL.md", "Example uses vault/projects/P-001-foo/project.md\n");
}

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "lifecycle-"));
});
afterEach(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

describe("parseProjectMeta", () => {
  it("reads status and block-list codebases", () => {
    const meta = parseProjectMeta('---\nstatus: active\ncodebases:\n  - dev/a/AGENTS.md\n  - dev/b/AGENTS.md\n---\n');
    expect(meta.status).toBe("active");
    expect(meta.codebases).toEqual(["dev/a/AGENTS.md", "dev/b/AGENTS.md"]);
  });
  it("reads inline codebases and absent codebases", () => {
    expect(parseProjectMeta("---\nstatus: active\ncodebases: [dev/a/AGENTS.md]\n---").codebases).toEqual([
      "dev/a/AGENTS.md",
    ]);
    expect(parseProjectMeta("---\nstatus: active\n---").codebases).toEqual([]);
  });
});

describe("setStatusArchived", () => {
  it("flips only the frontmatter status line", () => {
    expect(setStatusArchived("---\nstatus: active\npriority: normal\n---")).toContain("status: archived");
  });
});

describe("archiveProject", () => {
  it("moves to _archive, flips status, rewrites mutable refs, reports protected, moves INDEX entry", async () => {
    await scaffold();
    const res = await archiveProject(root, "P-001-foo");

    expect(await exists("vault/projects/P-001-foo")).toBe(false);
    expect(await exists("vault/projects/_archive/P-001-foo/project.md")).toBe(true);
    expect(await read("vault/projects/_archive/P-001-foo/project.md")).toContain("status: archived");

    // mutable ref rewritten to the _archive path
    expect(await read("vault/wiki/notes.md")).toContain("vault/projects/_archive/P-001-foo/AGENTS.md");
    expect(res.rewritten).toContain("vault/wiki/notes.md");

    // protected ref untouched + reported
    expect(await read("vault/skills/demo/SKILL.md")).toContain("vault/projects/P-001-foo/project.md");
    expect(res.skippedProtected).toContain("vault/skills/demo/SKILL.md");

    // INDEX entry moved under Archived with repointed link; P-002 stays active
    const idx = await read("vault/projects/INDEX.md");
    expect(idx).toContain("## 🗂️ Archived");
    expect(idx).toContain("[AGENTS.md](./_archive/P-001-foo/AGENTS.md)");
    const beforeArchived = idx.slice(0, idx.indexOf("## 🗂️ Archived"));
    expect(beforeArchived).toContain("### P-002-bar");
    expect(beforeArchived).not.toContain("### P-001-foo");
    expect(res.indexUpdated).toBe(true);
  });

  it("resolves by id and refuses double-archive", async () => {
    await scaffold();
    await archiveProject(root, "P-001"); // resolve by id
    expect(await exists("vault/projects/_archive/P-001-foo")).toBe(true);
    // re-archiving fails: the active project no longer exists
    await expect(archiveProject(root, "P-001-foo")).rejects.toThrow(/No active project|Already/);
  });
});

describe("deleteProject", () => {
  it("refuses when codebases are present", async () => {
    await scaffold({ codebases: true });
    await expect(deleteProject(root, "P-001-foo", { confirm: true })).rejects.toThrow(/codebases/);
    expect(await exists("vault/projects/P-001-foo")).toBe(true);
  });

  it("previews without deleting when confirm is false", async () => {
    await scaffold();
    const res = await deleteProject(root, "P-001-foo", { confirm: false });
    expect(res.deleted).toBe(false);
    expect(res.preview.fileCount).toBeGreaterThan(0);
    expect(res.preview.references.map((r) => r.path)).toContain("vault/wiki/notes.md");
    expect(await exists("vault/projects/P-001-foo")).toBe(true);
  });

  it("deletes, tombstones mutable refs, reports protected, removes INDEX entry", async () => {
    await scaffold();
    const res = await deleteProject(root, "P-001-foo", { confirm: true });

    expect(res.deleted).toBe(true);
    expect(await exists("vault/projects/P-001-foo")).toBe(false);

    const notes = await read("vault/wiki/notes.md");
    expect(notes).toContain("deleted project");
    expect(notes).not.toContain("P-001-foo/");
    expect(res.tombstoned).toContain("vault/wiki/notes.md");

    // protected ref untouched + reported
    expect(await read("vault/skills/demo/SKILL.md")).toContain("P-001-foo");
    expect(res.skippedProtected).toContain("vault/skills/demo/SKILL.md");

    // INDEX entry removed; sibling stays
    const idx = await read("vault/projects/INDEX.md");
    expect(idx).not.toContain("### P-001-foo");
    expect(idx).toContain("### P-002-bar");
  });
});
