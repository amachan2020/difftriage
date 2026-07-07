import { describe, expect, it } from "vitest";
import { noTestsChangedRule } from "./noTestsChanged.js";
import { ctx, file } from "./testUtil.js";

describe("noTestsChangedRule", () => {
  it("flags source changes with no test changes", () => {
    const files = [file({ path: "src/auth/login.ts", additions: 20 })];
    const findings = noTestsChangedRule.evaluate(ctx(files));
    expect(findings).toHaveLength(1);
    expect(findings[0].severity).toBe("high"); // auth/ = sensitive
  });

  it("does not flag when tests are changed alongside source", () => {
    const files = [
      file({ path: "src/add.ts", additions: 10 }),
      file({ path: "src/add.test.ts", additions: 15 })
    ];
    expect(noTestsChangedRule.evaluate(ctx(files))).toHaveLength(0);
  });

  it("does not flag docs-only changes", () => {
    const files = [file({ path: "docs/readme.md", additions: 10 })];
    expect(noTestsChangedRule.evaluate(ctx(files))).toHaveLength(0);
  });

  it("uses medium severity for non-sensitive source", () => {
    const files = [file({ path: "src/math.ts", additions: 10 })];
    const findings = noTestsChangedRule.evaluate(ctx(files));
    expect(findings[0].severity).toBe("medium");
  });
});
