import { describe, it, expect } from "vitest";
import { isProtected, assertWritable, ProtectedPathError } from "./protected-guard";

describe("isProtected", () => {
  it("flags governance/rules paths", () => {
    expect(isProtected("governance/rules/RULE-001-git-commits.md")).toBe(true);
    expect(isProtected("governance/rules")).toBe(true);
  });

  it("flags .archgate paths", () => {
    expect(isProtected(".archgate/adrs/GEN-001-agents-md-files.md")).toBe(true);
    expect(isProtected(".archgate/adrs/GEN-009-link-integrity.rules.ts")).toBe(true);
  });

  it("flags vault/skills paths", () => {
    expect(isProtected("vault/skills/continue-project/SKILL.md")).toBe(true);
  });

  it("allows mutable paths", () => {
    expect(isProtected("vault/projects/P-001-foo/project.md")).toBe(false);
    expect(isProtected("governance/prd/PRD-005-project-state-skills.md")).toBe(false);
    expect(isProtected("vault/reports/drift/2026-06-22-drift-report.md")).toBe(false);
    expect(isProtected("README.md")).toBe(false);
  });

  it("does not false-positive on prefix collisions", () => {
    expect(isProtected("governance/rulesets/x.md")).toBe(false);
    expect(isProtected("vault/skillset/x.md")).toBe(false);
  });

  it("normalizes leading ./, backslashes, and trailing slashes", () => {
    expect(isProtected("./governance/rules/RULE-001-git-commits.md")).toBe(true);
    expect(isProtected("governance\\rules\\RULE-001-git-commits.md")).toBe(true);
    expect(isProtected("vault/skills/")).toBe(true);
  });
});

describe("assertWritable", () => {
  it("throws ProtectedPathError on a Protected path", () => {
    expect(() => assertWritable("governance/rules/RULE-001-git-commits.md")).toThrow(
      ProtectedPathError,
    );
  });

  it("returns the normalized path on a Mutable path", () => {
    expect(assertWritable("./vault/projects/P-001-foo/project.md")).toBe(
      "vault/projects/P-001-foo/project.md",
    );
  });
});
