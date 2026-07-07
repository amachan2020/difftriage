import { describe, expect, it } from "vitest";
import { missingPrDescriptionRule } from "./missingPrDescription.js";
import { ctx, file, pr } from "./testUtil.js";

describe("missingPrDescriptionRule", () => {
  it("does nothing without PR metadata (CLI mode)", () => {
    const files = [file({ path: "src/a.ts", additions: 5 })];
    expect(missingPrDescriptionRule.evaluate(ctx(files))).toHaveLength(0);
  });

  it("flags an empty body", () => {
    const files = [file({ path: "src/a.ts", additions: 5 })];
    const findings = missingPrDescriptionRule.evaluate(
      ctx(files, { pr: pr({ body: "" }) })
    );
    expect(findings).toHaveLength(1);
  });

  it("escalates empty body on a large PR to medium", () => {
    const files = Array.from({ length: 12 }, (_, i) =>
      file({ path: `src/f${i}.ts`, additions: 30 })
    );
    const findings = missingPrDescriptionRule.evaluate(
      ctx(files, { pr: pr({ body: "" }) })
    );
    expect(findings[0].severity).toBe("medium");
  });

  it("does not flag a sufficiently detailed body", () => {
    const files = [file({ path: "src/a.ts", additions: 5 })];
    const body = "x".repeat(100);
    expect(
      missingPrDescriptionRule.evaluate(ctx(files, { pr: pr({ body }) }))
    ).toHaveLength(0);
  });

  it("flags a too-short body as low", () => {
    const files = [file({ path: "src/a.ts", additions: 5 })];
    const findings = missingPrDescriptionRule.evaluate(
      ctx(files, { pr: pr({ body: "small" }) })
    );
    expect(findings[0].severity).toBe("low");
  });
});
