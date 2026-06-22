/// <reference path="../rules.d.ts" />

// GEN-006 — PRD structural contract (enforces RULE-005).
// Enforcement is intentionally dumb (1/0): heading presence + frontmatter
// validity + lenient checklist shape. Prose/content quality is owned by the
// write-prd skill and human-with-AI review, NEVER by this linter. Empty headers
// are valid, so a `status: wip` snapshot saved mid-grilling still passes.

const PRD_GLOB = "**/prd/**/*.md";

const REQUIRED_HEADINGS: { heading: string; pattern: RegExp }[] = [
  { heading: "## Problem Statement", pattern: /^## Problem Statement\s*$/m },
  { heading: "## Solution", pattern: /^## Solution\s*$/m },
  { heading: "## User Stories", pattern: /^## User Stories\s*$/m },
  { heading: "## Testing", pattern: /^## Testing\s*$/m },
  { heading: "### Automated Test Plan", pattern: /^### Automated Test Plan\s*$/m },
  { heading: "### Manual Verification", pattern: /^### Manual Verification\s*$/m },
  { heading: "## Out of Scope", pattern: /^## Out of Scope\s*$/m },
  { heading: "## Progress", pattern: /^## Progress\s*$/m },
];

const STATUS_VALUES = ["wip", "ready", "in-progress", "done"];
const REQUIRED_FM_KEYS = ["title", "id", "status", "created"];

// Checklist sections: if they hold list items, those items must be checkboxes.
const CHECKLIST_SECTIONS: { name: string; pattern: RegExp; level: number }[] = [
  { name: "User Stories", pattern: /^## User Stories\s*$/m, level: 2 },
  { name: "Manual Verification", pattern: /^### Manual Verification\s*$/m, level: 3 },
  { name: "Progress", pattern: /^## Progress\s*$/m, level: 2 },
];

const LIST_ITEM_RE = /^\s*(?:[-*+]|\d+\.)\s+\S/;
const CHECKBOX_RE = /^\s*(?:[-*+]|\d+\.)\s+\[[ xX]\]/;
const FENCE_RE = /^\s*(```|~~~)/;

function extractFrontmatter(content: string): string | null {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return m ? m[1] : null;
}

function getFrontmatterValue(fm: string, key: string): string | null {
  const re = new RegExp(`^${key}\\s*:\\s*(.+)$`, "m");
  const m = fm.match(re);
  if (!m) return null;
  return m[1].trim().replace(/^["']|["']$/g, "").trim();
}

// Body of a section: from its heading to the next heading of same-or-higher level.
function extractSection(
  content: string,
  headingPattern: RegExp,
  level: number,
): string | null {
  const lines = content.split("\n");
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    if (headingPattern.test(lines[i])) {
      start = i + 1;
      break;
    }
  }
  if (start === -1) return null;
  const stopRe = new RegExp(`^#{1,${level}} `);
  let end = lines.length;
  for (let i = start; i < lines.length; i++) {
    if (stopRe.test(lines[i])) {
      end = i;
      break;
    }
  }
  return lines.slice(start, end).join("\n");
}

export default {
  rules: {
    "prd-frontmatter": {
      description:
        "PRD files must have valid frontmatter: title, id, status, created; status in wip|ready|in-progress|done",
      severity: "error",
      async check(ctx) {
        const files = await ctx.glob(PRD_GLOB);
        for (const file of files) {
          const content = await ctx.readFile(file);
          const fm = extractFrontmatter(content);
          if (fm === null) {
            ctx.report.violation({
              message:
                "PRD must open with a YAML frontmatter block (---) containing title, id, status, created.",
              file,
            });
            continue;
          }
          for (const key of REQUIRED_FM_KEYS) {
            const val = getFrontmatterValue(fm, key);
            if (val === null || val === "") {
              ctx.report.violation({
                message: `PRD frontmatter is missing required key '${key}'.`,
                file,
              });
            }
          }
          const status = getFrontmatterValue(fm, "status");
          if (status !== null && status !== "" && !STATUS_VALUES.includes(status)) {
            ctx.report.violation({
              message: `PRD frontmatter 'status' must be one of: ${STATUS_VALUES.join(
                ", ",
              )} (found '${status}').`,
              file,
            });
          }
        }
      },
    },

    "prd-required-sections": {
      description: "PRD files must contain all required section headings",
      severity: "error",
      async check(ctx) {
        const files = await ctx.glob(PRD_GLOB);
        for (const file of files) {
          const content = await ctx.readFile(file);
          for (const { heading, pattern } of REQUIRED_HEADINGS) {
            if (!pattern.test(content)) {
              ctx.report.violation({
                message: `PRD is missing required section heading '${heading}'.`,
                file,
              });
            }
          }
        }
      },
    },

    "prd-checklist-format": {
      description:
        "If a checklist section (User Stories, Manual Verification, Progress) holds list items, they must be markdown checkboxes",
      severity: "error",
      async check(ctx) {
        const files = await ctx.glob(PRD_GLOB);
        for (const file of files) {
          const content = await ctx.readFile(file);
          for (const section of CHECKLIST_SECTIONS) {
            const body = extractSection(content, section.pattern, section.level);
            if (body === null) continue; // absence handled by prd-required-sections
            let inFence = false;
            for (const line of body.split("\n")) {
              if (FENCE_RE.test(line)) {
                inFence = !inFence;
                continue;
              }
              if (inFence) continue;
              if (LIST_ITEM_RE.test(line) && !CHECKBOX_RE.test(line)) {
                ctx.report.violation({
                  message: `PRD '${section.name}' section must use markdown checkboxes (e.g. '- [ ]' or '1. [ ]'); found a non-checkbox list item: "${line.trim()}".`,
                  file,
                });
              }
            }
          }
        }
      },
    },
  },
} satisfies RuleSet;
