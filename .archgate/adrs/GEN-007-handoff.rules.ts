/// <reference path="../rules.d.ts" />

// GEN-007 — Handoff structural contract (enforces RULE-006).
// Dumb enforcement (1/0): frontmatter presence + `type` enum. Body clarity and
// traceability are owned by skills + human-with-AI review, NEVER this linter.

const HANDOFF_GLOB = "**/handoff/**/*.md";
const SKIP_BASENAMES = ["AGENTS.md", "CLAUDE.md", "INDEX.md", "README.md", "SKILL.md"];

const REQUIRED_FM_KEYS = ["title", "source", "type", "created"];
const TYPE_VALUES = ["Inbound", "Outbound"];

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

export default {
  rules: {
    "handoff-frontmatter": {
      description:
        "Handoff files must have valid frontmatter: title, source, type, created; type in Inbound|Outbound",
      severity: "error",
      async check(ctx) {
        const files = await ctx.glob(HANDOFF_GLOB);
        for (const file of files) {
          const base = file.split("/").pop() ?? "";
          if (SKIP_BASENAMES.includes(base)) continue;

          const content = await ctx.readFile(file);
          const fm = extractFrontmatter(content);
          if (fm === null) {
            ctx.report.violation({
              message:
                "Handoff must open with a YAML frontmatter block (---) containing title, source, type, created.",
              file,
            });
            continue;
          }
          for (const key of REQUIRED_FM_KEYS) {
            const val = getFrontmatterValue(fm, key);
            if (val === null || val === "") {
              ctx.report.violation({
                message: `Handoff frontmatter is missing required key '${key}'.`,
                file,
              });
            }
          }
          const type = getFrontmatterValue(fm, "type");
          if (type !== null && type !== "" && !TYPE_VALUES.includes(type)) {
            ctx.report.violation({
              message: `Handoff frontmatter 'type' must be one of: ${TYPE_VALUES.join(
                ", ",
              )} (found '${type}').`,
              file,
            });
          }
        }
      },
    },
  },
} satisfies RuleSet;
