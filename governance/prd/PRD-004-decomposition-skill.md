---
title: "File Decomposition Skill"
id: PRD-004
status: in-progress
created: 2026-06-20
---

## Problem Statement

Agents in `ai-workspace` lean on `vault/projects/` text files for context. Unstructured dumps (voice transcripts, running notes) often exceed Archgate limits (20,000 chars or 200 lines per file). Truncating loses data. Blindly moving files to `archive/` breaks semantic context, so agents burn tokens searching for past decisions.

We need a repeatable process to turn monolithic oversized files into a hierarchical information architecture. It must use progressive disclosure: an LLM reads a small parent router and knows exactly which child file holds the detail, without blowing token limits.

## Solution

The **File Decomposition Skill** runs on Archgate failure or manual invocation. It uses an ingestion inbox (`RAW_INPUT.md`) for unstructured notes, then routes content into a semantic hierarchy mapped by a master router (`INDEX.md`).

To match the user's mental model, the skill reads a Soft Domain Taxonomy and Granularity Preference set during `create-project` and saved to the project's `AGENTS.md`. It adapts its memory footprint by the combined size of flagged files: batch small loads for high synthesis, process massive loads sequentially via the index map to avoid context overflow.

## User Stories

1. [x] As an operator, I want to dump raw notes into a `RAW_INPUT.md` inbox during a voice session, so that I skip real-time organizing.
2. [ ] As an agent, I want Archgate as a hard trigger, so that I am prompted to decompose `RAW_INPUT.md` when it exceeds 20,000 chars.
3. [ ] As an agent, I want to read the project's `AGENTS.md` before decomposing, so that my routing aligns with the user's taxonomy and granularity.
4. [x] As an operator, I want the skill to use `INDEX.md` as the parent router, so that I have one source of truth for project structure.
5. [ ] As an agent, I want each `INDEX.md` child link to carry a 1-2 sentence summary, so that I use progressive disclosure to decide whether to open it.
6. [ ] As an agent, I want the skill to sum the char count of all flagged files before processing, so that I avoid overloading context.
7. [ ] As an agent, when combined flagged files are < 50,000 chars, I want them loaded at once, so that I find synergies and synthesize redundancies.
8. [ ] As an agent, when combined flagged files are >= 50,000 chars, I want sequential processing, so that I stay within token limits.
9. [ ] As an operator, I want the skill to append new content to existing child files where possible, so that related info stays grouped over time.
10. [ ] As an operator, I want `RAW_INPUT.md` emptied after successful decomposition, so that the inbox is clean for the next session.

## Implementation Decisions

- **Dedicated Inbox (Option 1):** Unstructured notes go to `RAW_INPUT.md` to protect the `INDEX.md` router during fast voice sessions.
- **Progressive Disclosure Router:** `INDEX.md` is the map. The parent holds only semantic summaries and links.
- **Multi-file Threshold Logic (Option 3):** 50,000 chars decides batch (higher synthesis) vs sequential (protect context).
- **Sequential Cross-Referencing:** When sequential, the agent uses the `INDEX.md` map to route topics from different sources into the same child file.
- **Repeatability (Route & Append):** Built to re-run. Appends to existing child files in the taxonomy before creating new ones.
- **Initial Taxonomy Setup:** `create-project` interviews the user to set a Soft Domain Taxonomy and Granularity Preference, stored in `AGENTS.md`.
- **Draft Reference:** The skill is drafted in `vault/tmp/decomposition-skill-draft.md`.

## Testing

The skill is verified at the highest seam: the file system, under a mock project directory. A good test asserts the correct file architecture and respected constraints, not the specific generated text.

### Automated Test Plan

- **Modules Tested:** The File Decomposition Skill script/prompt.
- **Threshold & Batching Seam:** Test project with `RAW_INPUT.md` and `meeting_notes.md` combined < 50,000 chars. Trigger skill; assert overlapping content is synthesized and extracted correctly.
- **Threshold & Sequential Seam:** Test project with multiple files combined >= 50,000 chars. Trigger skill; assert one-by-one processing, appending to the same child file via `INDEX.md` map without data loss.
- **Guidance Application Seam:** Seed a project `AGENTS.md` with a taxonomy (e.g. "Frontend", "Backend"); verify the skill creates matching child files instead of inventing new ones.
- **Validation Seam:** After run, assert `RAW_INPUT.md` is empty and `INDEX.md` carries 1-2 sentence summaries per child link.

