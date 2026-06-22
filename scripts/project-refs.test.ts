import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { promises as fs } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import {
  containsReference,
  rewriteToArchive,
  tombstone,
  removeIndexEntry,
  moveIndexEntryToArchived,
  scanReferencingFiles,
  ARCHIVED_HEADING,
} from "./project-refs";

const FOLDER = "P-001-payments-api";

describe("containsReference", () => {
  it("matches the folder as a whole token", () => {
    expect(containsReference("see vault/projects/P-001-payments-api/AGENTS.md", FOLDER)).toBe(true);
    expect(containsReference("nothing here", FOLDER)).toBe(false);
  });
  it("does not match a longer slug", () => {
    expect(containsReference("vault/projects/P-001-payments-api-v2/x.md", FOLDER)).toBe(false);
  });
});

describe("rewriteToArchive", () => {
  it("inserts _archive into the path", () => {
    expect(rewriteToArchive("vault/projects/P-001-payments-api/AGENTS.md", FOLDER)).toBe(
      "vault/projects/_archive/P-001-payments-api/AGENTS.md",
    );
  });
  it("rewrites inside a markdown link", () => {
    expect(rewriteToArchive("[x](../projects/P-001-payments-api/project.md)", FOLDER)).toBe(
      "[x](../projects/_archive/P-001-payments-api/project.md)",
    );
  });
  it("is idempotent", () => {
    const once = rewriteToArchive("vault/projects/P-001-payments-api/x.md", FOLDER);
    expect(rewriteToArchive(once, FOLDER)).toBe(once);
  });
});

describe("tombstone", () => {
  it("replaces a markdown link with literal text", () => {
    expect(tombstone("see [the project](vault/projects/P-001-payments-api/AGENTS.md) now", FOLDER)).toBe(
      "see deleted project now",
    );
  });
  it("replaces a bare frontmatter path", () => {
    expect(tombstone("source: vault/projects/P-001-payments-api/prd/x.md", FOLDER)).toBe(
      "source: deleted project",
    );
  });
  it("replaces a relative path", () => {
    expect(tombstone("[x](./P-001-payments-api/AGENTS.md)", FOLDER)).toBe("deleted project");
  });
  it("leaves bare prose mentions (no slash) untouched", () => {
    expect(tombstone("The P-001-payments-api project shipped.", FOLDER)).toBe(
      "The P-001-payments-api project shipped.",
    );
  });
  it("leaves no dangling reference to the folder in a path", () => {
    const out = tombstone(
      "- [a](vault/projects/P-001-payments-api/a.md)\ntarget: vault/projects/P-001-payments-api/b.md",
      FOLDER,
    );
    expect(out).not.toContain("P-001-payments-api/");
  });
});

const INDEX = `# Projects Index

## 🗂️ Projects Registry

### P-001-payments-api
- **Name**: P-001-payments-api
- **Description**: Payments API project.
- **AGENTS.md**: [AGENTS.md](./P-001-payments-api/AGENTS.md)

### P-002-billing
- **Name**: P-002-billing
- **Description**: Billing project.
- **AGENTS.md**: [AGENTS.md](./P-002-billing/AGENTS.md)
`;

describe("removeIndexEntry", () => {
  it("removes only the target block", () => {
    const out = removeIndexEntry(INDEX, FOLDER);
    expect(out).not.toContain("### P-001-payments-api");
    expect(out).toContain("### P-002-billing");
  });
  it("is a no-op when the entry is absent", () => {
    expect(removeIndexEntry(INDEX, "P-999-ghost")).toBe(INDEX);
  });
});

describe("moveIndexEntryToArchived", () => {
  it("moves the block under an Archived heading and repoints the link", () => {
    const out = moveIndexEntryToArchived(INDEX, FOLDER);
    expect(out).toContain(ARCHIVED_HEADING);
    expect(out).toContain("[AGENTS.md](./_archive/P-001-payments-api/AGENTS.md)");
    // active registry no longer lists it before the Archived heading
    const beforeArchived = out.slice(0, out.indexOf(ARCHIVED_HEADING));
    expect(beforeArchived).not.toContain("### P-001-payments-api");
    // the other project stays in the active registry
    expect(beforeArchived).toContain("### P-002-billing");
  });
});

describe("scanReferencingFiles", () => {
  let root: string;
  beforeAll(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "refscan-"));
    await fs.mkdir(path.join(root, "vault/projects", FOLDER), { recursive: true });
    await fs.mkdir(path.join(root, "vault/projects/_archive/P-000-old"), { recursive: true });
    await fs.mkdir(path.join(root, "vault/wiki"), { recursive: true });
    await fs.mkdir(path.join(root, "vault/skills/some-skill"), { recursive: true });
    await fs.mkdir(path.join(root, "node_modules/pkg"), { recursive: true });
    // inbound reference (mutable)
    await fs.writeFile(path.join(root, "vault/wiki/notes.md"), `see vault/projects/${FOLDER}/AGENTS.md`);
    // reference inside the project itself (must be excluded)
    await fs.writeFile(path.join(root, "vault/projects", FOLDER, "project.md"), `id: ${FOLDER}`);
    // reference inside _archive (must be excluded)
    await fs.writeFile(path.join(root, "vault/projects/_archive/P-000-old/x.md"), `old ${FOLDER}`);
    // reference inside a Protected path (flagged, not excluded)
    await fs.writeFile(path.join(root, "vault/skills/some-skill/SKILL.md"), `ref ${FOLDER}`);
    // unrelated file
    await fs.writeFile(path.join(root, "vault/wiki/other.md"), `nothing relevant`);
    // node_modules (must be skipped)
    await fs.writeFile(path.join(root, "node_modules/pkg/readme.md"), `vault/projects/${FOLDER}/x`);
  });
  afterAll(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });

  it("finds inbound refs, excludes self/_archive/node_modules, flags Protected", async () => {
    const refs = await scanReferencingFiles(root, FOLDER);
    const paths = refs.map((r) => r.path);
    expect(paths).toContain("vault/wiki/notes.md");
    expect(paths).toContain("vault/skills/some-skill/SKILL.md");
    expect(paths).not.toContain(`vault/projects/${FOLDER}/project.md`);
    expect(paths).not.toContain("vault/projects/_archive/P-000-old/x.md");
    expect(paths.some((p) => p.includes("node_modules"))).toBe(false);
    expect(paths).not.toContain("vault/wiki/other.md");

    const skill = refs.find((r) => r.path === "vault/skills/some-skill/SKILL.md");
    expect(skill?.isProtected).toBe(true);
    const wiki = refs.find((r) => r.path === "vault/wiki/notes.md");
    expect(wiki?.isProtected).toBe(false);
  });
});
