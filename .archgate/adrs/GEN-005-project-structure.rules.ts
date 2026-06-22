/// <reference path="../rules.d.ts" />

function parseFrontmatter(content: string): { data: Record<string, any>; error?: string } {
  const lines = content.split(/\r?\n/);
  if (lines.length === 0 || lines[0].trim() !== "---") {
    return { data: {}, error: "Must start with '---'" };
  }
  const endIdx = lines.indexOf("---", 1);
  if (endIdx === -1) {
    return { data: {}, error: "Missing closing '---'" };
  }

  const data: Record<string, any> = {};
  let currentKey: string | null = null;

  for (let i = 1; i < endIdx; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    // Check array item
    if (trimmed.startsWith("-")) {
      if (!currentKey) {
        return { data: {}, error: `Array item without key on line ${i + 1}` };
      }
      const val = trimmed.substring(1).trim().replace(/^['"]|['"]$/g, "");
      if (!data[currentKey]) {
        data[currentKey] = [];
      }
      if (Array.isArray(data[currentKey])) {
        data[currentKey].push(val);
      }
      continue;
    }

    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) {
      return { data: {}, error: `Invalid YAML format (missing colon) on line ${i + 1}` };
    }

    const key = line.substring(0, colonIdx).trim();
    let val = line.substring(colonIdx + 1).trim();

    // Strip comments
    const hashIdx = val.indexOf("#");
    if (hashIdx !== -1) {
      val = val.substring(0, hashIdx).trim();
    }

    // Strip quotes
    val = val.replace(/^['"]|['"]$/g, "");

    currentKey = key;

    if (val === "") {
      data[key] = null;
    } else {
      data[key] = val;
    }
  }

  return { data };
}

// Normalize a `depends-on` value into a list of task references. Accepts a block
// list (array), an inline list (`[a, b]`), or a single scalar.
function normalizeDeps(val: any): string[] {
  if (val == null) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  const s = String(val).trim();
  if (s.startsWith("[") && s.endsWith("]")) {
    return s
      .slice(1, -1)
      .split(",")
      .map((x) => x.trim().replace(/^['"]|['"]$/g, ""))
      .filter(Boolean);
  }
  return s ? [s] : [];
}

export default {
  rules: {
    "project-growth-limits": {
      description: "Enforce project structure limits (file lines, char count, child limit, nesting depth)",
      async check(ctx) {
        const allFiles = await ctx.glob("vault/projects/**/*");
        const projectFiles = new Map<string, string[]>();

        for (const file of allFiles) {
          const normalized = file.replace(/\\/g, "/");
          const parts = normalized.split("/");
          if (parts[0] === "vault" && parts[1] === "projects" && parts.length > 2) {
            if (parts[2] === "_archive") continue; // RULE-004 §6: archived projects are frozen and exempt
            const projectFolder = parts[2];
            if (/^(?:P|IDEA)-\d{3}-[a-z0-9\-]+$/.test(projectFolder)) {
              const projectRoot = `vault/projects/${projectFolder}`;
              if (!projectFiles.has(projectRoot)) {
                projectFiles.set(projectRoot, []);
              }
              projectFiles.get(projectRoot)!.push(normalized);
            }
          }
        }

        for (const [projectRoot, files] of projectFiles.entries()) {
          const projectFolder = projectRoot.split("/").pop() || "";
          const projectMdPath = `${projectRoot}/project.md`;
          const agentsMdPath = `${projectRoot}/AGENTS.md`;
          const claudeMdPath = `${projectRoot}/CLAUDE.md`;

          if (!files.includes(projectMdPath)) {
            ctx.report.violation({
              message: `Missing mandatory project file: project.md`,
              file: projectMdPath
            });
          }
          if (!files.includes(agentsMdPath)) {
            ctx.report.violation({
              message: `Missing mandatory project file: AGENTS.md`,
              file: agentsMdPath
            });
          }
          if (!files.includes(claudeMdPath)) {
            ctx.report.violation({
              message: `Missing mandatory project file: CLAUDE.md`,
              file: claudeMdPath
            });
          }

          // Track direct children count recursively
          const dirChildren = new Map<string, Set<string>>();

          for (const file of files) {
            const relPathFromProject = file.substring(projectRoot.length + 1);
            const relParts = relPathFromProject.split("/");

            // Enforce depth limit (max 3 nesting levels -> relParts.length <= 4)
            if (relParts.length > 4) {
              ctx.report.violation({
                message: `Nesting depth exceeds 3 levels: ${relPathFromProject}`,
                file
              });
            }

            // Enforce line and char caps on markdown files
            if (file.endsWith(".md")) {
              const content = await ctx.readFile(file);
              const lineCount = content.split(/\r?\n/).length;
              if (lineCount > 200) {
                ctx.report.violation({
                  message: `File exceeds 200 lines limit (has ${lineCount} lines).`,
                  file
                });
              }
              if (content.length > 20000) {
                ctx.report.violation({
                  message: `File exceeds 20,000 characters limit (has ${content.length} characters).`,
                  file
                });
              }
            }

            // Deconstruct path for direct children count tracking
            const parts = file.split("/");
            for (let i = 2; i < parts.length - 1; i++) {
              const dirPath = parts.slice(0, i + 1).join("/");
              const childName = parts[i + 1];
              if (!dirChildren.has(dirPath)) {
                dirChildren.set(dirPath, new Set<string>());
              }
              dirChildren.get(dirPath)!.add(childName);
            }
          }

          // Enforce children count limit (max 10)
          for (const [dirPath, children] of dirChildren.entries()) {
            const relPathFromProject = dirPath.substring(projectRoot.length + 1);
            if (relPathFromProject === "tasks" || relPathFromProject.startsWith("tasks/")) {
              continue; // Exempt from cap
            }

            const filteredChildren = Array.from(children).filter(child => {
              if (["AGENTS.md", "CLAUDE.md", "INDEX.md"].includes(child)) return false;
              if (dirPath === projectRoot && child === "tasks") return false;
              if (relPathFromProject === "tasks" && child === "closed") return false;
              return true;
            });

            if (filteredChildren.length > 10) {
              ctx.report.violation({
                message: `Directory '${dirPath}' has too many direct children (${filteredChildren.length} found, limit is 10). Non-governance children: ${filteredChildren.join(", ")}`,
                file: dirPath
              });
            }
          }
        }
      }
    },
    "project-metadata-schema": {
      description: "Validate project.md YAML frontmatter schema",
      async check(ctx) {
        const allFiles = await ctx.glob("vault/projects/**/*");

        for (const file of allFiles) {
          const normalized = file.replace(/\\/g, "/");
          const parts = normalized.split("/");
          if (parts[0] === "vault" && parts[1] === "projects" && parts.length > 2) {
            if (parts[2] === "_archive") continue; // RULE-004 §6: archived projects are frozen and exempt
            const projectFolder = parts[2];
            if (/^(?:P|IDEA)-\d{3}-[a-z0-9\-]+$/.test(projectFolder)) {
              const basename = parts[parts.length - 1];
              if (basename === "project.md") {
                const content = await ctx.readFile(file);
                const { data, error } = parseFrontmatter(content);
                if (error) {
                  ctx.report.violation({
                    message: `Invalid project.md frontmatter syntax: ${error}`,
                    file
                  });
                  continue;
                }

                // Check title
                if (!data.title || typeof data.title !== "string" || data.title.trim() === "") {
                  ctx.report.violation({
                    message: `project.md must contain a non-empty 'title' string`,
                    file
                  });
                }

                // Check id
                const folderId = projectFolder.split("-").slice(0, 2).join("-");
                if (!data.id || data.id !== folderId) {
                  ctx.report.violation({
                    message: `project.md 'id' field ('${data.id || ""}') must match folder ID prefix ('${folderId}')`,
                    file
                  });
                }

                // Check status
                const allowedStatuses = ["active", "paused", "maintenance", "archived"];
                if (!data.status || !allowedStatuses.includes(data.status)) {
                  ctx.report.violation({
                    message: `project.md 'status' field must be one of: ${allowedStatuses.join(", ")}; found '${data.status || ""}'`,
                    file
                  });
                }

                // Check priority
                const allowedPriorities = ["high🔺", "normal", "low🔻"];
                if (!data.priority || !allowedPriorities.includes(data.priority)) {
                  ctx.report.violation({
                    message: `project.md 'priority' field must be one of: ${allowedPriorities.join(", ")}; found '${data.priority || ""}'`,
                    file
                  });
                }

                // Check created
                if (!data.created || !/^\d{4}-\d{2}-\d{2}$/.test(data.created)) {
                  ctx.report.violation({
                    message: `project.md 'created' field must be a valid ISO YYYY-MM-DD date; found '${data.created || ""}'`,
                    file
                  });
                }

                // Check codebases
                if (data.codebases) {
                  if (!Array.isArray(data.codebases)) {
                    ctx.report.violation({
                      message: `project.md 'codebases' field must be an array of paths`,
                      file
                    });
                  } else {
                    for (const cb of data.codebases) {
                      if (typeof cb !== "string" || !cb.startsWith("dev/") || !cb.endsWith("/AGENTS.md")) {
                        ctx.report.violation({
                          message: `project.md codebase path must start with 'dev/' and point to the AGENTS.md file (e.g. 'dev/my-codebase/AGENTS.md'); found '${cb}'`,
                          file
                        });
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "task-metadata-schema": {
      description: "Validate task file YAML frontmatter schema",
      async check(ctx) {
        const allFiles = await ctx.glob("vault/projects/**/*");

        // Index task basenames per project (tasks/ + tasks/closed/) for depends-on resolution.
        const taskIndex = new Map<string, Set<string>>();
        for (const f of allFiles) {
          const n = f.replace(/\\/g, "/");
          const p = n.split("/");
          if (p[0] !== "vault" || p[1] !== "projects" || p.length <= 2 || p[2] === "_archive") continue;
          if (!/^(?:P|IDEA)-\d{3}-[a-z0-9\-]+$/.test(p[2]) || !n.endsWith(".md")) continue;
          const rel = n.substring(`vault/projects/${p[2]}/`.length).split("/");
          if (rel[0] !== "tasks") continue;
          const base = rel[rel.length - 1];
          if (["INDEX.md", "KANBAN.md", "AGENTS.md", "CLAUDE.md"].includes(base)) continue;
          if (!taskIndex.has(p[2])) taskIndex.set(p[2], new Set<string>());
          taskIndex.get(p[2])!.add(base);
        }

        for (const file of allFiles) {
          const normalized = file.replace(/\\/g, "/");
          const parts = normalized.split("/");
          if (parts[0] === "vault" && parts[1] === "projects" && parts.length > 2) {
            if (parts[2] === "_archive") continue; // RULE-004 §6: archived projects are frozen and exempt
            const projectFolder = parts[2];
            if (/^(?:P|IDEA)-\d{3}-[a-z0-9\-]+$/.test(projectFolder)) {
              const relPathFromProject = normalized.substring(`vault/projects/${projectFolder}/`.length);
              const relParts = relPathFromProject.split("/");

              if (relParts[0] === "tasks" && normalized.endsWith(".md")) {
                const basename = relParts[relParts.length - 1];
                if (!["INDEX.md", "KANBAN.md", "AGENTS.md", "CLAUDE.md"].includes(basename)) {
                  const content = await ctx.readFile(file);
                  const { data, error } = parseFrontmatter(content);
                  if (error) {
                    ctx.report.violation({
                      message: `Invalid task file frontmatter syntax: ${error}`,
                      file
                    });
                    continue;
                  }

                  // Check title
                  if (!data.title || typeof data.title !== "string" || data.title.trim() === "") {
                    ctx.report.violation({
                      message: `Task file must contain a non-empty 'title' string`,
                      file
                    });
                  }

                  // Check status
                  const allowedStatuses = ["backlog", "active", "done"];
                  if (!data.status || !allowedStatuses.includes(data.status)) {
                    ctx.report.violation({
                      message: `Task 'status' field must be one of: ${allowedStatuses.join(", ")}; found '${data.status || ""}'`,
                      file
                    });
                  }

                  // Enforce folder location vs status
                  const isClosed = relParts[1] === "closed";
                  if (isClosed && data.status !== "done") {
                    ctx.report.violation({
                      message: `Task in closed/ directory must have status 'done'; found '${data.status}'`,
                      file
                    });
                  } else if (!isClosed && data.status === "done") {
                    ctx.report.violation({
                      message: `Task with status 'done' must be moved to the tasks/closed/ directory`,
                      file
                    });
                  }

                  // Check created
                  if (!data.created || !/^\d{4}-\d{2}-\d{2}$/.test(data.created)) {
                    ctx.report.violation({
                      message: `Task 'created' field must be a valid ISO YYYY-MM-DD date; found '${data.created || ""}'`,
                      file
                    });
                  }

                  // Check priority
                  const allowedPriorities = ["critical", "high", "normal", "low"];
                  if (data.priority && !allowedPriorities.includes(data.priority)) {
                    ctx.report.violation({
                      message: `Task 'priority' field must be one of: ${allowedPriorities.join(", ")}; found '${data.priority}'`,
                      file
                    });
                  }

                  // Check source
                  if (data.source && typeof data.source !== "string") {
                    ctx.report.violation({
                      message: `Task 'source' field must be a string`,
                      file
                    });
                  }

                  // Check depends-on: existence-only. Each ref is a basename that must
                  // resolve to a task file in tasks/ or tasks/closed/ (path-independent —
                  // survives the move to closed/). No cycle detection (GEN-005 / RULE-004).
                  const deps = normalizeDeps(data["depends-on"]);
                  const knownTasks = taskIndex.get(projectFolder) ?? new Set<string>();
                  for (const dep of deps) {
                    const depBase = dep.split("/").pop() || dep;
                    if (!knownTasks.has(depBase)) {
                      ctx.report.violation({
                        message: `Task 'depends-on' references '${dep}' but no task file with basename '${depBase}' exists in tasks/ or tasks/closed/.`,
                        file
                      });
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
} satisfies RuleSet;