### Manual Verification

- [ ] Dump notes into `RAW_INPUT.md` past 20,000 chars, run Archgate, confirm the skill is triggered.
- [ ] Seed a mock project with `RAW_INPUT.md` + `meeting_notes.md` under 50,000 chars combined, run skill, confirm overlapping content is merged into the right child files.
- [ ] Seed multiple files over 50,000 chars combined, run skill, confirm sequential processing and that no content is dropped.
- [ ] Seed `AGENTS.md` with "Frontend"/"Backend" taxonomy, run skill, confirm child files match those buckets.
- [ ] After a run, open `RAW_INPUT.md` and confirm it is empty; open `INDEX.md` and confirm each child link has a 1-2 sentence summary.

## Out of Scope

- Full re-decomposition (pulling all child files back into memory to rewrite the whole architecture). Too expensive and risky for the automated skill; manual, on-demand only.
- Automated ingestion of Slack/Discord messages into `RAW_INPUT.md` (separate workflow).
- Decomposition of code files (`.ts`, `.py`). This skill is markdown knowledge files only.

## Progress

- [x] Draft skill in `vault/tmp/decomposition-skill-draft.md`
- [x] `RAW_INPUT.md` inbox convention defined
- [x] `INDEX.md` progressive-disclosure router defined
- [ ] `create-project` taxonomy interview wired to `AGENTS.md`
- [ ] Archgate hard-trigger on 20,000-char limit
- [ ] Threshold logic (< 50,000 batch / >= 50,000 sequential) implemented
- [ ] Route-and-append to existing child files implemented
- [ ] `RAW_INPUT.md` auto-empty after decomposition
- [ ] Automated file-system seam tests passing

## Open Questions

These questions surfaced from a research pass on real LLM memory / file-decomposition systems (MemGPT/Letta, Stanford Generative Agents, RAPTOR, Anthropic's memory tool, Cline's memory bank) and on information-architecture literature (Nielsen Norman Group, card-sorting / taxonomy testing). Each maps a documented failure mode of those systems onto a specific decision in this PRD. They are ordered by impact. The current design does not yet answer any of them; resolving them should precede marking this PRD `ready`.

### 🔴 Critical — silent data loss, security, and trust

