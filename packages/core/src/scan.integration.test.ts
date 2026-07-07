import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { scanRepo } from "./scan.js";

/**
 * These tests build a throwaway git repository so the full pipeline
 * (git diff -> collect -> rules -> score) is exercised end to end.
 */
describe("scanRepo integration", () => {
  let repo: string;

  function git(args: string[]): void {
    execFileSync("git", args, { cwd: repo, stdio: "pipe" });
  }

  function writeFile(path: string, content: string): void {
    const full = join(repo, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }

  function commitAll(message: string): void {
    git(["add", "-A"]);
    git(["commit", "-m", message, "--no-verify"]);
  }

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), "difftriage-int-"));
    git(["init", "-q"]);
    git(["config", "user.email", "test@example.com"]);
    git(["config", "user.name", "Test"]);
    git(["config", "commit.gpgsign", "false"]);
    // Base commit on main.
    writeFile("package.json", JSON.stringify({ dependencies: {} }, null, 2));
    writeFile(
      "src/add.ts",
      "export const add = (a: number, b: number) => a + b;\n"
    );
    commitAll("base");
    git(["branch", "-M", "main"]);
  });

  afterEach(() => {
    rmSync(repo, { recursive: true, force: true });
  });

  it("reports low risk for a safe PR with tests", () => {
    git(["checkout", "-q", "-b", "feature"]);
    writeFile(
      "src/sub.ts",
      "export const sub = (a: number, b: number) => a - b;\n"
    );
    writeFile("src/sub.test.ts", "import { sub } from './sub';\nsub(2, 1);\n");
    commitAll("add sub with tests");

    const result = scanRepo({
      repoPath: repo,
      base: "main",
      head: "HEAD",
      now: () => new Date("2026-01-01T00:00:00.000Z")
    });

    expect(result.risk).toBe("low");
  });

  it("reports elevated risk for a risky PR", () => {
    git(["checkout", "-q", "-b", "risky"]);
    writeFile("src/auth/login.ts", "export const login = () => true;\n");
    writeFile(
      ".github/workflows/release.yml",
      "name: release\non: push\njobs: {}\n"
    );
    writeFile(
      "package.json",
      JSON.stringify({ dependencies: { leftpad: "*" } }, null, 2)
    );
    commitAll("risky changes");

    const result = scanRepo({
      repoPath: repo,
      base: "main",
      head: "HEAD",
      now: () => new Date("2026-01-01T00:00:00.000Z")
    });

    expect(["medium", "high", "critical"]).toContain(result.risk);
    const ruleIds = result.findings.map((f) => f.ruleId);
    expect(ruleIds).toContain("dependency_added");
    expect(ruleIds).toContain("sensitive_file_changed");
  });

  it("detects and masks a committed secret", () => {
    git(["checkout", "-q", "-b", "secret"]);
    const token = "ghp_" + "a".repeat(36);
    writeFile("src/config.ts", `export const token = "${token}";\n`);
    commitAll("add secret");

    const result = scanRepo({
      repoPath: repo,
      base: "main",
      head: "HEAD",
      now: () => new Date("2026-01-01T00:00:00.000Z")
    });

    expect(result.risk).toBe("critical");
    const secretFinding = result.findings.find(
      (f) => f.ruleId === "secret_candidate"
    );
    expect(secretFinding).toBeDefined();
    expect(secretFinding?.evidence).not.toContain(token);
  });
});
