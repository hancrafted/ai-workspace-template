/// <reference path="../rules.d.ts" />

// GEN-008 — Idea inbox structural contract (enforces RULE-007).
// Dumb enforcement (1/0): status enum, refined-field presence, ≤20 cap.
// Title/tag quality is owned by skills + human-with-AI review, NEVER this linter.

const INBOX_GLOB = "vault/INBOX.md";
const MAX_IDEAS = 20;

const IDEA_START_RE = /^(\d+)\.\s+(.+?)\s*$/;
const SUBBULLET_RE = /^\s+[-*+]\s+([A-Za-z]+)\s*:\s*(.*)$/;

interface Idea {
  line: number; // 1-based line of the idea title
  title: string;
  fields: Record<string, string>;
}

function parseIdeas(content: string): Idea[] {
  const lines = content.split("\n");
  const ideas: Idea[] = [];
  let current: Idea | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const startMatch = line.match(IDEA_START_RE);
    if (startMatch) {
      current = { line: i + 1, title: startMatch[2].trim(), fields: {} };
      ideas.push(current);
      continue;
    }
    if (current) {
      const sub = line.match(SUBBULLET_RE);
      if (sub) {
        current.fields[sub[1].toLowerCase()] = sub[2].trim();
      }
    }
  }
  return ideas;
}

export default {
  rules: {
    "idea-entry-schema": {
      description:
        "Each idea in INBOX.md must have status raw|refined; refined ideas must have non-empty context and decisions",
      severity: "error",
      async check(ctx) {
        const files = await ctx.glob(INBOX_GLOB);
        for (const file of files) {
          const content = await ctx.readFile(file);
          const ideas = parseIdeas(content);
          for (const idea of ideas) {
            const status = idea.fields["status"];
            if (!status) {
              ctx.report.violation({
                message: `Idea "${idea.title}" is missing a 'status' sub-bullet (raw | refined).`,
                file,
                line: idea.line,
              });
              continue;
            }
            if (status !== "raw" && status !== "refined") {
              ctx.report.violation({
                message: `Idea "${idea.title}" has invalid status '${status}' (must be raw | refined).`,
                file,
                line: idea.line,
              });
              continue;
            }
            if (status === "refined") {
              for (const field of ["context", "decisions"]) {
                if (!idea.fields[field] || idea.fields[field] === "") {
                  ctx.report.violation({
                    message: `Refined idea "${idea.title}" is missing non-empty '${field}'.`,
                    file,
                    line: idea.line,
                  });
                }
              }
            }
          }
        }
      },
    },

    "idea-inbox-cap": {
      description: "INBOX.md must hold at most 20 active ideas",
      severity: "error",
      async check(ctx) {
        const files = await ctx.glob(INBOX_GLOB);
        for (const file of files) {
          const content = await ctx.readFile(file);
          const count = parseIdeas(content).length;
          if (count > MAX_IDEAS) {
            ctx.report.violation({
              message: `INBOX.md holds ${count} ideas, exceeding the cap of ${MAX_IDEAS}. Discard or archive ideas.`,
              file,
            });
          }
        }
      },
    },
  },
} satisfies RuleSet;
