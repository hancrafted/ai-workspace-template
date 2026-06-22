/// <reference path="../rules.d.ts" />

export default {
  rules: {
    "agents-md-size-limit": {
      description: "AGENTS.md files must be less than 2500 characters",
      async check(ctx) {
        const files = await ctx.glob("**/AGENTS.md");
        for (const file of files) {
          const content = await ctx.readFile(file);
          if (content.length > 2500) {
            ctx.report.violation({
              message: `AGENTS.md is ${content.length} characters long, which exceeds the 2500 character limit.`,
              file,
            });
          }
        }
      },
    },
    "require-claude-md": {
      description: "Every folder with an AGENTS.md must have a corresponding CLAUDE.md file",
      async check(ctx) {
        const files = await ctx.glob("**/AGENTS.md");
        for (const agentsFile of files) {
          // Calculate the expected CLAUDE.md path
          const claudeFile = agentsFile.replace(/AGENTS\.md$/, "CLAUDE.md");

          try {
            const content = await ctx.readFile(claudeFile);
            const expectedContent = "READ [AGENTS.md](./AGENTS.md)";

            if (content.trim() !== expectedContent) {
              ctx.report.violation({
                message: `CLAUDE.md must contain exactly "${expectedContent}".`,
                file: claudeFile,
              });
            }
          } catch (e) {
            ctx.report.violation({
              message: "Missing CLAUDE.md file alongside AGENTS.md",
              file: agentsFile,
            });
          }
        }
      },
    },
  },
} satisfies RuleSet;
