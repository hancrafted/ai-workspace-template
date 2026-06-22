/// <reference path="../rules.d.ts" />

// GEN-009 — Link integrity for project docs (enforces RULE-008).
// Deterministic FULL scan: every relative markdown link and frontmatter path ref
// under vault/projects must resolve to an existing file or directory on disk.
// Severity WARNING — broken refs surface at push without blocking unrelated commits
// (a hard error would manufacture --no-verify pressure, violating AGENTS.md rule 8).
// Skips vault/projects/_archive/, external URLs, anchors, fenced code, placeholders.

const PROJECTS_PREFIX = "vault/projects/";
const FM_PATH_KEYS = ["codebases", "source", "target", "project"];
const EXTERNAL_RE = /^(https?:|mailto:|tel:|#)/i;
const MD_LINK_RE = /!?\[[^\]]*\]\(([^)]+)\)/g;
const MD_LINK_IN_VALUE_RE = /\[[^\]]*\]\(([^)]+)\)/; // extract url from a frontmatter md-link value

function norm(p: string): string {
  return p.replace(/\\/g, "/");
}

// Normalize a path by collapsing ./ and ../ segments. Returns "" for repo root.
function normalizePath(p: string): string {
  const out: string[] = [];
  for (const seg of p.split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") out.pop();
    else out.push(seg);
  }
  return out.join("/");
}

// Strip fenced code blocks so example links inside ``` are not flagged.
function stripFences(content: string): string {
  return content.replace(/```[\s\S]*?```/g, "").replace(/~~~[\s\S]*?~~~/g, "");
}

function extractFrontmatter(content: string): string | null {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return m ? m[1] : null;
}

// Collect path-bearing values for the given frontmatter keys (scalars + list items).
function frontmatterRefs(fm: string, keys: string[]): string[] {
  const refs: string[] = [];
  const lines = fm.split(/\r?\n/);
  let currentKey: string | null = null;
  for (const raw of lines) {
    const line = raw.replace(/\t/g, "  ");
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const listItem = trimmed.match(/^-\s+(.*)$/);
    if (listItem && currentKey && keys.includes(currentKey)) {
      refs.push(listItem[1].trim());
      continue;
    }

    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    currentKey = key;
    if (!keys.includes(key)) continue;
    let val = line.slice(colon + 1).trim();
    const hash = val.indexOf(" #");
    if (hash !== -1) val = val.slice(0, hash).trim();
    val = val.replace(/^['"]|['"]$/g, "").trim();
    if (val) refs.push(val);
  }
  return refs;
}

// Turn a raw ref into a candidate target path (extract url from md-links, drop anchors/quotes).
function cleanTarget(raw: string): string | null {
  let t = raw.trim();
  const mdLink = t.match(MD_LINK_IN_VALUE_RE);
  if (mdLink) t = mdLink[1].trim();
  t = t.replace(/^['"<]|['">]$/g, "").trim();
  t = t.split("#")[0].split("?")[0].trim();
  if (!t) return null;
  if (EXTERNAL_RE.test(t)) return null;
  if (/\s/.test(t)) return null; // placeholder prose, not a path
  return t;
}

export default {
  rules: {
    "project-link-integrity": {
      description:
        "Relative markdown links and frontmatter path refs under vault/projects/ must resolve to an existing file or directory (full scan, warning).",
      severity: "warning",
      async check(ctx) {
        // Build a filesystem existence index (files + their ancestor dirs) once.
        const allPaths = (await ctx.glob("**/*")).map(norm);
        const fileSet = new Set<string>(allPaths);
        const dirSet = new Set<string>();
        for (const f of allPaths) {
          const parts = f.split("/");
          for (let i = 1; i < parts.length; i++) dirSet.add(parts.slice(0, i).join("/"));
        }
        const existsAt = (p: string): boolean => {
          const n = normalizePath(p);
          return n === "" || fileSet.has(n) || dirSet.has(n);
        };

        // Resolve a target against an ordered list of base dirs; valid if any resolves.
        const resolvesUnder = (target: string, bases: string[]): boolean => {
          if (target.startsWith("/")) return existsAt(target.slice(1));
          return bases.some((base) => existsAt(base ? `${base}/${target}` : target));
        };

        const projectFiles = (await ctx.glob("vault/projects/**/*"))
          .map(norm)
          .filter((f) => /\.(md|yaml)$/i.test(f))
          .filter((f) => !f.split("/").includes("_archive"));

        for (const file of projectFiles) {
          const fileDir = file.split("/").slice(0, -1).join("/");

          // Derive the project root (vault/projects/<P|IDEA-###-slug>) if any.
          let projectRoot = "";
          const rel = file.slice(PROJECTS_PREFIX.length).split("/");
          if (rel.length > 1 && /^(?:P|IDEA)-\d{3}-[a-z0-9\-]+$/.test(rel[0])) {
            projectRoot = `${PROJECTS_PREFIX}${rel[0]}`;
          }

          const content = await ctx.readFile(file);
          const isMarkdown = file.toLowerCase().endsWith(".md");

          // 1) Markdown body links — resolve strictly against the file's own directory.
          if (isMarkdown) {
            const body = stripFences(content);
            let m: RegExpExecArray | null;
            MD_LINK_RE.lastIndex = 0;
            while ((m = MD_LINK_RE.exec(body)) !== null) {
              const target = cleanTarget(m[1]);
              if (target === null) continue;
              if (!resolvesUnder(target, [fileDir])) {
                ctx.report.warning({
                  message: `Broken link: '${m[1].trim()}' does not resolve to an existing file or directory.`,
                  file,
                  fix: "Update the path, or remove the link if the target is gone.",
                });
              }
            }
          }

          // 2) Frontmatter path refs — resolve against file dir, project root, or repo root.
          const fm = extractFrontmatter(content);
          if (fm) {
            const bases = [fileDir, projectRoot, ""].filter((b, i, a) => a.indexOf(b) === i);
            for (const raw of frontmatterRefs(fm, FM_PATH_KEYS)) {
              const target = cleanTarget(raw);
              if (target === null) continue;
              // Only treat frontmatter values that look like relative paths (contain a "/")
              // as links. Bare identifiers — a PRD id, a project id, "INBOX.md" — are logical
              // references (RULE-006 allows them), not paths, and must not be flagged.
              if (!target.includes("/")) continue;
              if (!resolvesUnder(target, bases)) {
                ctx.report.warning({
                  message: `Broken frontmatter reference: '${raw.trim()}' does not resolve to an existing file or directory.`,
                  file,
                  fix: "Update the path, or remove the reference if the target is gone.",
                });
              }
            }
          }
        }
      },
    },
  },
} satisfies RuleSet;
