import { execFileSync } from "node:child_process";

export class GitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GitError";
  }
}

/**
 * Thin wrapper around the git CLI. DiffTriage only ever reads git metadata and
 * file contents; it never mutates the repository or executes project code.
 */
export class GitClient {
  constructor(private readonly repoPath: string) {}

  private run(args: string[]): string {
    try {
      return execFileSync("git", args, {
        cwd: this.repoPath,
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024
      });
    } catch (error) {
      const err = error as NodeJS.ErrnoException & { stderr?: Buffer };
      const stderr = err.stderr ? err.stderr.toString() : "";
      throw new GitError(
        `git ${args.join(" ")} failed: ${stderr || err.message}`
      );
    }
  }

  isRepo(): boolean {
    try {
      const out = this.run(["rev-parse", "--is-inside-work-tree"]).trim();
      return out === "true";
    } catch {
      return false;
    }
  }

  /** Returns the merge-base of two refs, or the base ref itself if none. */
  mergeBase(base: string, head: string): string {
    try {
      return this.run(["merge-base", base, head]).trim();
    } catch {
      return base;
    }
  }

  /** Raw name-status output with rename detection for a diff range. */
  diffNameStatus(base: string, head: string): string {
    return this.run([
      "diff",
      "--name-status",
      "--find-renames",
      `${base}...${head}`
    ]);
  }

  /** Raw numstat output (additions/deletions per file) for a diff range. */
  diffNumstat(base: string, head: string): string {
    return this.run([
      "diff",
      "--numstat",
      "--find-renames",
      `${base}...${head}`
    ]);
  }

  /** File content at a given ref, or undefined if the path does not exist. */
  showFile(ref: string, path: string): string | undefined {
    try {
      return this.run(["show", `${ref}:${path}`]);
    } catch {
      return undefined;
    }
  }
}
