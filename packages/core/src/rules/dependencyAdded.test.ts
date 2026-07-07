import { describe, expect, it } from "vitest";
import { dependencyAddedRule } from "./dependencyAdded.js";
import { ctx, file } from "./testUtil.js";

function manifest(previous: object, current: object) {
  return file({
    path: "package.json",
    previousContent: JSON.stringify(previous),
    content: JSON.stringify(current)
  });
}

describe("dependencyAddedRule", () => {
  it("detects a newly added dependency", () => {
    const files = [
      manifest({ dependencies: {} }, { dependencies: { axios: "^1.6.0" } })
    ];
    const findings = dependencyAddedRule.evaluate(ctx(files));
    expect(findings).toHaveLength(1);
    expect(findings[0].evidence).toBe("axios@^1.6.0");
    expect(findings[0].severity).toBe("medium");
  });

  it("detects a newly added devDependency", () => {
    const files = [
      manifest(
        { devDependencies: {} },
        { devDependencies: { vitest: "^3.0.0" } }
      )
    ];
    expect(dependencyAddedRule.evaluate(ctx(files))).toHaveLength(1);
  });

  it("ignores unchanged dependencies", () => {
    const files = [
      manifest(
        { dependencies: { axios: "^1.6.0" } },
        { dependencies: { axios: "^1.6.0" } }
      )
    ];
    expect(dependencyAddedRule.evaluate(ctx(files))).toHaveLength(0);
  });

  it("raises severity for risky specs", () => {
    const files = [
      manifest(
        { dependencies: {} },
        { dependencies: { evil: "git+https://x/y.git" } }
      )
    ];
    const findings = dependencyAddedRule.evaluate(ctx(files));
    expect(findings[0].severity).toBe("high");
  });

  it("returns nothing when no manifest changed", () => {
    const files = [file({ path: "src/a.ts", additions: 5 })];
    expect(dependencyAddedRule.evaluate(ctx(files))).toHaveLength(0);
  });
});
