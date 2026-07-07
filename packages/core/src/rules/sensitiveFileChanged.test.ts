import { describe, expect, it } from "vitest";
import { sensitiveFileChangedRule } from "./sensitiveFileChanged.js";
import { ctx, file } from "./testUtil.js";

describe("sensitiveFileChangedRule", () => {
  it("flags workflow changes", () => {
    const files = [
      file({ path: ".github/workflows/release.yml", additions: 10 })
    ];
    const findings = sensitiveFileChangedRule.evaluate(ctx(files));
    expect(findings).toHaveLength(1);
    // CI files escalate to high.
    expect(findings[0].severity).toBe("high");
  });

  it("flags Dockerfile changes", () => {
    const files = [file({ path: "Dockerfile", additions: 3 })];
    const findings = sensitiveFileChangedRule.evaluate(ctx(files));
    expect(findings).toHaveLength(1);
    expect(findings[0].severity).toBe("medium");
  });

  it("flags auth path changes", () => {
    const files = [file({ path: "src/auth/login.ts", additions: 5 })];
    const findings = sensitiveFileChangedRule.evaluate(ctx(files));
    expect(findings).toHaveLength(1);
  });

  it("returns nothing for ordinary source", () => {
    const files = [file({ path: "src/util.ts", additions: 5 })];
    expect(sensitiveFileChangedRule.evaluate(ctx(files))).toHaveLength(0);
  });
});
