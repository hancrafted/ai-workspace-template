# Agent Guide: Reports

Generated reports live here — analysis output too long-lived for chat and too broad for a single project. Reports sit **outside** `vault/projects/`, so GEN-005 growth limits do not apply (a report may run long).

## Structure

- `drift/` — dated drift reports from the `audit-project` skill (doc-vs-reality drift). One file per run.

## Conventions

- Reports are dated `YYYY-MM-DD-<slug>.md` and are append-only history — never rewrite a past report; write a new dated one.
- A report is an LLM-generated **proposal**, not an authoritative edit. It never mutates governance contracts; it proposes and a human decides.

## Discovery

Skill (`audit-project`) → this `AGENTS.md` → `drift/AGENTS.md` for the drift-report format.
