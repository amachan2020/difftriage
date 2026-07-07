import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runScanCommand, type ScanCommandOptions } from "./scan.js";

/**
 * Drives the CLI command handler against a throwaway git repository and
 * asserts on exit codes and captured output.
 */
describe("runScanCommand", () => {
  let repo: string;
  let stdout: string;
  let stderr: string;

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

  function baseOptions(
    overrides: Partial<ScanCommandOptions> = {}
  ): ScanCommandOptions {
    return {
      base: "main",
      head: "HEAD",
      format: "markdown",
      failOn: "never",
      ...overrides
    };
  }

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), "difftriage-cli-"));
    git(["init", "-q"]);
    git(["config", "user.email", "t@example.com"]);
    git(["config", "user.name", "T"]);
    git(["config", "commit.gpgsign", "false"]);
    writeFile("src/add.ts", "export const add = (a: number) => a;\n");
    commitAll("base");
    git(["branch", "-M", "main"]);

    stdout = "";
    stderr = "";
    vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
      stdout += String(chunk);
      return true;
    });
    vi.spyOn(process.stderr, "write").mockImplementation((chunk) => {
      stderr += String(chunk);
      return true;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(repo, { recursive: true, force: true });
  });

  it("exits 0 for a safe PR and prints markdown", () => {
    git(["checkout", "-q", "-b", "feature"]);
    writeFile("src/sub.ts", "export const sub = (a: number) => a;\n");
    writeFile("src/sub.test.ts", "export const t = 1;\n");
    commitAll("safe change");

    const code = runScanCommand(repo, baseOptions());
    expect(code).toBe(0);
    expect(stdout).toContain("DiffTriage PR Risk");
  });

  it("emits valid JSON when format is json", () => {
    git(["checkout", "-q", "-b", "feature"]);
    writeFile("src/sub.ts", "export const sub = (a: number) => a;\n");
    commitAll("change");

    const code = runScanCommand(repo, baseOptions({ format: "json" }));
    expect(code).toBe(0);
    const parsed = JSON.parse(stdout);
    expect(parsed.metadata.tool).toBe("difftriage");
  });

  it("exits 1 when risk meets the fail-on threshold", () => {
    git(["checkout", "-q", "-b", "risky"]);
    const token = "ghp_" + "a".repeat(36);
    writeFile("src/config.ts", `export const t = "${token}";\n`);
    commitAll("secret");

    const code = runScanCommand(
      repo,
      baseOptions({ failOn: "high", format: "json" })
    );
    expect(code).toBe(1);
    expect(stderr).toContain("meets or exceeds fail-on");
  });

  it("writes the report to a file when --output is set", () => {
    git(["checkout", "-q", "-b", "feature"]);
    writeFile("src/sub.ts", "export const sub = (a: number) => a;\n");
    commitAll("change");

    const outPath = join(repo, "report.json");
    const code = runScanCommand(
      repo,
      baseOptions({ format: "json", output: outPath })
    );
    expect(code).toBe(0);
    const written = JSON.parse(readFileSync(outPath, "utf8"));
    expect(written.risk).toBeDefined();
  });

  it("exits 2 for an invalid format", () => {
    const code = runScanCommand(
      repo,
      baseOptions({ format: "xml" as unknown as "json" })
    );
    expect(code).toBe(2);
  });

  it("exits 2 when the repo path is not a git repository", () => {
    const nonRepo = mkdtempSync(join(tmpdir(), "difftriage-nonrepo-"));
    try {
      const code = runScanCommand(nonRepo, baseOptions());
      expect(code).toBe(2);
    } finally {
      rmSync(nonRepo, { recursive: true, force: true });
    }
  });
});
