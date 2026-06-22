// Deterministic write guard for Protected governance paths (PRD-005).
//
// Any skill that would write to disk must route the target path through
// assertWritable() first. Protected paths (see protected-paths.ts) throw —
// they are propose-only forever. The future audit-project auto-apply path
// passes through this same guard, so the guarantee holds for all writers.
//
// Contract: callers pass repo-root-relative paths (e.g. "vault/projects/P-001/project.md").

import { PROTECTED_GLOBS } from "./protected-paths";

function normalize(p: string): string {
  return p
    .replace(/\\/g, "/")
    .replace(/^\.\//, "")
    .replace(/^\/+/, "")
    .replace(/\/+$/, "");
}

// Strip a trailing "/**" or "/*" (and any bare "*") to get the directory prefix.
function globBase(glob: string): string {
  return normalize(glob.replace(/\/\*\*?$/, "").replace(/\*+$/, ""));
}

export function isProtected(relPath: string, globs: string[] = PROTECTED_GLOBS): boolean {
  const rel = normalize(relPath);
  return globs.some((g) => {
    const base = globBase(g);
    return rel === base || rel.startsWith(base + "/");
  });
}

export class ProtectedPathError extends Error {
  constructor(public readonly path: string) {
    super(
      `Refused: '${path}' is a Protected governance path (propose-only; no automated writes). ` +
        `See scripts/protected-paths.ts.`,
    );
    this.name = "ProtectedPathError";
  }
}

// Throws ProtectedPathError if the path is Protected; returns the normalized path otherwise.
export function assertWritable(relPath: string, globs: string[] = PROTECTED_GLOBS): string {
  const rel = normalize(relPath);
  if (isProtected(rel, globs)) throw new ProtectedPathError(rel);
  return rel;
}
