import { describe, expect, it } from "vitest";
import { riskyDependencySpecRule } from "./riskyDependencySpec.js";
import { classifyRiskySpec } from "./dependencyUtil.js";
import { ctx, file } from "./testUtil.js";

function manifest(previous: object, current: object) {
  return file({
    path: "package.json",
    previousContent: JSON.stringify(previous),
    content: JSON.stringify(current)
  });
}

describe("classifyRiskySpec", () => {
  it("flags wildcard and latest as loose", () => {
    expect(classifyRiskySpec("*")).toBe("loose");
    expect(classifyRiskySpec("latest")).toBe("loose");
  });

  it("flags remote/local sources as remote", () => {
    expect(classifyRiskySpec("git+https://x/y.git")).toBe("remote");
    expect(classifyRiskySpec("github:user/repo")).toBe("remote");
    expect(classifyRiskySpec("file:../local")).toBe("remote");
    expect(classifyRiskySpec("http://example.com/x.tgz")).toBe("remote");
    expect(classifyRiskySpec("https://example.com/x.tgz")).toBe("remote");
  });

  it("treats normal ranges as safe", () => {
    expect(classifyRiskySpec("^1.2.3")).toBeNull();
    expect(classifyRiskySpec("~2.0.0")).toBeNull();
    expect(classifyRiskySpec("1.0.0")).toBeNull();
  });
});

describe("riskyDependencySpecRule", () => {
  it("flags a git dependency as high", () => {
    const files = [
      manifest(
        { dependencies: {} },
        { dependencies: { evil: "git+https://x/y.git" } }
      )
    ];
    const findings = riskyDependencySpecRule.evaluate(ctx(files));
    expect(findings).toHaveLength(1);
    expect(findings[0].severity).toBe("high");
  });

  it("flags latest as medium", () => {
    const files = [
      manifest({ dependencies: {} }, { dependencies: { pkg: "latest" } })
    ];
    const findings = riskyDependencySpecRule.evaluate(ctx(files));
    expect(findings[0].severity).toBe("medium");
  });

  it("flags an existing dependency changed to a remote source", () => {
    const files = [
      manifest(
        { dependencies: { pkg: "^1.0.0" } },
        { dependencies: { pkg: "git+https://example.com/pkg.git" } }
      )
    ];
    const findings = riskyDependencySpecRule.evaluate(ctx(files));
    expect(findings).toHaveLength(1);
    expect(findings[0].message).toContain("changed from ^1.0.0");
    expect(findings[0].severity).toBe("high");
  });

  it("ignores unchanged risky specs", () => {
    const files = [
      manifest(
        { dependencies: { pkg: "git+https://example.com/pkg.git" } },
        { dependencies: { pkg: "git+https://example.com/pkg.git" } }
      )
    ];
    expect(riskyDependencySpecRule.evaluate(ctx(files))).toHaveLength(0);
  });

  it("does not flag safe ranges", () => {
    const files = [
      manifest({ dependencies: {} }, { dependencies: { ok: "^1.0.0" } })
    ];
    expect(riskyDependencySpecRule.evaluate(ctx(files))).toHaveLength(0);
  });
});
