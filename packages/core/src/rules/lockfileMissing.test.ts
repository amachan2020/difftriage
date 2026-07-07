import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { lockfileMissingRule } from "./lockfileMissing.js";
import { ctx, file } from "./testUtil.js";

function manifest(previous: object, current: object) {
  return file({
    path: "package.json",
    previousContent: JSON.stringify(previous),
    content: JSON.stringify(current)
  });
}

describe("lockfileMissingRule", () => {
  let repoDir: string;

  beforeEach(() => {
    repoDir = mkdtempSync(join(tmpdir(), "difftriage-lock-"));
  });

  afterEach(() => {
    rmSync(repoDir, { recursive: true, force: true });
  });

  it("flags when deps changed but lockfile untouched and lockfile exists", () => {
    writeFileSync(join(repoDir, "package-lock.json"), "{}");
    const files = [
      manifest({ dependencies: {} }, { dependencies: { axios: "^1.0.0" } })
    ];
    const findings = lockfileMissingRule.evaluate(
      ctx(files, { repoPath: repoDir })
    );
    expect(findings).toHaveLength(1);
    expect(findings[0].severity).toBe("medium");
  });

  it("does not flag when lockfile is part of the change set", () => {
    writeFileSync(join(repoDir, "package-lock.json"), "{}");
    const files = [
      manifest({ dependencies: {} }, { dependencies: { axios: "^1.0.0" } }),
      file({ path: "package-lock.json", additions: 20 })
    ];
    expect(
      lockfileMissingRule.evaluate(ctx(files, { repoPath: repoDir }))
    ).toHaveLength(0);
  });

  it("does not flag when no lockfile exists in the repo", () => {
    const files = [
      manifest({ dependencies: {} }, { dependencies: { axios: "^1.0.0" } })
    ];
    expect(
      lockfileMissingRule.evaluate(ctx(files, { repoPath: repoDir }))
    ).toHaveLength(0);
  });

  it("does not flag when dependency sections are unchanged", () => {
    writeFileSync(join(repoDir, "package-lock.json"), "{}");
    const files = [
      manifest(
        { dependencies: { axios: "^1.0.0" }, version: "1.0.0" },
        { dependencies: { axios: "^1.0.0" }, version: "1.0.1" }
      )
    ];
    expect(
      lockfileMissingRule.evaluate(ctx(files, { repoPath: repoDir }))
    ).toHaveLength(0);
  });
});
