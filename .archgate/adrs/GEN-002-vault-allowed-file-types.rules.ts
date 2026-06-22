/// <reference path="../rules.d.ts" />


export default {
  rules: {
    "vault-allowed-file-types": {
      description: "Restrict file types in the vault directory",
      async check(ctx) {
        // We will scan the entire vault directory.
        const files = await ctx.glob("vault/**/*");
        
        const projectExtensions = new Set([
          ".md", 
          ".xls", ".xlsx", 
          ".ppt", ".pptx", 
          ".doc", ".docx", 
          ".pdf", 
          ".txt", 
          ".csv", 
          ".yaml", ".yml"
        ]);

        for (const file of files) {
          // Normalize to forward slashes
          const normalizedFile = file.replace(/\\/g, "/");
          
          // Determine extension (e.g. ".md"). Use toLowerCase for comparison.
          // Since path module is not imported, we implement our own extname.
          const lastDotIndex = normalizedFile.lastIndexOf(".");
          const lastSlashIndex = normalizedFile.lastIndexOf("/");
          let ext = "";
          let basename = normalizedFile.substring(lastSlashIndex + 1);
          
          if (lastDotIndex > lastSlashIndex && lastDotIndex < normalizedFile.length - 1) {
            ext = normalizedFile.substring(lastDotIndex).toLowerCase();
          }

          // We ignore dotfiles (e.g. .DS_Store, .gitignore)
          if (basename.startsWith(".")) {
            continue;
          }

          // vault/projects/_archive/ is a frozen, fully-exempt archive tier (RULE-004 §6).
          if (normalizedFile.startsWith("vault/projects/_archive/")) {
            continue;
          }

          if (normalizedFile.startsWith("vault/projects/")) {
            // Check against project extensions
            if (!projectExtensions.has(ext)) {
              ctx.report.violation({
                message: `File type '${ext || "no extension"}' is not allowed in vault/projects/. Allowed types are: md, excel, powerpoint, word, pdf, txt, csv, yaml.`,
                file: file
              });
            }
          } else {
            // Outside of projects, only .md is allowed
            if (ext !== ".md") {
              ctx.report.violation({
                message: `File type '${ext || "no extension"}' is not allowed in vault/. Only .md files are allowed outside of vault/projects/.`,
                file: file
              });
            }
          }
        }
      },
    },
  },
} satisfies RuleSet;
