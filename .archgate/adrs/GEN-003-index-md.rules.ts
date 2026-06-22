/// <reference path="../rules.d.ts" />

export default {
  rules: {
    "index-md-structure": {
      description: "INDEX.md files must follow the strict AST structure defined in RULE-003",
      async check(ctx) {
        const indexFiles = await ctx.glob("**/INDEX.md");
        for (const file of indexFiles) {
          // vault/projects/_archive/ is a frozen, fully-exempt archive tier (RULE-004 §6).
          if (file.replace(/\\/g, "/").startsWith("vault/projects/_archive/")) continue;
          const content = await ctx.readFile(file);

          if (content.startsWith("---")) {
            ctx.report.violation({
              message: "INDEX.md must not contain YAML frontmatter.",
              file
            });
          }

          const lines = content.split('\n');
          const ids = new Set<string>();

          for (let i = 0; i < lines.length; i++) {
            const line = lines[i];

            const descMatch = line.match(/- \*\*Description\*\*: (.*)/);
            if (descMatch) {
              const text = descMatch[1].trim();
              if (text.length > 100) {
                ctx.report.violation({
                  message: `Description exceeds 100 characters: "${text}"`,
                  file,
                  line: i + 1
                });
              }
            }

            const agentsMatch = line.match(/- \*\*AGENTS\.md\*\*: \[.*?\]\((.*?)\)/);
            if (agentsMatch) {
              const link = agentsMatch[1].trim();
              if (link.startsWith('/') || link.match(/^[a-zA-Z]:\\/)) {
                ctx.report.violation({
                  message: `AGENTS.md link must use a relative path, but found absolute path: "${link}"`,
                  file,
                  line: i + 1
                });
              }
            }

            const idMatch = line.match(/^###\s+(.*)/);
            if (idMatch) {
              const id = idMatch[1].trim();
              if (ids.has(id)) {
                ctx.report.violation({
                  message: `Duplicate Depth 3 ID found: "${id}"`,
                  file,
                  line: i + 1
                });
              }
              ids.add(id);
            }
          }
        }
      }
    },
    "index-md-completeness": {
      description: "If an INDEX.md exists, there must be one entry for each file or folder.",
      async check(ctx) {
        const allFiles = await ctx.glob("**/INDEX.md");

        // INBOX is kept in the skip list so an idea inbox (governed by GEN-008)
        // is never demanded as an entry inside a sibling INDEX.md.
        const exceptions = ["AGENTS", "CLAUDE", "INDEX", "README", "INBOX"];

        for (const file of allFiles) {
          // vault/projects/_archive/ is a frozen, fully-exempt archive tier (RULE-004 §6).
          if (file.replace(/\\/g, "/").startsWith("vault/projects/_archive/")) continue;

          const dirMatch = file.match(/^(.*)\/[^/]+$/);
          const dir = dirMatch ? dirMatch[1] : "";
          
          // Use deep glob because ctx.glob might only return files
          const pattern = dir ? `${dir}/**/*` : "**/*";
          
          let subFiles = [];
          try {
            subFiles = await ctx.glob(pattern);
          } catch (e) {
            continue;
          }

          const children = new Set<string>();
          for (const subFile of subFiles) {
            const relativeToDir = dir ? subFile.substring(dir.length + 1) : subFile;
            const childName = relativeToDir.split('/')[0];
            // `_archive` is the frozen archive tier under vault/projects/ — never demand an entry for it.
            if (childName && !childName.startsWith('.') && childName !== "_archive") {
              children.add(childName);
            }
          }

          const content = await ctx.readFile(file);

          for (const childName of children) {
            const entryPath = dir ? `${dir}/${childName}` : childName;
            
            const lastDot = childName.lastIndexOf('.');
            const baseName = lastDot > 0 ? childName.substring(0, lastDot) : childName;

            if (exceptions.includes(baseName)) {
              continue;
            }

            const parts = childName.split('_');
            const id = parts[0];

            if (!content.includes(id)) {
              const fileBaseName = file.split('/').pop();
              ctx.report.violation({
                message: `Missing entry for ${childName} (Expected ID: ${id}) in ${fileBaseName}. Refer to RULE-003-index.md for the required structure.`,
                file: file,
              });
              continue;
            }

            let isFile = false;
            try {
              await ctx.readFile(entryPath);
              isFile = true;
            } catch (e) {
              isFile = false;
            }

            const blockRegex = new RegExp(`###\\s+${id}\\b[\\s\\S]*?(?=###|$)`);
            const blockMatch = content.match(blockRegex);
            
            if (blockMatch) {
              const block = blockMatch[0];
              const hasAgentsMd = block.includes("- **AGENTS.md**:");

              if (isFile && hasAgentsMd) {
                ctx.report.violation({
                  message: `Entry for ${childName} (Expected ID: ${id}) is a file but contains an AGENTS.md reference. Files must not have AGENTS.md references.`,
                  file: file,
                });
              } else if (!isFile && !hasAgentsMd) {
                ctx.report.violation({
                  message: `Entry for ${childName} (Expected ID: ${id}) is a folder but is missing an AGENTS.md reference. Folders must have an AGENTS.md reference.`,
                  file: file,
                });
              }

              // Check Name format (link for files, plain text for folders)
              const nameMatch = block.match(/- \*\*Name\*\*: (.*)/);
              if (nameMatch) {
                const nameValue = nameMatch[1].trim();
                if (isFile) {
                  const linkMatch = nameValue.match(/^\[(.*?)\]\((.*?)\)$/);
                  if (!linkMatch) {
                    ctx.report.violation({
                      message: `Entry for ${childName} (Expected ID: ${id}) is a file and must have a Name linking to the file. Expected format: "- **Name**: [name](${childName})", but found "${nameValue}".`,
                      file: file,
                    });
                  } else {
                    const target = linkMatch[2].trim();
                    if (target !== childName) {
                      ctx.report.violation({
                        message: `Entry for ${childName} (Expected ID: ${id}) has a Name link targeting "${target}" but it must target the file "${childName}".`,
                        file: file,
                      });
                    }
                  }
                } else {
                  if (nameValue.startsWith("[") && nameValue.includes("](")) {
                    ctx.report.violation({
                      message: `Entry for ${childName} (Expected ID: ${id}) is a folder but its Name is formatted as a link: "${nameValue}". Folder names must be plain text.`,
                      file: file,
                    });
                  }
                }
              } else {
                ctx.report.violation({
                  message: `Entry for ${childName} (Expected ID: ${id}) is missing the "- **Name**:" property.`,
                  file: file,
                });
              }
            }
          }
        }
      }
    }
  },
} satisfies RuleSet;
