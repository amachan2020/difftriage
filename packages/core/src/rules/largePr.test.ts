import { describe, expect, it } from "vitest";
import { largePrRule } from "./largePr.js";
import { ctx, file } from "./testUtil.js";

describe("largePrRule", () => {
  it("returns no findings for a small PR", () => {
    const files = [file({ path: "src/a.ts", additions: 10, deletions: 5 })];
    expect(largePrRule.evaluate(ctx(files))).toHaveLength(0);
  });

  it("flags when file count exceeds the limit", () => {
    const files = Array.from({ length: 31 }, (_, i) =>
      file({ path: `src/f${i}.ts`, additions: 1 })
    );
    const findings = largePrRule.evaluate(ctx(files));
    expect(findings).toHaveLength(1);
    expect(findings[0].severity).toBe("medium");
  });

  it("flags when line count exceeds the limit", () => {
    const files = [file({ path: "src/a.ts", additions: 900, deletions: 0 })];
    const findings = largePrRule.evaluate(ctx(files));
    expect(findings).toHaveLength(1);
    expect(findings[0].message).toContain("900 lines");
  });

  it("escalates to high when far over the line limit", () => {
    const files = [file({ path: "src/a.ts", additions: 2000 })];
    const findings = largePrRule.evaluate(ctx(files));
    expect(findings[0].severity).toBe("high");
  });

  it("ignores deleted and ignored files in counts", () => {
    const files = [
      file({ path: "docs/x.md", additions: 5000 }),
      file({ path: "src/a.ts", status: "deleted", deletions: 5000 })
    ];
    expect(largePrRule.evaluate(ctx(files))).toHaveLength(0);
  });
});
