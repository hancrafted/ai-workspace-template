#!/usr/bin/env node
// CLI: archive a project. Moves it to vault/projects/_archive/, flips status, rewrites
// inbound references, and moves its INDEX entry to the Archived section. Non-destructive,
// no confirmation (reversible by manual unarchive). See vault/skills/archive-project.
//
// Usage: npx tsx scripts/archive-project.ts <P-###-slug | P-###>
//
// NOTE: no top-level await — these scripts run as CJS via tsx.

import { archiveProject } from "./project-lifecycle";

async function main(): Promise<void> {
  const arg = process.argv[2];
  if (!arg) {
    console.error("Usage: npx tsx scripts/archive-project.ts <P-###-slug | P-###>");
    process.exit(1);
  }
  try {
    const res = await archiveProject(process.cwd(), arg);
    console.log(`Archived ${res.folder} → ${res.movedTo} (status: archived).`);
    console.log(`  references rewritten: ${res.rewritten.length}`);
    for (const p of res.rewritten) console.log(`    - ${p}`);
    if (res.skippedProtected.length) {
      console.log(`  Protected refs NOT modified — handle manually:`);
      for (const p of res.skippedProtected) console.log(`    - ${p}`);
    }
    console.log(`  INDEX updated: ${res.indexUpdated}`);
  } catch (e) {
    console.error(`archive-project failed: ${(e as Error).message}`);
    process.exit(1);
  }
}

main();