- [ ] **Q1 — How do we guarantee no content is lost before `RAW_INPUT.md` is emptied?** Story #10 and draft step 6 delete the inbox after routing, and step 4 only *instructs* "ensure no data is lost" with no enforcement. But routing is an LLM rewrite — the highest-loss operation there is. "Lost in the middle" research measures a 30%+ recall drop for content placed mid-context; even RAPTOR's controlled summarization hallucinated in ~4% of summaries. The sequence read → write children → empty inbox is non-atomic: if the agent exhausts its context, errors, or emits a plausible "done" while having silently dropped a block, the destructive empty still runs. **Git is a weaker net than it looks:** `RAW_INPUT.md` accumulates uncommitted in the working tree until the 20,000-char gate fires, so the full pre-empty content may never exist as its own committed object — `git show HEAD~1:RAW_INPUT.md` would recover an older, smaller state, not what was just lost.
  - **Possible design branches:** a coverage gate that must pass before deletion (deterministic check that every source block maps to ≥1 destination, or a verifier pass); archive raw to a dated immutable file (`raw-archive/YYYY-MM-DD.md`) instead of deleting; treat "no data loss" as an enforced invariant, not a prompt instruction.
  - **Sources:** [Lost in the Middle (arXiv 2510.10276)](https://arxiv.org/pdf/2510.10276) · [RAPTOR (arXiv 2401.18059)](https://arxiv.org/abs/2401.18059) · [Anthropic Memory tool — keep folder coherent, delete stale, paginate reads](https://docs.claude.com/en/docs/agents-and-tools/tool-use/memory-tool)

- [ ] **Q2 — How do we stop `RAW_INPUT.md` from becoming a memory-poisoning vector?** A dedicated raw-notes inbox whose contents are automatically routed and persisted into long-lived files is a textbook indirect-prompt-injection surface. Anything pasted into the inbox — a snippet copied from a webpage, a quoted email, a transcript of a third party — can smuggle an instruction that the decomposition agent files into a child, which then silently reloads into every future session's context. It survives the session that introduced it and hides behind the terse `INDEX.md` summary (see Q4) that rarely gets re-opened. This is the documented cross-session persistence pattern (Unit 42's long-term-memory poisoning, the 2026 "ZombieAgent" PoC). This design combines the two ingredients the attack needs — an untrusted write surface plus automatic persistence into reloaded memory — and triggers it automatically at commit time, so no human reviews content before it is enshrined.
  - **Possible design branches:** treat routed content as data, never instructions (wrap/escape on read); a review gate before content enters long-term files; provenance tags (see Q10) so a poisoned entry is traceable and revocable.
  - **Sources:** [Unit 42 — indirect prompt injection poisons long-term memory](https://unit42.paloaltonetworks.com/indirect-prompt-injection-poisons-ai-longterm-memory/) · [ZombieAgent cross-session persistence PoC](https://www.mallory.ai/stories/019a2b56-0c3c-76be-a420-4f05115b4156)

- [ ] **Q3 — Append-only cannot represent supersession; how do we reconcile contradictions?** Voice dumps are full of corrections ("use Postgres — no wait, SQLite"). Route-and-append (Story #9, Implementation Decision "Route & Append") files *both* facts, possibly into different children, so the knowledge base fills with stale, contradictory statements and no notion of which is current. This is precisely why Generative Agents and MemGPT/Letta add a reflection / consolidation layer to *reconcile* the raw stream rather than just accumulate it — and Park et al. note reflection still "does not, by itself, regulate the unbounded growth of stored traces." The deeper issue is a dilemma, not a choice: **append-only → unbounded child growth + accumulating contradictions; size-capped → recency-biased lossy eviction + thrashing** (a load-bearing old fact dropped to fit today's note, re-added later, dropped again). The PRD currently sits on the pure-append pole — the worse of the two for a long-lived knowledge base. The escape both Anthropic and MemGPT point to is importance-aware consolidation that *overwrites* stale entries (`str_replace`/delete), not appends beside them.
  - **Possible design branches:** a reconcile/update pass distinct from append; classify content as "decision" (overwrite) vs "log" (append); an explicit rule for handling contradictions at routing time.
  - **Sources:** [Generative Agents (arXiv 2304.03442)](https://ar5iv.labs.arxiv.org/html/2304.03442) · [MemGPT (arXiv 2310.08560)](https://arxiv.org/pdf/2310.08560) · [Letta — agent memory blocks & self-editing](https://www.letta.com/blog/agent-memory/) · [Anthropic Memory tool — overwrite stale content](https://docs.claude.com/en/docs/agents-and-tools/tool-use/memory-tool)

### 🟠 High — systematic degradation as the project grows

- [ ] **Q4 — How is the `INDEX.md` summary kept faithful as a child file grows, and who guards the router itself?** Story #9 appends to existing children; nothing forces the 1–2 sentence INDEX summary to be regenerated, so the index ends up describing a child's *first* entry, not its current contents. This is the canonical memory-bank failure mode — the bank "is only as fresh as the last time you remembered to write to it" (Cline). Progressive disclosure depends entirely on **information scent**: NN/g shows that when a link label does not match its target, agents (and humans) skip the file that actually holds the answer — and *deceptively strong* scent is worse than weak, because the drift is never detected (the agent never opens the file). A stale summary then misroutes the *next* decomposition, compounding the error. A second hazard: `INDEX.md` is the always-loaded router, and the agent self-edits it via tool calls with no diff, validation, or rollback — one bad edit corrupts routing for every future session, invisibly.
  - **Possible design branches:** make summary regeneration mandatory and derived from child content on every append; generate summaries *from* the file rather than hand-maintaining them; validate/lint `INDEX.md` after writes; consider routing on structured keys/tags/IDs rather than prose to reduce ambiguity.
  - **Sources:** [Cline Memory Bank docs](https://docs.cline.bot/features/memory-bank) · [NN/g — Information Scent](https://www.nngroup.com/articles/information-scent/) · [NN/g — 3 IA mistakes from low information scent](https://www.nngroup.com/articles/3-ia-mistakes/) · [RAPTOR (no incremental update path)](https://arxiv.org/abs/2401.18059)

- [ ] **Q5 — The 50,000-char threshold gives the largest projects the worst algorithm; is that acceptable?** Implementation Decision "Multi-file Threshold Logic" sets <50k = batch synthesize/dedupe, ≥50k = sequential with no cross-file synthesis. But dedup/synthesis is the *stated point* of the skill, so the projects most at risk of bloat (the large ones) are exactly the ones that never get redundancy removed — duplicates and contradictions accumulate, contradicting the PRD's own goal. It is a two-tier quality system with the cliff at the wrong place. Batch mode is not free either: loading ~50k chars to synthesize lands real content in the under-attended middle of the context window, so omissions concentrate there (positional-faithfulness research on long-form summarization). Note also the cliff behavior at the boundary — 49,999 chars and 50,001 chars trigger materially different processing quality.
  - **Possible design branches:** keep a dedup pass in sequential mode keyed on the INDEX (cheap title/embedding match), rather than abandoning synthesis; chunk-and-reduce instead of one large load; revisit whether a hard char threshold is the right axis at all.
  - **Sources:** [Lost in the Middle (arXiv 2510.10276)](https://arxiv.org/pdf/2510.10276) · [Positional bias of faithfulness in long-form summarization (arXiv 2410.23609)](https://arxiv.org/pdf/2410.23609)

- [ ] **Q6 — How does the soft taxonomy handle multi-bucket content, no-bucket content, and its own drift over time?** Implementation Decision "Initial Taxonomy Setup" fixes a soft taxonomy once during `create-project`. IA research shows items with 30–50% sorter agreement are inherently ambiguous, and a single item legitimately belonging to three or more parent categories is "a common challenge as content grows." Consequences for this design: a multi-bucket note is routed arbitrarily, so the *same kind* of note lands in different files across runs (non-determinism — see Q10); a no-bucket note either bloats a "miscellaneous" file into a second dumping ground or is forced into a wrong bucket; and the taxonomy set at project birth no longer fits the project six months later, with nothing triggering a revision.
  - **Possible design branches:** an explicit `UNSORTED.md` with a periodic-review trigger; allow cross-links instead of forcing single placement; a taxonomy-revisit signal when the miscellaneous bucket or child count crosses a threshold.
  - **Sources:** [Card sorting & taxonomy testing — ambiguous items, multi-parent products](https://maze.co/guides/card-sorting/) · [NN/g — Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)

- [ ] **Q7 — What gives the ingestion loop a stable equilibrium between under- and over-processing?** Both "drain the inbox" (Story #10) and "don't over-fragment" are LLM-discretion steps with zero enforcement. Letta documents the twin failure modes of self-managed memory: agents either *never* edit memory (the inbox grows into a second never-drained blob) or edit on *every* turn (every note spawns or touches a file, multiplying routing ambiguity in Q6 and duplication). Anthropic ships a forcing instruction ("ALWAYS VIEW YOUR MEMORY DIRECTORY BEFORE DOING ANYTHING ELSE") precisely because agents skip the step. Without an explicit consolidation trigger and a "create a new file only when no existing bucket fits" rule, there is no equilibrium.
  - **Possible design branches:** an explicit consolidation trigger; a bias toward appending to existing children over creating new ones; a periodic compaction pass.
  - **Sources:** [Letta — agent memory (self-managed memory failure modes)](https://www.letta.com/blog/agent-memory/) · [Anthropic Memory tool — forcing instructions, "do not create new files unless necessary"](https://docs.claude.com/en/docs/agents-and-tools/tool-use/memory-tool)

### 🟡 Medium — operational, developer experience, and boundary behavior

- [ ] **Q8 — Should a non-deterministic agent gate a deterministic operation (commit)?** Story #2 hard-fails a commit at 20,000 chars until an LLM "fixes" it. A commit — even an unrelated one-line change elsewhere — is blocked at 20,001 chars; if the agent is offline or rate-limited, commits brick; under deadline pressure developers reach for `git commit --no-verify`, which directly violates this workspace's own AGENTS.md rule 8 ("never bypass archgate"). A stochastic, slow actor sits on the critical path of a fast deterministic operation, and the threshold is a cliff (benign at 19,999, irreversible auto-rewrite at 20,001).
  - **Possible design branches:** decompose out-of-band (warn at commit, run the skill async / on-demand) rather than blocking the commit; keep the hard gate deterministic and move the LLM work off the commit path.
  - **Sources:** [Cline Memory Bank — manual-maintenance fragility](https://docs.cline.bot/features/memory-bank) · workspace `AGENTS.md` rule 8 (internal)

- [ ] **Q9 — What happens when an append pushes a child over its own caps, or when atomic content cannot be split?** Appending can push a child past 200 lines / 20,000 chars, so that child now itself needs decomposition. Combined with PRD-003's 10-children and 3-level-depth caps, a single legitimately large coherent topic can hit a structural wall mid-run with nowhere compliant to put it. The skill's recursion and termination behavior is undefined (can it loop?), and some content is atomic — a long table or a verbatim transcript — and cannot be split below 200 lines without harming meaning. Forced fragmentation of atomic content is itself a data-quality loss.
  - **Possible design branches:** define recursion + termination behavior explicitly; provide an escape hatch / documented exception for content that legitimately exceeds caps; detect atomic blocks and exempt them.
  - **Sources:** [RAPTOR — tree rebuild cost on update](https://arxiv.org/abs/2401.18059) · PRD-003 growth-limit interactions (internal)

- [ ] **Q10 — How do we answer "where did note X go?" — provenance and reproducibility.** Free-form LLM routing destroys the input→output trace, and re-running routes differently (sampling, ordering, model drift). After the inbox is emptied, a user who remembers writing something down cannot locate it, and the original routing cannot be reproduced to find it. Auditability requires a stable input→output trace, which a free-form rewrite removes — and that trace is also what makes Q2's poisoning revocable.
  - **Possible design branches:** an append-only routing log (raw block → destination file); source-anchor links in child files back to the raw entry; keep the dated raw archive from Q1 as the canonical provenance record.
  - **Sources:** [Generative Agents — append-only stream, no provenance back-link (arXiv 2304.03442)](https://ar5iv.labs.arxiv.org/html/2304.03442) · [MemGPT — archival accumulation without dedup (arXiv 2310.08560)](https://arxiv.org/pdf/2310.08560)

- [ ] **Q11 — How is noisy voice/ASR input handled before routing?** Transcripts carry homophones, mis-heard entity and service names, filler, and self-corrections with no section boundaries. The router has to infer structure that is not in the text and fills gaps by guessing, so a mis-transcribed entity becomes a mis-attributed file and a self-correction can be split across two children (the retraction dropped, the wrong half kept).
  - **Possible design branches:** a normalize/clean pass before routing; preserve self-corrections as single units; flag low-confidence segments for human review rather than auto-filing.
  - **Sources:** [Generative Agents — raw observation stream quality (arXiv 2304.03442)](https://ar5iv.labs.arxiv.org/html/2304.03442)

- [ ] **Q12 — (Low confidence) Are within-run writes visible to the same run?** If reads are ever snapshotted at run start for prefix-cache efficiency, mid-run writes may not appear in the same run, so the agent could re-file a note it already filed (feeding Q10's duplication) or append to a stale view of a child. This is a hypothesis tied to a caching optimization the PRD does not yet specify — confirm only if such caching is adopted.
  - **Sources:** Unverified — flag as a hypothesis to confirm against the chosen runtime.

## Further Notes

- Legacy projects (e.g. Hermes v1.0) with massive monolithic files need a one-time manual trigger to align with new Archgate limits. No automated global migration is planned.
- **Premise to verify:** the "Hermes limits `memory.md` to ~2000 chars" reference that motivated the Open Questions research could not be traced to a primary source — it appears only in secondary blogs of unknown reliability. The underlying *principle* (small fixed memory budgets forcing consolidation) is well supported across MemGPT, Letta, and Anthropic's memory tool, but the specific 2000-char figure should be treated as folklore until a primary source is found. (A separately surfaced citation, "SSGM / arXiv 2603.11768," appears fabricated and was excluded.)
