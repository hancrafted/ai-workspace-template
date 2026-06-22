#!/usr/bin/env node
// CLI: delete a project. Previews the folder + references, requires explicit confirmation
// (type the project name), then deletes the folder, tombstones inbound references to the
// literal text "deleted project", and removes its INDEX entry. Refuses if the project lists
// `codebases:` (dev cascade deferred). See vault/skills/delete-project.
//
// Usage: npx tsx scripts/delete-project.ts <P-###-slug | P-###>
//
// NOTE: no top-level await — these scripts run as CJS via tsx.

import * as readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { deleteProject } from "./project-lifecycle";

async function main(): Promise<void> {
  const arg = process.argv[2];
  if (!arg) {
    console.error("Usage: npx tsx scripts/delete-project.ts <P-###-slug | P-###>");
    process.exit(1);
  }
  const repoRoot = process.cwd();
  try {
    // Preview (also enforces the codebases refusal before any prompt).
    const { preview } = await deleteProject(repoRoot, arg, { confirm: false });
    console.log(`About to DELETE project: ${preview.folder}`);
    console.log(`  folder: ${preview.folderPath} (${preview.fileCount} files)`);
    console.log(`  references to tombstone: ${preview.references.length}`);
    for (const r of preview.references) {
      console.log(`    - ${r.path}${r.isProtected ? "  [PROTECTED — left as-is]" : ""}`);
    }
    console.log(`  Committed files remain recoverable via git history; only uncommitted work is lost.`);

    const rl = readline.createInterface({ input: stdin, output: stdout });
    const answer = await rl.question(`Type the project name "${preview.folder}" to confirm deletion: `);
    rl.close();
    if (answer.trim() !== preview.folder) {
      console.log("Aborted — no changes made.");
      process.exit(1);
    }

    const res = await deleteProject(repoRoot, arg, { confirm: true });
    console.log(`Deleted ${res.preview.folder}.`);
    console.log(`  references tombstoned: ${res.tombstoned.length}`);
    if (res.skippedProtected.length) {
      console.log(`  Protected refs NOT modified — handle manually: ${res.skippedProtected.join(", ")}`);
    }
    console.log(`  INDEX entry removed: ${res.indexUpdated}`);
  } catch (e) {
    console.error(`delete-project failed: ${(e as Error).message}`);
    process.exit(1);
  }
}

main();
