// Deterministic archive / delete operations for projects (PRD-005).
//
// These are the mechanical halves of the Project lifecycle: archive (move to the frozen
// _archive tier, rewrite inbound refs) and delete (remove + tombstone refs). Pure-ish and
// testable — the thin CLI wrappers (archive-project.ts / delete-project.ts) only handle
// argv + the interactive delete confirmation.
//
// Writes never touch Protected paths (governance/rules, .archgate, vault/skills): those
// refs are reported for manual handling, honoring "an LLM/script never silently mutates a
// governance contract".

import { promises as fs } from "node:fs";
import * as path from "node:path";
import {
  scanReferencingFiles,
  rewriteToArchive,
  tombstone,
  moveIndexEntryToArchived,
  removeIndexEntry,
} from "./project-refs";

const PROJECTS_INDEX = "vault/projects/INDEX.md";
const PROJECT_FOLDER_RE = /^(?:P|IDEA)-\d{3}-[a-z0-9-]+$/;

export interface ProjectMeta {
  status?: string;
  codebases: string[];
}

// Parse just the fields archive/delete care about from project.md frontmatter.
export function parseProjectMeta(content: string): ProjectMeta {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const meta: ProjectMeta = { codebases: [] };
  if (!m) return meta;
  const lines = m[1].split(/\r?\n/);
  let inCodebases = false;
  for (const raw of lines) {
    const line = raw.replace(/\t/g, "  ");
    const statusMatch = line.match(/^status:[ \t]*(.*)$/);
    if (statusMatch) {
      meta.status = statusMatch[1].trim().replace(/^['"]|['"]$/g, "");
      inCodebases = false;
      continue;
    }
    if (/^codebases:[ \t]*(.*)$/.test(line)) {
      const inline = line.replace(/^codebases:[ \t]*/, "").trim();
      inCodebases = true;
      if (inline && inline !== "[]") {
        // inline list e.g. codebases: [a, b]
        const stripped = inline.replace(/^\[|\]$/g, "");
        for (const part of stripped.split(",")) {
          const v = part.trim().replace(/^['"]|['"]$/g, "");
          if (v) meta.codebases.push(v);
        }
        inCodebases = false;
      }
      continue;
    }
    if (inCodebases) {
      const item = line.match(/^[ \t]*-[ \t]*(.+)$/);
      if (item) {
        meta.codebases.push(item[1].trim().replace(/^['"]|['"]$/g, ""));
        continue;
      }
      if (line.trim() !== "" && !line.startsWith(" ")) inCodebases = false;
    }
  }
  return meta;
}

// Set the project's status to `archived` (first frontmatter `status:` line only).
export function setStatusArchived(content: string): string {
  return content.replace(/^status:[ \t]*.*$/m, "status: archived");
}

// Resolve a CLI arg (folder name "P-001-foo" or id "P-001") to a unique project folder.
export async function resolveProjectFolder(repoRoot: string, arg: string): Promise<string> {
  const dir = path.join(repoRoot, "vault/projects");
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const folders = entries
    .filter((e) => e.isDirectory() && PROJECT_FOLDER_RE.test(e.name))
    .map((e) => e.name);
  if (folders.includes(arg)) return arg;
  const id = arg.replace(/-$/, "");
  const byId = folders.filter((f) => f.split("-").slice(0, 2).join("-") === id);
  if (byId.length === 1) return byId[0];
  if (byId.length > 1) {
    throw new Error(`Ambiguous: '${arg}' matches ${byId.join(", ")}. Pass the full folder name.`);
  }
  throw new Error(`No active project matching '${arg}' under vault/projects/.`);
}

async function countFiles(absDir: string): Promise<number> {
  let n = 0;
  for (const e of await fs.readdir(absDir, { withFileTypes: true })) {
    const abs = path.join(absDir, e.name);
    if (e.isDirectory()) n += await countFiles(abs);
    else n += 1;
  }
  return n;
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

// --- archive ---------------------------------------------------------------------

export interface ArchiveResult {
  folder: string;
  movedTo: string;
  rewritten: string[];
  skippedProtected: string[];
  indexUpdated: boolean;
}

export async function archiveProject(repoRoot: string, arg: string): Promise<ArchiveResult> {
  const folder = await resolveProjectFolder(repoRoot, arg);
  const srcRel = `vault/projects/${folder}`;
  const destRel = `vault/projects/_archive/${folder}`;
  const src = path.join(repoRoot, srcRel);
  const dest = path.join(repoRoot, destRel);

  if (!(await exists(src))) throw new Error(`Project folder not found: ${srcRel}`);
  if (await exists(dest)) throw new Error(`Already archived: ${destRel} exists.`);

  // Flip status before moving.
  const pmPath = path.join(src, "project.md");
  if (await exists(pmPath)) {
    await fs.writeFile(pmPath, setStatusArchived(await fs.readFile(pmPath, "utf8")));
  }

  // Find inbound refs while the project is still at its active path.
  const refs = await scanReferencingFiles(repoRoot, folder);

  // Move the folder into the frozen tier.
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.rename(src, dest);

  // Rewrite Mutable inbound refs; report Protected ones; INDEX handled separately.
  const rewritten: string[] = [];
  const skippedProtected: string[] = [];
  for (const r of refs) {
    if (r.path === PROJECTS_INDEX) continue;
    if (r.isProtected) {
      skippedProtected.push(r.path);
      continue;
    }
    const updated = rewriteToArchive(r.content, folder);
    if (updated !== r.content) {
      await fs.writeFile(path.join(repoRoot, r.path), updated);
      rewritten.push(r.path);
    }
  }

  // Move the INDEX entry to the Archived section.
  let indexUpdated = false;
  const indexAbs = path.join(repoRoot, PROJECTS_INDEX);
  if (await exists(indexAbs)) {
    const idx = await fs.readFile(indexAbs, "utf8");
    const moved = moveIndexEntryToArchived(idx, folder);
    if (moved !== idx) {
      await fs.writeFile(indexAbs, moved);
      indexUpdated = true;
    }
  }

  return { folder, movedTo: destRel, rewritten, skippedProtected, indexUpdated };
}

// --- delete ----------------------------------------------------------------------

export interface DeletePreview {
  folder: string;
  folderPath: string;
  fileCount: number;
  references: { path: string; isProtected: boolean }[];
  codebases: string[];
}

export interface DeleteResult {
  deleted: boolean;
  preview: DeletePreview;
  tombstoned: string[];
  skippedProtected: string[];
  indexUpdated: boolean;
}

async function buildDeletePreview(repoRoot: string, folder: string): Promise<DeletePreview> {
  const folderPathRel = `vault/projects/${folder}`;
  const folderAbs = path.join(repoRoot, folderPathRel);
  const refs = await scanReferencingFiles(repoRoot, folder);
  const pmPath = path.join(folderAbs, "project.md");
  const meta = (await exists(pmPath))
    ? parseProjectMeta(await fs.readFile(pmPath, "utf8"))
    : { codebases: [] };
  return {
    folder,
    folderPath: folderPathRel,
    fileCount: (await exists(folderAbs)) ? await countFiles(folderAbs) : 0,
    references: refs.map((r) => ({ path: r.path, isProtected: r.isProtected })),
    codebases: meta.codebases,
  };
}

// Preview + (when confirm) perform the deletion. Refuses if the project lists `codebases:`
// (dev cascade is deferred to the Dev slice — PRD-005 stopgap guard).
export async function deleteProject(
  repoRoot: string,
  arg: string,
  opts: { confirm: boolean },
): Promise<DeleteResult> {
  const folder = await resolveProjectFolder(repoRoot, arg);
  const folderAbs = path.join(repoRoot, "vault/projects", folder);
  if (!(await exists(folderAbs))) throw new Error(`Project folder not found: vault/projects/${folder}`);

  const preview = await buildDeletePreview(repoRoot, folder);

  if (preview.codebases.length > 0) {
    throw new Error(
      `Refusing to delete '${folder}': it lists codebases (${preview.codebases.join(", ")}). ` +
        `The dev cascade is not implemented — detach the dev codebases first.`,
    );
  }

  if (!opts.confirm) {
    return { deleted: false, preview, tombstoned: [], skippedProtected: [], indexUpdated: false };
  }

  // Delete the folder.
  await fs.rm(folderAbs, { recursive: true, force: true });

  // Tombstone Mutable inbound refs; report Protected; INDEX handled separately.
  const tombstoned: string[] = [];
  const skippedProtected: string[] = [];
  for (const r of preview.references) {
    if (r.path === PROJECTS_INDEX) continue;
    if (r.isProtected) {
      skippedProtected.push(r.path);
      continue;
    }
    const abs = path.join(repoRoot, r.path);
    const content = await fs.readFile(abs, "utf8");
    const updated = tombstone(content, folder);
    if (updated !== content) {
      await fs.writeFile(abs, updated);
      tombstoned.push(r.path);
    }
  }

  // Remove the INDEX entry.
  let indexUpdated = false;
  const indexAbs = path.join(repoRoot, PROJECTS_INDEX);
  if (await exists(indexAbs)) {
    const idx = await fs.readFile(indexAbs, "utf8");
    const removed = removeIndexEntry(idx, folder);
    if (removed !== idx) {
      await fs.writeFile(indexAbs, removed);
      indexUpdated = true;
    }
  }

  return { deleted: true, preview, tombstoned, skippedProtected, indexUpdated };
}
