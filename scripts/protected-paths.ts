// Manifest of Protected path prefixes (PRD-005).
//
// Writes to these paths are PROPOSE-ONLY, FOREVER. No skill (now or later) may
// automatically apply or commit changes here — they are governance contracts an
// LLM must never silently mutate. `audit-project` lists proposed changes to these
// paths in its report but never applies them. The guard (protected-guard.ts) is
// the deterministic enforcement point; archgate cannot check authorship.
//
// Entries are simple directory-prefix globs ("<dir>/**"); matching is prefix-based.
export const PROTECTED_GLOBS: string[] = [
  "governance/rules/**",
  ".archgate/**",
  "vault/skills/**",
];
