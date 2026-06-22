---
name: feedback-manual-verification
description: AI-written tests are a loophole; always provide a human-runnable manual verification path alongside automated tests.
metadata:
  type: feedback
---

When planning testing, automated tests alone are **not** sufficient acceptance for this user.

**Why:** AI generates the tests, so a test suite can pass while reinforcing a bad outcome — a loophole, not a harness. A human-executable verification path is the real harness.

**How to apply:** alongside the automated test plan, always produce a **manual verification** checklist — step-by-step instructions a human runs to confirm each outcome/edge case, or scripts/artifacts the implementation produces for manual inspection. Make it interactive (markdown checkboxes) so it can be ticked off during acceptance. Codified for PRDs in `governance/rules/RULE-005-prd.md` (required `### Manual Verification` section), but the principle applies to any deliverable.
