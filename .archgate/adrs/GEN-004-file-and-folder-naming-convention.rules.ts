/// <reference path="../rules.d.ts" />

export default {
  rules: {
    "file-and-folder-naming": {
      description: "Enforce strict file and folder naming conventions (no underscores, specific ID prefixes)",
      async check(ctx) {
        const files = await ctx.glob("**/*");
        const reportedFolders = new Set<string>();

        for (const file of files) {
          const normalizedFile = file.replace(/\\/g, "/");
          const parts = normalizedFile.split("/");
          const basename = parts[parts.length - 1];

          // Allow .archgate directory, but skip other hidden directories and node_modules
          if (parts.some(p => p.startsWith(".") && p !== ".archgate") || parts.includes("node_modules")) {
            continue;
          }

          // vault/projects/_archive/ is a frozen, fully-exempt archive tier (RULE-004 §6).
          // The `_archive` wrapper itself cannot satisfy the project-folder naming rule, so the
          // whole subtree is skipped here (and in GEN-005/GEN-009/GEN-003/GEN-002).
          if (parts[0] === "vault" && parts[1] === "projects" && parts[2] === "_archive") {
            continue;
          }

          // Globally Allowed Files that don't follow the slug rules
          if (["INDEX.md", "AGENTS.md", "CLAUDE.md", "README.md"].includes(basename)) {
            // Still check for underscores in their directory path
            if (parts.slice(0, -1).some(p => p.includes("_"))) {
               ctx.report.violation({
                 message: `Path contains forbidden underscore '_': ${normalizedFile}`,
                 file: file,
               });
            }
            continue;
          }

          // Rule 1: No underscores anywhere
          if (parts.some(p => p.includes("_"))) {
            ctx.report.violation({
              message: `Path contains forbidden underscore '_': ${normalizedFile}`,
              file: file,
            });
          }

          // ADRs
          if (normalizedFile.startsWith(".archgate/adrs/") && basename.endsWith(".md")) {
            if (!/^[A-Z]+-\d{3}-[a-z0-9\-]+\.md$/.test(basename)) {
               ctx.report.violation({
                 message: `ADR file must match '<DOMAIN>-###-<slug>.md': ${basename}`,
                 file: file
               });
            }
          }

          // Governance Rules
          if (normalizedFile.startsWith("governance/rules/") && basename.endsWith(".md")) {
            if (!/^RULE-\d{3}-[a-z0-9\-]+\.md$/.test(basename)) {
              ctx.report.violation({
                message: `Rule file must match 'RULE-###-<slug>.md': ${basename}`,
                file: file
              });
            }
          }

          // Governance PRDs
          if (normalizedFile.startsWith("governance/prd/") && basename.endsWith(".md")) {
            if (!/^PRD-\d{3}-[a-z0-9\-]+\.md$/.test(basename)) {
              ctx.report.violation({
                message: `PRD file must match 'PRD-###-<slug>.md': ${basename}`,
                file: file
              });
            }
          }

          // Workflows
          if (normalizedFile.startsWith("vault/workflows/") && basename.endsWith(".md")) {
             if (!/^WORKFLOW-\d{3}-[a-z0-9\-]+\.md$/.test(basename)) {
               ctx.report.violation({
                 message: `Workflow file must match 'WORKFLOW-###-<slug>.md': ${basename}`,
                 file: file
               });
             }
          }

          // Projects
          if (normalizedFile.startsWith("vault/projects/")) {
            if (parts.length > 2) {
              const projectFolder = parts[2];
              const isProjectFolder = /^P-\d{3}-[a-z0-9\-]+$/.test(projectFolder);
              const isIdeaFolder = /^IDEA-\d{3}-[a-z0-9\-]+$/.test(projectFolder);
              if (!isProjectFolder && !isIdeaFolder) {
                if (!reportedFolders.has(projectFolder)) {
                  ctx.report.violation({
                    message: `Project or Idea folder must match 'P-###-<slug>' or 'IDEA-###-<slug>': ${projectFolder}`,
                    file: `vault/projects/${projectFolder}`
                  });
                  reportedFolders.add(projectFolder);
                }
              }

              // Task files naming convention (under tasks/ or tasks/closed/)
              if (parts[3] === "tasks") {
                const isClosed = parts[4] === "closed";
                const isTaskFile = (isClosed && parts.length === 6) || (!isClosed && parts.length === 5);
                if (isTaskFile && basename.endsWith(".md")) {
                  if (!["INDEX.md", "KANBAN.md", "AGENTS.md", "CLAUDE.md"].includes(basename)) {
                    if (!/^\d{4}-\d{2}-\d{2}-[a-z0-9\-]+\.md$/.test(basename)) {
                      ctx.report.violation({
                        message: `Task file must match 'YYYY-MM-DD-<slug>.md': ${basename}`,
                        file: file
                      });
                    }
                  }
                }
              }

              // Formal Project PRDs vs standard files
              if (basename.endsWith(".md")) {
                if (basename.includes("-PRD-")) {
                   if (!/^(?:P|IDEA)-\d{3}-PRD-\d{3}-[a-z0-9\-]+\.md$/.test(basename)) {
                      ctx.report.violation({
                        message: `Project/Idea PRD must match '<ID>-PRD-###-<slug>.md': ${basename}`,
                        file: file
                      });
                   }
                } else {
                   // Ensure no double-ID pattern for non-PRDs
                   if (/^(?:P|IDEA)-\d{3}-[A-Z]+-\d{3}-.*\.md$/.test(basename)) {
                      ctx.report.violation({
                        message: `Double-ID pattern is strictly and exclusively for PRDs: ${basename}`,
                        file: file
                      });
                   }
                }
              }
            }
          }

          // Ideas
          if (normalizedFile.startsWith("vault/ideas/")) {
            if (parts.length > 2) {
              const ideaFolder = parts[2];
              if (!/^IDEA-\d{3}-[a-z0-9\-]+$/.test(ideaFolder)) {
                if (!reportedFolders.has(ideaFolder)) {
                  ctx.report.violation({
                    message: `Idea folder must match 'IDEA-###-<slug>': ${ideaFolder}`,
                    file: `vault/ideas/${ideaFolder}`
                  });
                  reportedFolders.add(ideaFolder);
                }
              }
            }
          }
          
        }
      }
    }
  }
} satisfies RuleSet;
