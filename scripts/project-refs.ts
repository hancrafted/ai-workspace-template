// Shared reference scan + rewrite/tombstone logic for archive-project and delete-project (PRD-005).
//
// A project is referenced across the workspace by its unique folder name `P-###-<slug>`
// (markdown links, frontmatter paths, prose paths). Archiving rewrites those refs to the
// `_archive/` path; deleting tombstones them to the literal text `deleted project`.
//
// The string transforms here are pure and deterministic (unit-tested). The filesystem
// scanner is a thin wrapper. Writes to Protected paths are never performed by callers —
// scanReferencingFiles classifies each hit so the caller can skip+report Protected files.

import { promises as fs } from "node:fs";
import * as path from "node:path";
import { isProtected } from "./protected-guard";

const DOC_EXTS = new Set([".md", ".yaml", ".yml"]);
const SKIP_DIRS = new Set(["node_modules"]);
export const ARCHIVED_HEADING = "## 🗂️ Archived";

export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// True if `content` mentions the project folder as a whole token (not a longer slug).
export function containsReference(content: string, folder: string): boolean {
  const re = new RegExp(`(?<![A-Za-z0-9-])${escapeRegExp(folder)}(?![A-Za-z0-9-])`);
  return re.test(content);
}

// Rewrite inbound path refs from `projects/<folder>` to `projects/_archive/<folder>`. Idempotent.
export function rewriteToArchive(content: string, folder: string): string {
  const f = escapeRegExp(folder);
  return content.replace(
    new RegExp(`projects/(?!_archive/)${f}(?![A-Za-z0-9-])`, "g"),
    `projects/_archive/${folder}`,
  );
}

// Replace every reference to the project with the literal text `deleted project`.
// Markdown links/images first (whole link), then bare path tokens that contain a slash.
export function tombstone(content: string, folder: string): string {
  const f = escapeRegExp(folder);
  let out = content.replace(
    new RegExp(`!?\\[[^\\]]*\\]\\([^)]*${f}[^)]*\\)`, "g"),
    "deleted project",
  );
  out = out.replace(
    new RegExp(`(?:\\.{0,2}/)?(?:[A-Za-z0-9._-]+/)*${f}(?:/[A-Za-z0-9._-]+)*`, "g"),
    (m) => (m.includes("/") ? "deleted project" : m),
  );
  return out;
}

// --- vault/projects/INDEX.md entry manipulation ---------------------------------

function findBlock(lines: string[], folder: string): { start: number; end: number } | null {
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === `### ${folder}`) {
      start = i;
      break;
    }
  }
  if (start === -1) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^#{1,3}\s/.test(lines[i])) {
      end = i;
      break;
    }
  }
  return { start, end };
}

function collapseBlankRuns(lines: string[]): string[] {
  const out: string[] = [];
  for (const l of lines) {
    if (l.trim() === "" && out.length > 0 && out[out.length - 1].trim() === "") continue;
    out.push(l);
  }
  return out;
}

// Remove the `### <folder>` block from a projects INDEX.md entirely (for delete-project).
export function removeIndexEntry(content: string, folder: string): string {
  const lines = content.split("\n");
  const b = findBlock(lines, folder);
  if (!b) return content;
  lines.splice(b.start, b.end - b.start);
  return collapseBlankRuns(lines).join("\n");
}

// Move the `### <folder>` block to an "Archived" section and repoint its links into _archive/.
export function moveIndexEntryToArchived(content: string, folder: string): string {
  const lines = content.split("\n");
  const b = findBlock(lines, folder);
  if (!b) return content;

  let block = lines.slice(b.start, b.end);
  while (block.length && block[block.length - 1].trim() === "") block.pop();
  const f = escapeRegExp(folder);
  block = block.map((l) =>
    l.replace(new RegExp(`\\(\\./(?!_archive/)${f}/`, "g"), `(./_archive/${folder}/`),
  );

  lines.splice(b.start, b.end - b.start);
  let out = collapseBlankRuns(lines);

  let hIdx = out.findIndex((l) => l.trim() === ARCHIVED_HEADING.trim());
  if (hIdx === -1) {
    if (out.length && out[out.length - 1].trim() !== "") out.push("");
    out.push(ARCHIVED_HEADING, "");
    hIdx = out.length - 2;
  }
  let insertAt = hIdx + 1;
  if (out[insertAt] !== undefined && out[insertAt].trim() === "") insertAt++;
  out.splice(insertAt, 0, ...block, "");
  return collapseBlankRuns(out).join("\n");
}

// --- filesystem scan -------------------------------------------------------------

export interface ReferencingFile {
  path: string; // repo-root-relative, forward slashes
  content: string;
  isProtected: boolean;
}

async function listDocs(repoRoot: string): Promise<string[]> {
  const out: string[] = [];
  async function walk(absDir: string, rel: string): Promise<void> {
    const entries = await fs.readdir(absDir, { withFileTypes: true });
    for (const e of entries) {
      if (e.name.startsWith(".") || SKIP_DIRS.has(e.name)) continue;
      const abs = path.join(absDir, e.name);
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) await walk(abs, r);
      else if (DOC_EXTS.has(path.extname(e.name).toLowerCase())) out.push(r);
    }
  }
  await walk(repoRoot, "");
  return out;
}

// Find every doc that references the project, excluding files inside the project folder
// itself and inside the _archive tier. Each result is classified Protected vs Mutable.
export async function scanReferencingFiles(
  repoRoot: string,
  folder: string,
): Promise<ReferencingFile[]> {
  const projectPrefix = `vault/projects/${folder}/`;
  const archivePrefix = "vault/projects/_archive/";
  const docs = await listDocs(repoRoot);
  const results: ReferencingFile[] = [];
  for (const rel of docs) {
    if (rel.startsWith(projectPrefix) || rel.startsWith(archivePrefix)) continue;
    const content = await fs.readFile(path.join(repoRoot, rel), "utf8");
    if (!containsReference(content, folder)) continue;
    results.push({ path: rel, content, isProtected: isProtected(rel) });
  }
  results.sort((a, b) => a.path.localeCompare(b.path));
  return results;
}
