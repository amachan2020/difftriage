import { describe, expect, it } from "vitest";
import { secretCandidateRule, maskSecret } from "./secretCandidate.js";
import { ctx, file } from "./testUtil.js";

describe("maskSecret", () => {
  it("keeps a prefix and last four characters", () => {
    expect(maskSecret("sk-abcdefghijklmnop1234")).toBe("sk-****1234");
  });

  it("fully masks short values", () => {
    expect(maskSecret("short")).toBe("****");
  });
});

describe("secretCandidateRule", () => {
  it("detects a GitHub token and masks it", () => {
    const token = "ghp_" + "a".repeat(36);
    const files = [
      file({ path: "src/config.ts", content: `const t = "${token}";` })
    ];
    const findings = secretCandidateRule.evaluate(ctx(files));
    expect(findings).toHaveLength(1);
    expect(findings[0].severity).toBe("critical");
    expect(findings[0].evidence).not.toContain(token);
    expect(findings[0].evidence).toContain("****");
  });

  it("detects an OpenAI-style key", () => {
    const key = "sk-" + "b".repeat(30);
    const files = [file({ path: "src/x.ts", content: `key=${key}` })];
    const findings = secretCandidateRule.evaluate(ctx(files));
    expect(findings.some((f) => f.severity === "critical")).toBe(true);
  });

  it("detects AWS access keys", () => {
    const files = [
      file({ path: "src/x.ts", content: "id = AKIAIOSFODNN7EXAMPLE" })
    ];
    const findings = secretCandidateRule.evaluate(ctx(files));
    expect(findings).toHaveLength(1);
  });

  it("detects generic credential assignments as high", () => {
    const files = [
      file({
        path: "src/x.ts",
        content: 'const password = "supersecretvalue1234"'
      })
    ];
    const findings = secretCandidateRule.evaluate(ctx(files));
    expect(findings[0].severity).toBe("high");
    expect(findings[0].evidence).not.toContain("supersecretvalue1234");
  });

  it("never prints the raw secret in any field", () => {
    const token = "ghp_" + "c".repeat(36);
    const files = [file({ path: "src/x.ts", content: token })];
    const findings = secretCandidateRule.evaluate(ctx(files));
    const serialized = JSON.stringify(findings);
    expect(serialized).not.toContain(token);
  });

  it("returns nothing for clean content", () => {
    const files = [file({ path: "src/x.ts", content: "const x = 1 + 2;" })];
    expect(secretCandidateRule.evaluate(ctx(files))).toHaveLength(0);
  });
});
